"""Tests for tools/key_labels.py: the label images of the watches that cannot turn text."""

from __future__ import annotations

import json
import math
import shutil
from pathlib import Path

import pytest
from PIL import Image

import key_labels as labels

ARC = labels.Arc(468, 48, (180, 30, 213, 327))
DEVICE_FILES = Path.home() / "Library" / "Application Support" / "Garmin" / "ConnectIQ" / "Devices"


def copy_sources(root: Path) -> Path:
    """A copy of the files the generator reads, to write images next to."""
    for folder in labels.LANGUAGES.values():
        target = root / folder / "strings"
        target.mkdir(parents=True)
        shutil.copy(labels.ROOT / folder / "strings" / "strings.xml", target)
    (root / labels.LAYOUT_SOURCE).parent.mkdir(parents=True)
    shutil.copy(labels.ROOT / labels.LAYOUT_SOURCE, root / labels.LAYOUT_SOURCE)
    shutil.copy(labels.ROOT / labels.JUNGLE, root / labels.JUNGLE)
    return root


def replace_in(path: Path, old: str, new: str) -> None:
    text = path.read_text(encoding="utf-8")
    assert old in text
    path.write_text(text.replace(old, new), encoding="utf-8")


def alpha_at(image: Image.Image, x: int, y: int) -> int:
    return image.getchannel("A").tobytes()[y * image.width + x]


def inks(image: Image.Image) -> set[int]:
    """The red levels of the pixels that are not see through."""
    pairs = zip(image.getchannel("R").tobytes(), image.getchannel("A").tobytes(), strict=True)
    return {red for red, alpha in pairs if alpha}


def test_the_geometry_comes_from_the_layout_of_the_watch() -> None:
    arc = labels.read_arc(labels.ROOT)

    assert len(arc.degrees) == 4
    assert arc.radius + arc.cap / 2 < labels.PER_MILLE / 2


def test_a_layout_without_the_geometry_is_an_error(tmp_path: Path) -> None:
    (tmp_path / labels.LAYOUT_SOURCE).parent.mkdir(parents=True)
    (tmp_path / labels.LAYOUT_SOURCE).write_text("class MatchLayout {}", encoding="utf-8")

    with pytest.raises(ValueError, match="KEY_IMAGE_ARC"):
        labels.read_arc(tmp_path)


@pytest.mark.parametrize(("text", "shown"), [("Próx.", "PROX."), ("Zurück", "ZURUCK"), ("Me", "ME"), ("+", "+")])
def test_labels_are_capitals_without_accents(text: str, shown: str) -> None:
    assert labels.plain(text) == shown


def test_every_language_has_every_label_in_letters_the_font_has() -> None:
    texts = labels.read_texts(labels.ROOT)

    assert set(texts) == set(labels.LANGUAGES)
    for shown in texts.values():
        assert set(shown) == set(labels.LABELS)
        assert all(letter in labels.GLYPHS for text in shown.values() for letter in text)
    assert texts["eng"]["LabelMe"] == "ME"
    assert texts["por"]["LabelMe"] == "EU"


def test_each_label_belongs_to_one_key_on_every_screen() -> None:
    assert labels.LABELS["LabelMe"] == labels.UP
    assert labels.LABELS["ControlFault"] == labels.START
    assert labels.LABELS["LabelOpponent"] == labels.DOWN
    assert labels.LABELS["KeyUndo"] == labels.BACK
    for screen in labels.SCREENS:
        assert [labels.LABELS[label] for label in screen] == [labels.UP, labels.START, labels.DOWN, labels.BACK]


# The same numbers as testEveryKeyLabelSitsAtItsKey of the watch tests.
@pytest.mark.parametrize(
    ("slot", "point"),
    [(labels.UP, (7, 104)), (labels.START, (188, 55)), (labels.DOWN, (23, 157)), (labels.BACK, (185, 157))],
)
def test_the_middle_of_a_label_is_where_the_watch_centers_it(slot: int, point: tuple[int, int]) -> None:
    assert labels.anchor(208, ARC, slot) == point


def test_halves_round_up_like_on_the_watch() -> None:
    assert labels.watch_round(97 * math.sin(math.radians(30))) == 49
    assert labels.watch_round(-52.83) == -53
    assert labels.watch_round(2.4) == 2


def test_only_the_upper_labels_read_clockwise() -> None:
    assert [labels.is_clockwise(slot) for slot in range(4)] == [True, True, False, False]


