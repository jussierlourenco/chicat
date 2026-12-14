#!/usr/bin/env python3
"""Generate deterministic synthetic PNG/MP3 assets and manifest.json for W01 POC."""
import hashlib
import json
import math
import os
import struct
import subprocess
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"


def write_png(path: Path, width: int, height: int, pixels: bytearray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    raw = bytearray()
    stride = width * 4
    for y in range(height):
        raw.append(0)  # filter type 0
        raw.extend(pixels[y * stride : (y + 1) * stride])

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw), level=6)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
    path.write_bytes(png)


def set_px(buf: bytearray, w: int, h: int, x: int, y: int, rgba: tuple[int, int, int, int]) -> None:
    if 0 <= x < w and 0 <= y < h:
        idx = (y * w + x) * 4
        buf[idx : idx + 4] = bytes(rgba)


def fill_rect(buf: bytearray, w: int, h: int, x0: int, y0: int, rw: int, rh: int, rgba: tuple[int, int, int, int]) -> None:
    for y in range(max(0, y0), min(h, y0 + rh)):
        for x in range(max(0, x0), min(w, x0 + rw)):
            set_px(buf, w, h, x, y, rgba)


def fill_circle(buf: bytearray, w: int, h: int, cx: float, cy: float, r: float, rgba: tuple[int, int, int, int]) -> None:
    r2 = r * r
    for y in range(max(0, int(cy - r - 1)), min(h, int(cy + r + 2))):
        for x in range(max(0, int(cx - r - 1)), min(w, int(cx + r + 2))):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r2:
                set_px(buf, w, h, x, y, rgba)


