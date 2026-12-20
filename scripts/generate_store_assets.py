#!/usr/bin/env python3
"""Generate the images of the Connect IQ store listing from the screenshots.

Outputs (docs/images/):
    store-hero.png          1440x720  store hero banner (the size the store asks for)
    store-cover.png         500x500   store listing cover
    store-icon-24bit.png    128x128   store icon, full color, transparent background
    store-icon-64color.png  128x128   the same icon snapped to the 64 color palette
                                      of the MIP watches (channels in {0, 85, 170, 255})

The hero shows two watches (docs/images/screenshots/) and a phone with the web
report (docs/images/report/), so take those first. Fonts are the Arial fonts
of macOS. Per the Garmin brand rules the images say "Garmin devices", never
"Garmin" alone.

Usage:
    uv run --frozen --with pillow python scripts/generate_store_assets.py
"""

import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

from generate_icon import CANVAS, ball_mask, seam_layer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMAGES = os.path.join(ROOT, "docs", "images")
FONT_DIR = "/System/Library/Fonts/Supplemental"

WIDTH, HEIGHT = 1440, 720
BG_TOP = (12, 20, 16)
BG_BOTTOM = (5, 9, 7)
ACCENT = (255, 85, 0)
BALL = (170, 255, 0)
WHITE = (255, 255, 255)
SOFT = (222, 228, 224)
SUBTITLE = (255, 170, 85)
TRANSPARENT = (0, 0, 0, 0)

FEATURES = (
    (BALL, "Live score with one press endings"),
    (ACCENT, "Where every ball out went"),
    (SUBTITLE, "Stats, heart rate and court map"),
    (WHITE, "Free web report you can share"),
)
LEFT = 80
FEATURE_TOP = 400
FEATURE_STEP = 58


def font(name, size):
    return ImageFont.truetype(os.path.join(FONT_DIR, name), size)


def gradient(size, top, bottom):
    """A vertical gradient from top to bottom."""
    column = Image.new("RGB", (1, size[1]))
    for y in range(size[1]):
        share = y / max(1, size[1] - 1)
        column.putpixel((0, y), tuple(int(a + (b - a) * share) for a, b in zip(top, bottom)))
    return column.resize(size).convert("RGBA")


def screenshot(folder, name):
    return Image.open(os.path.join(IMAGES, folder, name)).convert("RGBA")


def soft_shadow(base, box, blur):
    """A blurred dark ellipse under a mock up."""
    shadow = Image.new("RGBA", base.size, TRANSPARENT)
    ImageDraw.Draw(shadow).ellipse(box, fill=(0, 0, 0, 170))
    base.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(blur)))


def round_watch(base, name, center, diameter):
    """A watch screenshot cut to the round case, with a shadow."""
    face = screenshot("screenshots", name).resize((diameter, diameter), Image.LANCZOS)
    mask = Image.new("L", (diameter, diameter), 0)
    ImageDraw.Draw(mask).ellipse([diameter * 0.06, diameter * 0.06, diameter * 0.94, diameter * 0.94], fill=255)
    left, top = center[0] - diameter // 2, center[1] - diameter // 2
    soft_shadow(base, [left + 30, top + 40, left + diameter - 30, top + diameter + 10], 18)
    base.paste(face, (left, top), mask)


def phone(base, name, box):
    """A phone body with the web report on its screen."""
    left, top, right, bottom = box
    soft_shadow(base, [left - 10, top + 20, right + 10, bottom + 20], 22)
    draw = ImageDraw.Draw(base)
    draw.rounded_rectangle(box, radius=38, fill=(20, 22, 24, 255), outline=(70, 74, 78, 255), width=3)
    inner = (right - left - 24, bottom - top - 24)
    screen = screenshot("report", name).resize(inner, Image.LANCZOS)
    mask = Image.new("L", inner, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, inner[0], inner[1]], radius=28, fill=255)
    base.paste(screen, (left + 12, top + 12), mask)


def draw_brand(draw):
    draw.text((LEFT, 110), "Tennis", font=font("Arial Black.ttf", 112), fill=WHITE)
    draw.text((LEFT, 244), "Score and match stats", font=font("Arial Bold.ttf", 40), fill=ACCENT)
    draw.text((LEFT, 298), "on Garmin devices", font=font("Arial Bold.ttf", 40), fill=ACCENT)


def draw_features(draw):
    for index, (color, text) in enumerate(FEATURES):
        y = FEATURE_TOP + index * FEATURE_STEP
        draw.ellipse([LEFT + 4, y + 9, LEFT + 24, y + 29], fill=color)
        draw.text((LEFT + 42, y), text, font=font("Arial.ttf", 31), fill=SOFT)


def render_hero():
    canvas = gradient((WIDTH, HEIGHT), BG_TOP, BG_BOTTOM)
    draw = ImageDraw.Draw(canvas)
    draw_brand(draw)
    draw_features(draw)
    phone(canvas, "score.png", (1150, 70, 1390, 590))
    round_watch(canvas, "break-point.png", (900, 230), 330)
    round_watch(canvas, "out-side.png", (1010, 520), 300)
    return canvas.convert("RGB")


def render_icon(size):
    """The launcher ball, drawn large and scaled straight to the store size."""
    icon = Image.new("RGBA", (CANVAS, CANVAS), TRANSPARENT)
    icon.paste(seam_layer(), (0, 0), ball_mask())
    return icon.resize((size, size), Image.LANCZOS)


def snap_to_64_colors(image):
    """Each color channel to the nearest of 0, 85, 170 and 255; the alpha stays."""
    red, green, blue, alpha = image.split()
    snap = [round(value / 85) * 85 for value in range(256)]
    return Image.merge("RGBA", [channel.point(snap) for channel in (red, green, blue)] + [alpha])


def render_cover():
    """500x500: the ball, the name and the device line."""
    cover = Image.new("RGB", (500, 500), BG_BOTTOM)
    ball = render_icon(280)
    cover.paste(ball, (110, 50), ball)
    draw = ImageDraw.Draw(cover)
    draw.text((250, 395), "Tennis", font=font("Arial Black.ttf", 64), fill=WHITE, anchor="mm")
    draw.text((250, 450), "Score and stats for Garmin devices", font=font("Arial.ttf", 22), fill=SUBTITLE, anchor="mm")
    return cover


def save(image, name):
    path = os.path.join(IMAGES, name)
    image.save(path, optimize=True)
    print("%-24s %dx%d" % (name, image.size[0], image.size[1]))


def main():
    save(render_hero(), "store-hero.png")
    save(render_cover(), "store-cover.png")
    save(render_icon(128), "store-icon-24bit.png")
    save(snap_to_64_colors(render_icon(128)), "store-icon-64color.png")


if __name__ == "__main__":
    main()
