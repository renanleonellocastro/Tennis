#!/usr/bin/env python3
"""Generate the banners at the top of the sign in email of the stats service.

Outputs (service/public/email/, served at /static/email/):
    banner-en.png   1200x400  English tagline
    banner-pt.png   1200x400  Portuguese tagline

Each banner shows the name on the navy band of the site and a tennis court in
perspective with a ball, in the colors and fonts of the web viewer
(viewer/css/viewer.css, viewer/fonts/). The email shows it at 600x200, so it
stays sharp on high density screens.

Usage:
    uv run --frozen --with pillow python scripts/generate_email_banner.py
"""

import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTPUT = os.path.join(ROOT, "service", "public", "email")
FONTS = os.path.join(ROOT, "viewer", "fonts")

WIDTH, HEIGHT = 1200, 400
SCALE = 2  # drawn at twice the size, then reduced, for smooth edges
BAND_LEFT = (15, 47, 82)
BAND_RIGHT = (11, 26, 42)
COURT = (36, 91, 138)
RUNOFF = (46, 94, 72)
LINE = (255, 255, 255)
BALL = (214, 240, 58)
SEAM = (245, 250, 225)
SOFT = (213, 226, 238)
CLEAR = (0, 0, 0, 0)

TAGLINES = {
    "en": "Every match, saved and compared",
    "pt": "Cada partida, salva e comparada",
}

# The court in meters: x across from the center line, y along from the near baseline.
HALF_DOUBLES = 5.485
HALF_SINGLES = 4.115
LENGTH = 23.77
NET = LENGTH / 2
SERVICE_NEAR = NET - 6.40
SERVICE_FAR = NET + 6.40
RUNOFF_SIDE = 3.2
RUNOFF_BACK = 5.5

# The camera: a point at depth y lands at row HORIZON + DEPTH_SCALE / (y + DISTANCE).
CENTER_X = 900
HORIZON = -150
DISTANCE = 10.0
DEPTH_SCALE = 6400.0
WIDTH_SCALE = 720.0


def projected(x, y):
    """The point of the court in meters, on the banner in pixels (already scaled)."""
    depth = y + DISTANCE
    return ((CENTER_X + x * WIDTH_SCALE / depth) * SCALE, (HORIZON + DEPTH_SCALE / depth) * SCALE)


def quad(x_left, x_right, y_near, y_far):
    """A rectangle of the court floor, as the four corners of its picture."""
    return [projected(x_left, y_near), projected(x_right, y_near), projected(x_right, y_far), projected(x_left, y_far)]


def band_gradient():
    """The navy band of the site, a little darker to the right."""
    row = Image.new("RGB", (WIDTH * SCALE, 1))
    for x in range(WIDTH * SCALE):
        share = x / (WIDTH * SCALE - 1)
        row.putpixel((x, 0), tuple(int(a + (b - a) * share) for a, b in zip(BAND_LEFT, BAND_RIGHT)))
    return row.resize((WIDTH * SCALE, HEIGHT * SCALE)).convert("RGBA")


def court_lines():
    """Each line of the court as a pair of points in meters."""
    sides = [(x, 0, x, LENGTH) for x in (-HALF_DOUBLES, -HALF_SINGLES, HALF_SINGLES, HALF_DOUBLES)]
    ends = [(-HALF_DOUBLES, y, HALF_DOUBLES, y) for y in (0, LENGTH)]
    service = [(-HALF_SINGLES, y, HALF_SINGLES, y) for y in (SERVICE_NEAR, SERVICE_FAR)]
    return sides + ends + service + [(0, SERVICE_NEAR, 0, SERVICE_FAR)]


def draw_court(base):
    """The runoff, the court and its white lines."""
    draw = ImageDraw.Draw(base)
    outer = HALF_DOUBLES + RUNOFF_SIDE
    draw.polygon(quad(-outer, outer, -RUNOFF_BACK, LENGTH + RUNOFF_BACK), fill=RUNOFF)
    draw.polygon(quad(-HALF_DOUBLES, HALF_DOUBLES, 0, LENGTH), fill=COURT)
    for x1, y1, x2, y2 in court_lines():
        draw.line([projected(x1, y1), projected(x2, y2)], fill=LINE, width=3 * SCALE)


def draw_net(base):
    """The net across the middle: a dark mesh under a white tape, between two posts."""
    layer = Image.new("RGBA", base.size, CLEAR)
    draw = ImageDraw.Draw(layer)
    post = HALF_DOUBLES + 0.9
    (left_x, left_y), (right_x, right_y) = projected(-post, NET), projected(post, NET)
    rise = 0.914 * WIDTH_SCALE / (NET + DISTANCE) * SCALE
    draw.polygon([(left_x, left_y), (right_x, right_y), (right_x, right_y - rise), (left_x, left_y - rise)], fill=(8, 16, 26, 150))
    draw.line([(left_x, left_y - rise), (right_x, right_y - rise)], fill=LINE, width=3 * SCALE)
    for x in (left_x, right_x):
        draw.line([(x, left_y), (x, left_y - rise)], fill=(200, 210, 220, 255), width=3 * SCALE)
    base.alpha_composite(layer)