def fill_triangle(buf: bytearray, w: int, h: int, p1, p2, p3, rgba) -> None:
    min_x = max(0, int(min(p1[0], p2[0], p3[0])))
    max_x = min(w - 1, int(max(p1[0], p2[0], p3[0])))
    min_y = max(0, int(min(p1[1], p2[1], p3[1])))
    max_y = min(h - 1, int(max(p1[1], p2[1], p3[1])))

    def sign(a, b, c):
        return (a[0] - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (a[1] - c[1])

    for y in range(min_y, max_y + 1):
        for x in range(min_x, max_x + 1):
            d1 = sign((x, y), p1, p2)
            d2 = sign((x, y), p2, p3)
            d3 = sign((x, y), p3, p1)
            if not (((d1 < 0) or (d2 < 0) or (d3 < 0)) and ((d1 > 0) or (d2 > 0) or (d3 > 0))):
                set_px(buf, w, h, x, y, rgba)


def draw_kitten(buf: bytearray, w: int, h: int, ox: int, oy: int, scale: float, happy: bool, bob_y: int) -> None:
    cream = (249, 230, 205, 255)
    caramel = (201, 140, 91, 255)
    ink = (60, 52, 51, 255)
    sage = (155, 198, 155, 255)
    peach = (246, 214, 200, 255)
    gold = (235, 197, 109, 255)

    cx = ox + 64 * scale
    cy = oy + (72 + bob_y) * scale
    # Body
    fill_circle(buf, w, h, cx, cy + 16 * scale, 22 * scale, cream)
    # Tail
    tail_y = cy + (12 if happy else 20) * scale
    fill_circle(buf, w, h, cx + 24 * scale, tail_y, 7 * scale, caramel)
    # Sage scarf
    fill_rect(buf, w, h, int(cx - 18 * scale), int(cy - 2 * scale), int(36 * scale), int(9 * scale), sage)
    # Ears
    ear_lift = -3 if happy else 0
    fill_triangle(
        buf, w, h,
        (cx - 22 * scale, cy - 16 * scale),
        (cx - 16 * scale, cy - (38 - ear_lift) * scale),
        (cx - 4 * scale, cy - 22 * scale),
        cream,
    )
    fill_triangle(
        buf, w, h,
        (cx + 22 * scale, cy - 16 * scale),
        (cx + 16 * scale, cy - (38 - ear_lift) * scale),
        (cx + 4 * scale, cy - 22 * scale),
        caramel,
    )
    # Head
    fill_circle(buf, w, h, cx, cy - 14 * scale, 22 * scale, cream)
    # Asymmetric caramel patch
    fill_circle(buf, w, h, cx + 10 * scale, cy - 22 * scale, 9 * scale, caramel)
    # Cheeks & eyes
    fill_circle(buf, w, h, cx - 12 * scale, cy - 10 * scale, 3 * scale, peach)
    fill_circle(buf, w, h, cx + 12 * scale, cy - 10 * scale, 3 * scale, peach)
    eye_r = 3.2 * scale if happy else 2.8 * scale
    fill_circle(buf, w, h, cx - 8 * scale, cy - 15 * scale, eye_r, ink)
    fill_circle(buf, w, h, cx + 8 * scale, cy - 15 * scale, eye_r, ink)
    # Nose
    fill_circle(buf, w, h, cx, cy - 11 * scale, 2 * scale, (217, 130, 120, 255))
    # Happy star
    if happy:
        fill_circle(buf, w, h, cx - 28 * scale, cy - 36 * scale, 4 * scale, gold)
        fill_circle(buf, w, h, cx + 28 * scale, cy - 38 * scale, 4 * scale, gold)


def generate_icons() -> None:
    paper = (255, 248, 238, 255)
    border = (137, 84, 71, 255)
    for name, size in [("icon-192.png", 192), ("icon-512.png", 512), ("apple-touch-icon.png", 180)]:
        buf = bytearray(paper * (size * size))
        pad = max(6, size // 24)
        fill_rect(buf, size, size, 0, 0, size, pad, border)
        fill_rect(buf, size, size, 0, size - pad, size, pad, border)
        fill_rect(buf, size, size, 0, 0, pad, size, border)
        fill_rect(buf, size, size, size - pad, 0, pad, size, border)
        draw_kitten(buf, size, size, 0, int(size * 0.08), size / 128.0, happy=True, bob_y=0)
        write_png(PUBLIC / "icons" / name, size, size, buf)


def generate_pack_graphics() -> None:
    # 1. Sprite sheet: 4 frames x 128x128
    sw, sh = 512, 128
    sheet = bytearray(b"\x00" * (sw * sh * 4))
    draw_kitten(sheet, sw, sh, 0, 0, 1.0, happy=False, bob_y=0)
    draw_kitten(sheet, sw, sh, 128, 0, 1.0, happy=False, bob_y=-2)
    draw_kitten(sheet, sw, sh, 256, 0, 1.0, happy=True, bob_y=-4)
    draw_kitten(sheet, sw, sh, 384, 0, 1.0, happy=True, bob_y=0)
    write_png(PUBLIC / "packs" / "poc-v1" / "sprites" / "kitten-sheet.png", sw, sh, sheet)

    # 2. Room background: 1024x768
    rw, rh = 1024, 768
    wall = (255, 248, 238, 255)
    floor = (242, 226, 204, 255)
    sky = (215, 234, 244, 255)
    sage = (213, 233, 212, 255)
    rug = (246, 214, 200, 255)
    wood = (176, 128, 92, 255)
    bowl = (137, 84, 71, 255)
    water = (106, 179, 219, 255)

    room = bytearray(wall * (rw * rh))
    fill_rect(room, rw, rh, 0, 480, rw, 288, floor)
    # Window
    fill_rect(room, rw, rh, 120, 110, 260, 200, wood)
    fill_rect(room, rw, rh, 134, 124, 232, 172, sky)
    # Plant silhouette
    fill_circle(room, rw, rh, 850, 390, 56, sage)
    fill_rect(room, rw, rh, 822, 430, 56, 60, wood)
    # Rug
    fill_rect(room, rw, rh, 250, 540, 520, 150, rug)
    # Table & water bowl
    fill_rect(room, rw, rh, 620, 460, 210, 26, wood)
    fill_rect(room, rw, rh, 645, 486, 18, 90, wood)
    fill_rect(room, rw, rh, 790, 486, 18, 90, wood)
    fill_circle(room, rw, rh, 725, 446, 26, bowl)
    fill_circle(room, rw, rh, 725, 440, 18, water)
    write_png(PUBLIC / "packs" / "poc-v1" / "backgrounds" / "room-poc.png", rw, rh, room)


def generate_audio() -> None:
    audio_dir = PUBLIC / "packs" / "poc-v1" / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)
    specs = [
        (
            "voice-water.mp3",
            ["sine=frequency=440:duration=0.2", "sine=frequency=554:duration=0.2", "sine=frequency=659:duration=0.25"],
            "concat=n=3:v=0:a=1,afade=t=out:st=0.55:d=0.1",
        ),
        (
            "sfx-happy.mp3",
            ["sine=frequency=523:duration=0.18", "sine=frequency=784:duration=0.25"],
            "concat=n=2:v=0:a=1,afade=t=out:st=0.33:d=0.1",
        ),
        (
            "sfx-hint.mp3",
            ["sine=frequency=392:duration=0.3"],
            "afade=t=out:st=0.15:d=0.15",
        ),
    ]
    for filename, inputs, flt in specs:
        out_path = audio_dir / filename
        cmd = ["ffmpeg", "-y", "-loglevel", "error"]
        for src in inputs:
            cmd.extend(["-f", "lavfi", "-i", src])
        cmd.extend([
            "-filter_complex", flt,
            "-ac", "1", "-ar", "44100", "-b:a", "64k",
            str(out_path),
        ])
        subprocess.run(cmd, check=True)


def write_manifest() -> None:
    pack_dir = PUBLIC / "packs" / "poc-v1"
    entries = [
        ("bg-room-poc", "backgrounds/room-poc.png", "image/png"),
        ("sprite-kitten", "sprites/kitten-sheet.png", "image/png"),
        ("audio-voice-water", "audio/voice-water.mp3", "audio/mpeg"),
        ("audio-sfx-happy", "audio/sfx-happy.mp3", "audio/mpeg"),
        ("audio-sfx-hint", "audio/sfx-hint.mp3", "audio/mpeg"),
    ]
    assets = []
    for asset_id, rel, mime in entries:
        data = (pack_dir / rel).read_bytes()
        assets.append({
            "id": asset_id,
            "path": f"/packs/poc-v1/{rel}",
            "sha256": hashlib.sha256(data).hexdigest(),
            "bytes": len(data),
            "mime": mime,
            "provenanceId": "synthetic-poc-w01",
        })
    manifest = {
        "version": "poc-v1",
        "schemaVersion": 1,
        "engineVersion": "1.0.0-poc",
        "assets": assets,
    }
    (pack_dir / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    generate_icons()
    generate_pack_graphics()
    generate_audio()
    write_manifest()
    print("Generated synthetic POC assets and manifest.json")