def test_letters_are_strokes_on_the_grid() -> None:
    assert labels.strokes("T") == [[(0, 6), (4, 6)], [(2, 6), (2, 0)]]
    assert labels.advance("T") == 4
    assert labels.advance("I") == 0
    assert labels.length("IT") == 4 + labels.TRACKING
    assert (labels.strokes(" "), labels.advance(" ")) == ([], 0)
    assert labels.length("I T") == 4 + 2 * labels.TRACKING
    for letter in labels.GLYPHS:
        points = [point for stroke in labels.strokes(letter) for point in stroke]
        assert all(0 <= x <= 4 and 0 <= y <= labels.GRID for x, y in points)


def test_a_bend_puts_the_middle_of_a_label_on_its_angle() -> None:
    upper = labels.Bend(100, 80, 0, True, 10)
    lower = labels.Bend(100, 80, 270, False, 10)

    assert upper.point(10, 0) == pytest.approx((180, 100))
    assert upper.point(10, 5) == pytest.approx((185, 100))
    assert upper.point(0, 0)[1] < 100 < upper.point(20, 0)[1]
    assert lower.point(10, 5) == pytest.approx((100, 175))
    assert lower.point(0, 0)[0] < 100 < lower.point(20, 0)[0]


def test_the_small_screen_gets_bold_pure_white_letters_of_about_ten_pixels() -> None:
    image = labels.label_image(208, "ME", labels.UP, ARC)
    rows = [y for y in range(image.height) if any(alpha_at(image, x, y) for x in range(image.width))]

    assert image.mode == "RGBA"
    assert inks(image) == {255}
    assert 9 <= image.width <= 14
    assert image.height <= 30
    assert len(rows) >= 12


def test_the_other_pixel_screens_get_white_letters_smoothed_with_their_greys() -> None:
    image = labels.label_image(260, "FAULT", labels.START, ARC)
    greys = inks(image)

    assert max(greys) == 0xFF
    assert greys <= {0x55, 0xAA, 0xFF}
    assert set(image.getchannel("A").tobytes()) == {0, 255}


def test_the_amoled_screens_keep_a_light_grey() -> None:
    assert max(inks(labels.label_image(416, "FAULT", labels.START, ARC))) == 0xCC


def test_the_letters_stay_inside_the_ring_at_the_edge() -> None:
    for width, style in labels.STYLES.items():
        screen = labels.draw_label(width, "ZURUCK", labels.BACK, ARC, style)
        small = screen.resize((width, width), Image.Resampling.BOX)
        left, top, right, bottom = small.getbbox() or (0, 0, 0, 0)
        middle = (width - 1) / 2

        assert all(
            (x - middle) ** 2 + (y - middle) ** 2 < (width / 2) ** 2
            for x in range(left, right)
            for y in range(top, bottom)
            if small.getpixel((x, y))
        )
        assert left > width // 2
        assert top > width // 2


def test_an_image_is_cropped_with_its_anchor_in_the_middle() -> None:
    image = Image.new("L", (40, 40), 0)
    image.putpixel((10, 12), 255)
    image.putpixel((18, 20), 255)

    cropped = labels.crop_around(image, (12, 18))

    assert cropped.size == (14, 12)
    assert cropped.getpixel((5, 0)) == 255


def test_a_sheet_puts_each_label_in_the_middle_of_its_cell() -> None:
    tall, wide = Image.new("RGBA", (4, 10), (255, 255, 255, 255)), Image.new("RGBA", (8, 6), (255, 255, 255, 255))

    sheet = labels.sheet_image([tall, wide, tall, wide])

    assert sheet.size == (32, 10)
    assert alpha_at(sheet, 1, 5) == 0
    assert alpha_at(sheet, 2, 0) == 255
    assert alpha_at(sheet, 8, 1) == 0
    assert alpha_at(sheet, 8, 2) == 255


def test_an_empty_label_is_an_error() -> None:
    with pytest.raises(ValueError, match="no ink"):
        labels.crop_around(Image.new("L", (4, 4), 0), (2, 2))


def test_two_labels_of_one_side_may_not_meet() -> None:
    texts = {"eng": dict.fromkeys(labels.LABELS, "OK")}
    wide = {"por": {**texts["eng"], "LabelMe": "A" * 12, "KeyUndo": "B" * 30}}

    assert labels.too_wide(texts, ARC) == []
    assert labels.too_wide(wide, ARC) == [
        f"TOO WIDE por {'A' * 12} + OK",
        f"TOO WIDE por OK + {'B' * 30}",
    ]


def test_the_gap_follows_the_angle_between_the_two_keys() -> None:
    left = labels.gap_between(0, "OK", "OK", ARC)
    right = labels.gap_between(1, "OK", "OK", ARC)

    assert left < right
    assert right - left == pytest.approx(math.radians(63 - 33) * ARC.radius)


