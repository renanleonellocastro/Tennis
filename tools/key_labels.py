"""Generate the images of the key labels for the watches that cannot turn text.

Next to each key the match, ending and practice screens say what the key
does, in bold capitals that follow the round edge. Newer watches draw them
with a vector font. The watches in DEVICE_SIZES have no such font, so they
get images, already bent for the place of each key.

The letters are thick strokes that follow the circle point by point, drawn
large and scaled down, then cut to the few grey levels the screen has. Each
image is cropped around the middle of the label, which is the point where
the watch centers it (MatchLayout.keyPoint).

The compiler makes only strings language specific, so a drawable in a
language folder would replace the one of every language. Each language has
its own images instead: one sheet per screen and language, with the four
labels of the screen side by side in cells of one size. The watch loads the
sheet of its language and screen and shows one cell next to each key. The
radius and the key angles are read from MatchLayout.mc, so both sides agree.

Usage:
    python tools/key_labels.py           write the images and their index
    python tools/key_labels.py --check   fail when they are out of date
"""

import json
import math
import re
import sys
import unicodedata
import xml.etree.ElementTree as ET
from dataclasses import astuple, dataclass
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
FOLDER = "keylabels"
INDEX = "index.json"
LAYOUT_SOURCE = Path("source") / "match" / "MatchLayout.mc"
JUNGLE = "monkey.jungle"
# In the order of I18n.CODES, which the watch uses to find its sheets.
LANGUAGES = {
    "eng": "resources",
    "por": "resources-por",
    "spa": "resources-spa",
    "fre": "resources-fre",
    "deu": "resources-deu",
    "ita": "resources-ita",
}
# The slots of KeySlot in MatchLayout.mc.
UP, START, DOWN, BACK = range(4)
# The string ids of the labels each screen shows together, in the order of
# the slots: the match, the practice, the two forms of the ending screen and
# the screen of where a ball out went.
# The order is the one of the sheets on the watch (MatchDraw.SHEET_STARTS).
SCREENS = (
    ("LabelMe", "ControlFault", "LabelOpponent", "KeyUndo"),
    ("PracticeHit", "PracticeNext", "PracticeMiss", "KeyUndo"),
    ("EndingErrorOut", "EndingWinner", "EndingErrorNet", "KeyBack"),
    ("EndingErrorOut", "KeyMore", "EndingErrorNet", "KeyBack"),
    ("OutLong", "OutKeyRight", "OutKeyLeft", "KeyBack"),
)
# String id of each label and the key it sits next to.
LABELS = {label: slot for screen in SCREENS for slot, label in enumerate(screen)}
# The two keys of one side of the watch, as pairs of slots.
SIDES = ((UP, DOWN), (START, BACK))
# The round watches with the five keys and no vector font, by screen width.
DEVICE_SIZES = {
    "fr55": 208,
    "fr255s": 218,
    "fr255sm": 218,
    "fr245": 240,
    "fr245m": 240,
    "fr745": 240,
    "fr945": 240,
    "fr945lte": 240,
    "fenix6s": 240,
    "fenix6spro": 240,
    "fr255": 260,
    "fr255m": 260,
    "fenix6": 260,
    "fenix6pro": 260,
    "fenix6xpro": 280,
    "instinct3amoled45mm": 390,
    "instinctcrossoveramoled": 390,
    "instinct3amoled50mm": 416,
}
# The letters are strokes on a grid four units wide and GRID units tall.
# Each letter is its strokes, each stroke its points as the two digits x and
# y, y going up. A space has no strokes and only the tracking around it.
GLYPHS = {
    "A": "00 26 40|12 32",
    "B": "00 06 36 45 44 33 03|33 42 41 30 00",
    "C": "45 36 16 05 01 10 30 41",
    "D": "00 06 36 45 41 30 00",
    "E": "46 06 00 40|03 33",
    "F": "46 06 00|03 33",
    "G": "45 36 16 05 01 10 30 41 43 23",
    "H": "00 06|40 46|03 43",
    "I": "00 06",
    "J": "46 41 30 10 01",
    "K": "00 06|46 03 40",
    "L": "06 00 40",
    "M": "00 06 23 46 40",
    "N": "00 06 40 46",
    "O": "10 01 05 16 36 45 41 30 10",
    "P": "00 06 36 45 44 33 03",
    "Q": "10 01 05 16 36 45 41 30 10|22 40",
    "R": "00 06 36 45 44 33 03|23 40",
    "S": "45 36 16 05 04 13 33 42 41 30 10 01",
    "T": "06 46|26 20",
    "U": "06 01 10 30 41 46",
    "V": "06 20 46",
    "W": "06 10 24 30 46",
    "X": "00 46|06 40",
    "Y": "06 23 46|23 20",
    "Z": "06 46 00 40",
    ".": "00 01",
    "+": "03 43|21 25",
    " ": "",
}
GRID = 6
# A unit across is this much narrower than a unit up, so the bold letters
# stay narrow enough for the long labels of some languages.
CONDENSED = 0.7
# Space between two letters, in units of the grid across.
TRACKING = 3
# How many times larger the labels are drawn before they are scaled down.
SCALE = 8
# The least room between the two labels of one side, in per mille of the
# screen width.
MIN_GAP = 40
WHITE = 255
PER_MILLE = 1000
# Changing how the images are drawn must change this, so the check asks for
# a new run.
RECIPE = 5