def flight_path():
    """Points of the arc the ball flies, from the far court to the front of the banner."""
    start, control, end = (1010, 70), (850, -20), (738, 272)
    points = []
    for step in range(15):
        t = step / 15
        x = (1 - t) ** 2 * start[0] + 2 * (1 - t) * t * control[0] + t * t * end[0]
        y = (1 - t) ** 2 * start[1] + 2 * (1 - t) * t * control[1] + t * t * end[1]
        points.append((x * SCALE, y * SCALE, t))
    return points


def draw_trail(base):
    """Fading dots behind the ball, so it reads as a shot in flight."""
    layer = Image.new("RGBA", base.size, CLEAR)
    draw = ImageDraw.Draw(layer)
    for x, y, t in flight_path():
        radius = (2 + 5 * t) * SCALE
        draw.ellipse([x - radius, y - radius, x + radius, y + radius], fill=BALL + (int(40 + 150 * t),))
    base.alpha_composite(layer)


def draw_shadow(base, center, radius):
    """A soft shadow on the court under the ball."""
    layer = Image.new("RGBA", base.size, CLEAR)
    x, y = center
    ImageDraw.Draw(layer).ellipse([x - radius, y + radius * 1.6, x + radius * 1.2, y + radius * 2.0], fill=(0, 0, 0, 140))
    base.alpha_composite(layer.filter(ImageFilter.GaussianBlur(6 * SCALE)))


def draw_glow(base, center, radius):
    """A soft halo of the ball color, so the ball stands out of the court."""
    layer = Image.new("RGBA", base.size, CLEAR)
    x, y = center
    ImageDraw.Draw(layer).ellipse([x - radius * 1.5, y - radius * 1.5, x + radius * 1.5, y + radius * 1.5], fill=BALL + (90,))
    base.alpha_composite(layer.filter(ImageFilter.GaussianBlur(14 * SCALE)))


def draw_seamed_ball(base, center, radius):
    """The ball with its two curved seams, cut to its circle."""
    x, y = center
    ball = Image.new("RGBA", base.size, BALL)
    draw = ImageDraw.Draw(ball)
    for side in (-1, 1):
        seam_x = x + side * radius * 1.25
        draw.ellipse([seam_x - radius, y - radius, seam_x + radius, y + radius], outline=SEAM, width=3 * SCALE)
    mask = Image.new("L", base.size, 0)
    ImageDraw.Draw(mask).ellipse([x - radius, y - radius, x + radius, y + radius], fill=255)
    base.paste(ball, (0, 0), mask)


def draw_ball(base):
    """The ball in front of the court, with its shadow and glow."""
    center, radius = (760 * SCALE, 300 * SCALE), 34 * SCALE
    draw_shadow(base, center, radius)
    draw_glow(base, center, radius)
    draw_seamed_ball(base, center, radius)


def draw_fade(base):
    """The band again over the left side of the court, so the name reads on a calm background."""
    mask = Image.new("L", (WIDTH * SCALE, 1))
    for x in range(WIDTH * SCALE):
        mask.putpixel((x, 0), max(0, min(255, int(255 * (760 * SCALE - x) / (200 * SCALE)))))
    base.paste(band_gradient(), (0, 0), mask.resize(base.size))


def font(name, size, weight=None):
    loaded = ImageFont.truetype(os.path.join(FONTS, name), size * SCALE)
    if weight is not None:
        loaded.set_variation_by_axes([weight])
    return loaded


def draw_words(base, tagline):
    """The name with a small ball before it, an accent bar and the tagline."""
    draw = ImageDraw.Draw(base)
    left = 64 * SCALE
    dot = 13 * SCALE
    draw.ellipse([left, 152 * SCALE - dot, left + 2 * dot, 152 * SCALE + dot], fill=BALL)
    draw.text((left + 40 * SCALE, 150 * SCALE), "Tennis Stats", font=font("barlow-condensed-latin-600-normal.woff2", 104), fill=LINE, anchor="lm")
    draw.rounded_rectangle([left, 222 * SCALE, left + 72 * SCALE, 230 * SCALE], radius=4 * SCALE, fill=BALL)
    draw.text((left, 270 * SCALE), tagline, font=font("inter-latin-wght-normal.woff2", 30, 500), fill=SOFT, anchor="lm")


def render(tagline):
    banner = band_gradient()
    for step in (draw_court, draw_net, draw_trail, draw_ball, draw_fade):
        step(banner)
    draw_words(banner, tagline)
    return banner.convert("RGB").resize((WIDTH, HEIGHT), Image.LANCZOS)


def main():
    os.makedirs(OUTPUT, exist_ok=True)
    for language, tagline in TAGLINES.items():
        path = os.path.join(OUTPUT, "banner-%s.png" % language)
        render(tagline).save(path, optimize=True)
        print("Generated %s" % os.path.relpath(path, ROOT))


if __name__ == "__main__":
    main()
