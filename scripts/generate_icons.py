"""Generate crisp SVG and PNG PWA icons for Tech English using pure Python."""

from pathlib import Path
import struct
import zlib


def write_png(path: Path, width: int, height: int, rgba_bytes: bytearray) -> None:
    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack("!I", len(data)) + tag + data + struct.pack("!I", crc)

    raw_rows = bytearray()
    stride = width * 4
    for y in range(height):
        raw_rows.append(0)
        start = y * stride
        raw_rows.extend(rgba_bytes[start : start + stride])

    ihdr = struct.pack("!IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw_rows), 9)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
    path.write_bytes(png)


def blend_pixel(buf: bytearray, width: int, height: int, x: int, y: int, r: int, g: int, b: int, a: float) -> None:
    if x < 0 or y < 0 or x >= width or y >= height or a <= 0:
        return
    idx = (y * width + x) * 4
    inv = 1.0 - a
    buf[idx] = int(buf[idx] * inv + r * a)
    buf[idx + 1] = int(buf[idx + 1] * inv + g * a)
    buf[idx + 2] = int(buf[idx + 2] * inv + b * a)
    buf[idx + 3] = 255


def fill_rect(buf: bytearray, width: int, height: int, x0: float, y0: float, x1: float, y1: float, color: tuple[int, int, int]) -> None:
    ix0, iy0 = int(x0 * width), int(y0 * height)
    ix1, iy1 = int(x1 * width), int(y1 * height)
    r, g, b = color
    for y in range(iy0, iy1):
        for x in range(ix0, ix1):
            blend_pixel(buf, width, height, x, y, r, g, b, 1.0)


def fill_rounded_bg(width: int, height: int, color: tuple[int, int, int], radius_ratio: float = 0.0) -> bytearray:
    buf = bytearray(width * height * 4)
    r, g, b = color
    rad = width * radius_ratio
    for y in range(height):
        for x in range(width):
            idx = (y * width + x) * 4
            inside = True
            if rad > 0:
                cx = min(max(x, rad), width - 1 - rad)
                cy = min(max(y, rad), height - 1 - rad)
                dx = x - cx
                dy = y - cy
                if dx * dx + dy * dy > rad * rad:
                    inside = False
            if inside:
                buf[idx] = r
                buf[idx + 1] = g
                buf[idx + 2] = b
                buf[idx + 3] = 255
    return buf


def render_icon(size: int) -> bytearray:
    navy = (15, 23, 42)         # #0F172A
    slate_panel = (30, 41, 59)  # #1E293B
    ice = (56, 189, 248)        # #38BDF8
    white = (248, 250, 252)     # #F8FAFC

    buf = fill_rounded_bg(size, size, navy, radius_ratio=0.0)
    # Subtle inner border frame
    pad = 0.11
    fill_rect(buf, size, size, pad, pad, 1 - pad, 1 - pad, slate_panel)
    fill_rect(buf, size, size, pad + 0.015, pad + 0.015, 1 - pad - 0.015, 1 - pad - 0.015, navy)

    # Top accent bar in ice blue
    fill_rect(buf, size, size, 0.20, 0.22, 0.80, 0.27, ice)

    # Geometric "T" (left, crisp white)
    fill_rect(buf, size, size, 0.21, 0.34, 0.48, 0.42, white)
    fill_rect(buf, size, size, 0.305, 0.34, 0.385, 0.72, white)

    # Geometric "E" (right, ice blue)
    fill_rect(buf, size, size, 0.54, 0.34, 0.62, 0.72, ice)
    fill_rect(buf, size, size, 0.54, 0.34, 0.79, 0.42, ice)
    fill_rect(buf, size, size, 0.54, 0.49, 0.75, 0.57, ice)
    fill_rect(buf, size, size, 0.54, 0.64, 0.79, 0.72, ice)

    return buf


def main() -> None:
    icons_dir = Path(__file__).resolve().parent.parent / "public" / "icons"
    icons_dir.mkdir(parents=True, exist_ok=True)

    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#0F172A"/>
  <rect x="52" y="52" width="408" height="408" rx="80" fill="none" stroke="#1E293B" stroke-width="10"/>
  <rect x="104" y="112" width="304" height="24" rx="12" fill="#38BDF8"/>
  <path d="M108 176h140v40h-48v156h-44V216h-48v-40z" fill="#F8FAFC"/>
  <path d="M276 176h128v40h-84v40h68v38h-68v40h84v38H276V176z" fill="#38BDF8"/>
</svg>
"""
    (icons_dir / "icon.svg").write_text(svg, encoding="utf-8")

    for filename, size in [
        ("icon-192.png", 192),
        ("icon-512.png", 512),
        ("apple-touch-icon.png", 180),
    ]:
        buf = render_icon(size)
        write_png(icons_dir / filename, size, size, buf)
        print(f"Generated {filename} ({size}x{size})")


if __name__ == "__main__":
    main()
