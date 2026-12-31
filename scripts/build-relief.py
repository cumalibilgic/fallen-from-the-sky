"""Natural Earth shaded relief (SR_50M.tif) + land outline -> public/textures/relief.webp.

One grey image: 0 is ocean, 40-255 is land relief. Needs Pillow.
Download https://naturalearth.s3.amazonaws.com/50m_raster/SR_50M.zip and unpack it into .cache/ first.
"""
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parent.parent
WIDTH, HEIGHT = SIZE = (8192, 4096)
Image.MAX_IMAGE_PIXELS = None

topology = json.loads((ROOT / "node_modules/world-atlas/land-50m.json").read_text())
sx, sy = topology["transform"]["scale"]
tx, ty = topology["transform"]["translate"]


def decode(arc):
    x = y = 0
    for dx, dy in arc:
        x, y = x + dx, y + dy
        yield ((x * sx + tx + 180) / 360 * SIZE[0], (90 - (y * sy + ty)) / 180 * SIZE[1])


arcs = [list(decode(a)) for a in topology["arcs"]]


def ring(indices):
    """Joins arcs and unrolls them across the antimeridian, so no edge spans the whole map."""
    points = []
    for i in indices:
        for x, y in arcs[i] if i >= 0 else arcs[~i][::-1]:
            if points:
                x += round((points[-1][0] - x) / WIDTH) * WIDTH
            points.append((x, y))
    return points


mask = Image.new("L", SIZE, 0)
draw = ImageDraw.Draw(mask)
for geometry in topology["objects"]["land"]["geometries"]:
    polygons = geometry["arcs"] if geometry["type"] == "MultiPolygon" else [geometry["arcs"]]
    for outer, *holes in polygons:
        for points, fill in [(ring(outer), 255)] + [(ring(h), 0) for h in holes]:
            for shift in (-WIDTH, 0, WIDTH):
                draw.polygon([(x + shift, y) for x, y in points], fill=fill)
draw.rectangle([0, HEIGHT * 175 // 180, WIDTH, HEIGHT], fill=255)  # the outline stops short of the South Pole

relief = Image.open(ROOT / ".cache/SR_50M.tif").convert("L").resize(SIZE, Image.LANCZOS)
relief = ImageOps.autocontrast(relief, cutoff=1).point(lambda v: 40 + v * 215 // 255)
out = ImageChops.multiply(relief, mask).convert("RGB")
folder = ROOT / "public/textures"
folder.mkdir(parents=True, exist_ok=True)
for name, width in [("relief-4k", 4096), ("relief-8k", 8192)]:
    target = folder / f"{name}.webp"
    out.resize((width, width // 2), Image.LANCZOS).save(target, quality=78, method=5)
    print(target.name, target.stat().st_size // 1024, "KB")
out.resize((1400, 700)).save(ROOT / ".cache/relief-preview.png")