@dataclass(frozen=True)
class Style:
    """How the letters of one screen size are drawn."""

    levels: int  # grey levels of the image, black included
    stroke: int  # width of the lines in per mille of the screen width
    ink: int  # brightest grey, the color of the letters


@dataclass(frozen=True)
class Arc:
    """Where the labels go: MatchLayout.KEY_IMAGE_ARC and KEY_DEGREES."""

    radius: int  # of the middle of the letters, per mille of the screen width
    cap: int  # height of the letters, per mille
    degrees: tuple[int, ...]


@dataclass(frozen=True)
class Bend:
    """Turns a place along a label and above its middle line into a pixel."""

    center: float
    radius: float
    degrees: int
    is_clockwise: bool
    half: float  # half the length of the label

    def point(self, along: float, above: float) -> tuple[float, float]:
        offset = (self.half - along) / self.radius
        turn = math.radians(self.degrees) + (offset if self.is_clockwise else -offset)
        reach = self.radius + (above if self.is_clockwise else -above)
        return self.center + reach * math.cos(turn), self.center - reach * math.sin(turn)


# The 208 pixel screen has no grey, so its letters are pure white. The other
# memory in pixel screens show two greys between black and white, which
# smooth the edges of white letters: the dim grey of the vector labels is
# too dark to read on them in daylight. The AMOLED screens show every grey
# and keep a light one, which glows enough on them.
STYLES = {
    208: Style(2, 10, 0xFF),
    218: Style(4, 10, 0xFF),
    240: Style(4, 10, 0xFF),
    260: Style(4, 10, 0xFF),
    280: Style(4, 10, 0xFF),
    390: Style(6, 9, 0xCC),
    416: Style(6, 9, 0xCC),
}


def read_arc(root: Path) -> Arc:
    """The label geometry the watch uses, from the layout source."""
    source = (root / LAYOUT_SOURCE).read_text(encoding="utf-8")
    arc = _numbers(source, "KEY_IMAGE_ARC")
    return Arc(arc[0], arc[1], tuple(_numbers(source, "KEY_DEGREES")))


def _numbers(source: str, name: str) -> list[int]:
    found = re.search(rf"const {name} = \[([^\]]*)\]", source)
    if found is None:
        raise ValueError(f"{name} is not in {LAYOUT_SOURCE}")
    return [int(part) for part in found.group(1).split(",")]


def plain(text: str) -> str:
    """Upper case without accents: the letters are too small to carry them."""
    return "".join(letter for letter in unicodedata.normalize("NFD", text.upper()) if not unicodedata.combining(letter))


def read_texts(root: Path) -> dict[str, dict[str, str]]:
    """The label texts of every language, as the images show them."""
    texts = {}
    for code, folder in LANGUAGES.items():
        nodes = ET.parse(root / folder / "strings" / "strings.xml").getroot().findall("string")
        strings = {node.get("id"): node.text or "" for node in nodes}
        texts[code] = {label: plain(strings[label]) for label in LABELS}
    return texts


def radius_of(width: int, arc: Arc) -> int:
    """The radius of the middle of the letters, with the rounding of MatchLayout.keyArc."""
    return width * arc.radius // PER_MILLE


def watch_round(value: float) -> int:
    """Math.round of the watch: halves go up, also when the sine of 30 degrees is a hair under one half."""
    return math.floor(round(value, 6) + 0.5)


def anchor(width: int, arc: Arc, slot: int) -> tuple[int, int]:
    """The middle of a label, with the rounding of MatchLayout.keyPoint."""
    radians = math.radians(arc.degrees[slot])
    radius = radius_of(width, arc)
    return width // 2 + watch_round(radius * math.cos(radians)), width // 2 - watch_round(radius * math.sin(radians))


def is_clockwise(slot: int) -> bool:
    """The upper keys read clockwise, so no label is upside down."""
    return slot in (UP, START)