def test_the_resource_file_lists_every_sheet_with_its_palette() -> None:
    xml = labels.drawables_xml(labels.STYLES[260])

    assert xml.count("<bitmap ") == len(labels.LANGUAGES) * len(labels.SCREENS)
    assert '<bitmap id="KeysPor3" filename="KeysPor3.png" dithering="none">' in xml
    assert labels.palette_xml(labels.STYLES[260]) == (
        '<palette disableTransparency="false"><color>555555</color><color>AAAAAA</color><color>FFFFFF</color></palette>'
    )
    assert labels.palette_xml(labels.STYLES[208]).count("<color>") == 1


def test_the_languages_are_in_the_order_the_watch_looks_them_up() -> None:
    strings = (labels.ROOT / "source" / "generated" / "Strings.mc").read_text(encoding="utf-8")
    codes = ", ".join(f'"{code}"' for code in labels.LANGUAGES)

    assert f"const CODES = [{codes}];" in strings


def test_only_the_listed_watches_get_images_and_lose_the_arc_code() -> None:
    lines = labels.jungle_lines()

    assert "fr55.excludeAnnotations = keyArc" in lines
    assert "fr55.resourcePath = $(fr55.resourcePath);keylabels/208" in lines
    assert not [line for line in lines if ".lang." in line]
    assert len(lines) == 2 * len(labels.DEVICE_SIZES)
    assert set(labels.DEVICE_SIZES.values()) == set(labels.STYLES)


def test_generating_writes_every_image_and_the_check_passes(tmp_path: Path, capsys: pytest.CaptureFixture[str]) -> None:
    root = copy_sources(tmp_path)

    assert labels.main([], root) == 0
    assert labels.main(["--check"], root) == 0

    images = list((root / labels.FOLDER).rglob("*.png"))
    assert len(images) == len(labels.STYLES) * len(labels.LANGUAGES) * len(labels.SCREENS)
    assert (root / labels.FOLDER / "208" / "drawables.xml").is_file()
    assert (
        json.loads((root / labels.FOLDER / labels.INDEX).read_text(encoding="utf-8"))["texts"]["por"]["LabelMe"] == "EU"
    )
    assert capsys.readouterr().out == "key labels: OK\nkey labels: OK\n"


def test_the_committed_images_match_the_strings_and_the_layout() -> None:
    assert labels.check(labels.ROOT) == []


def test_the_check_fails_on_a_changed_string_a_missing_image_or_a_missing_build_line(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    root = copy_sources(tmp_path)
    labels.generate(root)
    replace_in(root / "resources-por" / "strings" / "strings.xml", ">EU<", ">MEU<")
    replace_in(
        root / labels.JUNGLE, "fr55.excludeAnnotations = keyArc", "fr55.lang.spa = $(fr55.lang.spa);keylabels/208/spa"
    )
    (root / labels.FOLDER / "208" / "KeysEng3.png").unlink()

    assert labels.main(["--check"], root) == 1
    assert capsys.readouterr().out.splitlines() == [
        "STALE keylabels: run make key-labels",
        "NOT IN monkey.jungle: fr55.excludeAnnotations = keyArc",
        "STALE IN monkey.jungle: fr55.lang.spa = $(fr55.lang.spa);keylabels/208/spa",
        "MISSING keylabels/208/KeysEng3.png",
        "key labels: FAILED",
    ]


def test_the_check_fails_without_an_index(tmp_path: Path) -> None:
    assert labels.check(copy_sources(tmp_path))[0] == "STALE keylabels: run make key-labels"


def test_nothing_is_written_when_two_labels_would_meet(tmp_path: Path) -> None:
    root = copy_sources(tmp_path)
    replace_in(root / "resources" / "strings" / "strings.xml", ">UNDO<", ">UNDOTHELASTPOINTORFAULTOFTHEGAME<")

    problems = labels.generate(root)

    assert len(problems) >= 1
    assert all(problem.startswith("TOO WIDE eng ") for problem in problems)
    assert not (root / labels.FOLDER).exists()


# The device files of the SDK are not in the repository: where they are
# installed, the list of watches is compared with them.
@pytest.mark.skipif(not DEVICE_FILES.is_dir(), reason="needs the device files of the Connect IQ SDK")
def test_the_listed_watches_are_round_with_the_listed_width() -> None:  # pragma: no cover
    for device, width in labels.DEVICE_SIZES.items():
        facts = json.loads((DEVICE_FILES / device / "compiler.json").read_text(encoding="utf-8"))

        assert facts["deviceFamily"].startswith("round-")
        assert facts["resolution"] == {"width": width, "height": width}
