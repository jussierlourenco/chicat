#!/usr/bin/env python3
"""Generate deterministic synthetic graphics (5 scenes + kitten sheet), 50 word MP3s, SFX, and v1/v2 manifests for W05."""
import hashlib
import json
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
        raw.append(0)
        raw.extend(pixels[y * stride : (y + 1) * stride])

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw), level=6)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b""))


def fill_rect(buf: bytearray, w: int, h: int, x0: int, y0: int, rw: int, rh: int, rgba: tuple[int, int, int, int]) -> None:
    color = bytes(rgba)
    for y in range(max(0, y0), min(h, y0 + rh)):
        start = (y * w + max(0, x0)) * 4
        end = (y * w + min(w, x0 + rw)) * 4
        count = (end - start) // 4
        if count > 0:
            buf[start:end] = color * count


def fill_circle(buf: bytearray, w: int, h: int, cx: float, cy: float, r: float, rgba: tuple[int, int, int, int]) -> None:
    r2 = r * r
    color = bytes(rgba)
    for y in range(max(0, int(cy - r - 1)), min(h, int(cy + r + 2))):
        for x in range(max(0, int(cx - r - 1)), min(w, int(cx + r + 2))):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r2:
                idx = (y * w + x) * 4
                buf[idx : idx + 4] = color


def generate_scene_backgrounds(target_dir: Path) -> None:
    rw, rh = 1024, 768
    scenes = {
        "room-s01-bedroom.png": ((255, 248, 238, 255), (246, 214, 200, 255), (176, 128, 92, 255), (215, 234, 244, 255)),
        "room-s02-living.png": ((255, 248, 238, 255), (242, 226, 204, 255), (137, 84, 71, 255), (213, 233, 212, 255)),
        "room-s03-kitchen.png": ((255, 248, 238, 255), (238, 224, 202, 255), (176, 128, 92, 255), (106, 179, 219, 255)),
        "room-s04-bathroom.png": ((244, 250, 252, 255), (215, 234, 244, 255), (190, 212, 224, 255), (213, 233, 212, 255)),
        "room-s05-garden.png": ((215, 234, 244, 255), (174, 214, 170, 255), (137, 84, 71, 255), (235, 197, 109, 255)),
    }
    for fname, (wall, floor, accent1, accent2) in scenes.items():
        buf = bytearray(wall * (rw * rh))
        fill_rect(buf, rw, rh, 0, 470, rw, 298, floor)
        # Window / sky feature
        fill_rect(buf, rw, rh, 120, 110, 250, 190, accent1)
        fill_rect(buf, rw, rh, 134, 124, 222, 162, accent2)
        # Central focal furniture / garden tree
        fill_rect(buf, rw, rh, 610, 440, 230, 36, accent1)
        fill_rect(buf, rw, rh, 635, 476, 20, 96, accent1)
        fill_rect(buf, rw, rh, 795, 476, 20, 96, accent1)
        fill_circle(buf, rw, rh, 725, 420, 32, accent2)
        write_png(target_dir / "backgrounds" / fname, rw, rh, buf)


def generate_word_audios(target_dir: Path) -> None:
    adir = target_dir / "audio"
    adir.mkdir(parents=True, exist_ok=True)
    # Generate 50 short distinct mono MP3 cues for W001..W050
    for idx in range(1, 51):
        out_path = adir / f"voice-w{idx:03d}.mp3"
        if out_path.exists():
            continue
        f1 = 330 + (idx % 12) * 28
        f2 = f1 + 90
        cmd = [
            "ffmpeg", "-y", "-loglevel", "error",
            "-f", "lavfi", "-i", f"sine=frequency={f1}:duration=0.18",
            "-f", "lavfi", "-i", f"sine=frequency={f2}:duration=0.22",
            "-filter_complex", "concat=n=2:v=0:a=1,afade=t=out:st=0.30:d=0.1",
            "-ac", "1", "-ar", "44100", "-b:a", "48k",
            str(out_path),
        ]
        subprocess.run(cmd, check=True)


def write_pack_manifest(version: str) -> None:
    pdir = PUBLIC / "packs" / version
    entries = [
        ("bg-s01-bedroom", "backgrounds/room-s01-bedroom.png", "image/png"),
        ("bg-s02-living", "backgrounds/room-s02-living.png", "image/png"),
        ("bg-s03-kitchen", "backgrounds/room-s03-kitchen.png", "image/png"),
        ("bg-s04-bathroom", "backgrounds/room-s04-bathroom.png", "image/png"),
        ("bg-s05-garden", "backgrounds/room-s05-garden.png", "image/png"),
        ("bg-room-sample", "backgrounds/room-poc.png", "image/png"),
        ("sprite-kitten-sample", "sprites/kitten-sheet.png", "image/png"),
        ("audio-voice-sample", "audio/voice-water.mp3", "audio/mpeg"),
        ("audio-voice-bowl", "audio/voice-bowl.mp3", "audio/mpeg"),
        ("audio-voice-table", "audio/voice-table.mp3", "audio/mpeg"),
        ("audio-sfx-happy", "audio/sfx-happy.mp3", "audio/mpeg"),
        ("audio-sfx-hint", "audio/sfx-hint.mp3", "audio/mpeg"),
    ]
    for idx in range(1, 51):
        wid = f"w{idx:03d}"
        entries.append((f"audio-word-{wid}", f"audio/voice-{wid}.mp3", "audio/mpeg"))

    assets = []
    for aid, rel, mime in entries:
        data = (pdir / rel).read_bytes()
        assets.append({
            "id": aid,
            "path": f"/packs/{version}/{rel}",
            "sha256": hashlib.sha256(data).hexdigest(),
            "bytes": len(data),
            "mime": mime,
            "provenanceId": f"synthetic-w05-{version}",
        })
    manifest = {
        "version": version,
        "schemaVersion": 1,
        "engineVersion": "1.0.0",
        "assets": assets,
    }
    (pdir / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    v1_dir = PUBLIC / "packs" / "v1"
    v2_dir = PUBLIC / "packs" / "v2"
    generate_scene_backgrounds(v1_dir)
    generate_word_audios(v1_dir)
    # Mirror synthetic assets cleanly to v2 fixture
    for sub in ("backgrounds", "audio"):
        (v2_dir / sub).mkdir(parents=True, exist_ok=True)
        for src in (v1_dir / sub).iterdir():
            (v2_dir / sub / src.name).write_bytes(src.read_bytes())
    write_pack_manifest("v1")
    write_pack_manifest("v2")
    print("Generated W05 5 scene backgrounds, 50 word MP3s, and v1/v2 manifests")