def strokes(letter: str) -> list[list[tuple[int, int]]]:
    """The lines of a letter, as points on the grid."""
    return [
        [(int(point[0]), int(point[1])) for point in stroke.split()] for stroke in GLYPHS[letter].split("|") if stroke
    ]


def advance(letter: str) -> int:
    """The width of a letter, in units of the grid across."""
    return max((x for stroke in strokes(letter) for x, _ in stroke), default=0)


def length(text: str) -> int:
    """The length of a label along its circle, in units of the grid across."""
    return sum(advance(letter) for letter in text) + TRACKING * (len(text) - 1)


def units_of(width: int, arc: Arc) -> tuple[float, float]:
    """One unit of the letter grid across and up, in pixels of the screen."""
    up = width * arc.cap / PER_MILLE / GRID
    return up * CONDENSED, up


def bend_of(width: int, text: str, slot: int, arc: Arc) -> Bend:
    """The circle of a label on the enlarged screen."""
    half = length(text) * units_of(width, arc)[0] * SCALE / 2
    return Bend(width // 2 * SCALE, radius_of(width, arc) * SCALE, arc.degrees[slot], is_clockwise(slot), half)


def draw_label(width: int, text: str, slot: int, arc: Arc, style: Style) -> Image.Image:
    """The label along its circle on a screen SCALE times larger."""
    side, (across, up) = width * SCALE, (unit * SCALE for unit in units_of(width, arc))
    bend, screen, start = bend_of(width, text, slot, arc), Image.new("L", (side, side), 0), 0
    pen = round(side * style.stroke / PER_MILLE)
    for letter in text:
        for stroke in strokes(letter):
            points = [bend.point((start + x) * across, (y - GRID / 2) * up) for x, y in stroke]
            ImageDraw.Draw(screen).line(points, fill=WHITE, width=pen, joint="curve")
        start += advance(letter) + TRACKING
    return screen


def to_levels(image: Image.Image, style: Style) -> Image.Image:
    """Cuts the greys to the levels of the screen, the brightest being the ink."""
    steps = style.levels - 1
    return image.point(lambda value: round(value * steps / WHITE) * style.ink // steps)


def crop_around(image: Image.Image, center: tuple[int, int]) -> Image.Image:
    """The smallest box with all the ink that has the center in its middle."""
    box = image.getbbox()
    if box is None:
        raise ValueError("the label has no ink")
    half_width = max(center[0] - box[0], box[2] - center[0])
    half_height = max(center[1] - box[1], box[3] - center[1])
    return image.crop(
        (center[0] - half_width, center[1] - half_height, center[0] + half_width, center[1] + half_height)
    )


def label_image(width: int, text: str, slot: int, arc: Arc) -> Image.Image:
    """The finished image of one label for one screen size."""
    style = STYLES[width]
    small = draw_label(width, text, slot, arc, style).resize((width, width), Image.Resampling.BOX)
    return clear_black(crop_around(to_levels(small, style), anchor(width, arc, slot)))


def clear_black(image: Image.Image) -> Image.Image:
    """Makes the black see through, so the box of a label hides nothing."""
    clear = image.convert("RGBA")
    clear.putalpha(image.point(lambda value: WHITE if value else 0))
    return clear


def sheet_image(images: list[Image.Image]) -> Image.Image:
    """The labels of one screen side by side, each centered in a cell of the size of the largest."""
    cell = (max(image.width for image in images), max(image.height for image in images))
    sheet = Image.new("RGBA", (cell[0] * len(images), cell[1]), (0, 0, 0, 0))
    for slot, image in enumerate(images):
        sheet.paste(image, (slot * cell[0] + (cell[0] - image.width) // 2, (cell[1] - image.height) // 2))
    return sheet


def pairs_of(labels: dict[str, str]) -> list[tuple[int, str, str]]:
    """The two labels that share a side, for every screen: (side, one, other)."""
    return [
        (side, labels[screen[slots[0]]], labels[screen[slots[1]]])
        for screen in SCREENS
        for side, slots in enumerate(SIDES)
    ]


def gap_between(side: int, one: str, other: str, arc: Arc) -> float:
    """The room left between the two labels of a side, in per mille of the screen width."""
    first, second = (arc.degrees[slot] for slot in SIDES[side])
    apart = math.radians(min(abs(first - second), 360 - abs(first - second))) * arc.radius
    across = units_of(PER_MILLE, arc)[0]
    return apart - (length(one) + length(other)) * across / 2 - max(style.stroke for style in STYLES.values())


def too_wide(texts: dict[str, dict[str, str]], arc: Arc) -> list[str]:
    """The pairs of labels that would come closer than MIN_GAP between their two keys."""
    problems = []
    for code, labels in texts.items():
        problems += [
            f"TOO WIDE {code} {one} + {other}"
            for side, one, other in pairs_of(labels)
            if gap_between(side, one, other, arc) < MIN_GAP
        ]
    return sorted(set(problems))


def palette_xml(style: Style) -> str:
    steps = style.levels - 1
    greys = [level * style.ink // steps for level in range(1, style.levels)]
    colors = "".join(f"<color>{grey:02X}{grey:02X}{grey:02X}</color>" for grey in greys)
    return f'<palette disableTransparency="false">{colors}</palette>'


def sheet_name(code: str, screen: int) -> str:
    """The resource id of a sheet, as MatchDraw.keySheetOf names it."""
    return f"Keys{code.capitalize()}{screen}"


def drawables_xml(style: Style) -> str:
    """The resource file of one screen size: every sheet with its palette."""
    rows = [
        f'    <bitmap id="{sheet_name(code, screen)}" filename="{sheet_name(code, screen)}.png" '
        f'dithering="none">{palette_xml(style)}</bitmap>'
        for code in LANGUAGES
        for screen in range(len(SCREENS))
    ]
    return "\n".join(["<drawables>", *rows, "</drawables>", ""])


def write_folder(root: Path, width: int, texts: dict[str, dict[str, str]], arc: Arc) -> None:
    folder = root / FOLDER / str(width)
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "drawables.xml").write_text(drawables_xml(STYLES[width]), encoding="utf-8")
    for code, labels in texts.items():
        for screen, ids in enumerate(SCREENS):
            images = [label_image(width, labels[label], slot, arc) for slot, label in enumerate(ids)]
            sheet_image(images).save(folder / f"{sheet_name(code, screen)}.png", optimize=True)


def index_of(texts: dict[str, dict[str, str]], arc: Arc) -> str:
    """What the images were made from. The check compares it with the sources."""
    styles = {str(width): list(astuple(style)) for width, style in STYLES.items()}
    drawing = {"recipe": RECIPE, "glyphs": GLYPHS, "tracking": TRACKING, "condensed": CONDENSED, "styles": styles}
    index = {**drawing, "arc": [arc.radius, arc.cap, *arc.degrees], "texts": texts}
    return json.dumps(index, ensure_ascii=False, indent=1, sort_keys=True) + "\n"


def jungle_lines() -> list[str]:
    """The build settings that give each watch its images and leave the others without."""
    lines = []
    for device, width in DEVICE_SIZES.items():
        lines.append(f"{device}.excludeAnnotations = keyArc")
        lines.append(f"{device}.resourcePath = $({device}.resourcePath);{FOLDER}/{width}")
    return lines


def generate(root: Path) -> list[str]:
    """Writes every image. Returns the problems that stopped it."""
    arc, texts = read_arc(root), read_texts(root)
    problems = too_wide(texts, arc)
    if problems:
        return problems
    for width in STYLES:
        write_folder(root, width, texts, arc)
    (root / FOLDER / INDEX).write_text(index_of(texts, arc), encoding="utf-8")
    return []


def missing_files(root: Path) -> list[str]:
    paths = [
        Path(FOLDER) / str(width) / f"{sheet_name(code, screen)}.png"
        for width in STYLES
        for code in LANGUAGES
        for screen in range(len(SCREENS))
    ]
    return [f"MISSING {path}" for path in paths if not (root / path).is_file()]


def jungle_problems(root: Path) -> list[str]:
    """The build lines of the images that are missing, and the ones of the images that are gone."""
    jungle, expected = (root / JUNGLE).read_text(encoding="utf-8").splitlines(), jungle_lines()
    missing = [f"NOT IN {JUNGLE}: {line}" for line in expected if line not in jungle]
    stale = [f"STALE IN {JUNGLE}: {line}" for line in jungle if f"{FOLDER}/" in line and line not in expected]
    return missing + stale


def check(root: Path) -> list[str]:
    """The problems of the committed images: stale, missing or not in the build."""
    index = root / FOLDER / INDEX
    expected = index_of(read_texts(root), read_arc(root))
    problems = (
        []
        if index.is_file() and index.read_text(encoding="utf-8") == expected
        else [f"STALE {FOLDER}: run make key-labels"]
    )
    return problems + jungle_problems(root) + missing_files(root)


def main(arguments: list[str], root: Path = ROOT) -> int:
    problems = check(root) if "--check" in arguments else generate(root)
    for problem in problems:
        print(problem)
    print("key labels:", "FAILED" if problems else "OK")
    return 1 if problems else 0


if __name__ == "__main__":  # pragma: no cover
    sys.exit(main(sys.argv[1:]))
