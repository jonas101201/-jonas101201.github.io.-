"""Pack Blender's transparent PNG frames as WebP layers and horizontal strips."""
from os import environ
from pathlib import Path
from json import loads
import re
from PIL import Image, ImageFilter

FRAMES = Path("/tmp/lernhub-companion-sprites")
OUT = Path.cwd() / "public/worlds/models"
OUT.mkdir(parents=True, exist_ok=True)
CHARACTERS = ("orbit","ember","spectre","bloom","glitch","cosmo","pflanziska")
ACCESSORIES = ("rings-holo","crystals-satellite","particles-stardust","crown-stellar","garden-flower-crown")
THUMBNAILS = (*ACCESSORIES,"body-mercury","eyes-dual","expression-smile","companion-indigo")

def save(source, name, quality=88):
    with Image.open(source) as image:
        image.save(OUT / (name + ".webp"), quality=quality, method=5)

if environ.get("COMPANION_HD_MOTION") == "1":
    folder = FRAMES / "hd-motion"
    durations = loads((Path(__file__).resolve().parents[1] / "src/features/progression/companion-motion.json").read_text())
    from math import ceil
    stage = int(environ.get("COMPANION_STAGE", "0"))
    for character, motion_times in durations.items():
        if environ.get("COMPANION_ONLY", character) != character:
            continue
        prefix = f"{character}-stage-{stage}" if stage else character
        for motion, duration in motion_times.items():
            clip = f"{prefix}-{motion}"
            paths = [folder / f"{clip}-{i:03d}.png" for i in range(ceil(duration * 24 / 1000))]
            images = []
            for path in paths:
                with Image.open(path) as frame:
                    rgba = frame.convert("RGBA")
                    # Reduce sampling noise while keeping transparent edges sharp.
                    color = rgba.convert("RGB").filter(ImageFilter.GaussianBlur(.55))
                    color.putalpha(rgba.getchannel("A"))
                    images.append(color)
            if any(image.size != (352, 352) for image in images):
                raise RuntimeError(f"Invalid frame sequence: {clip}")
            # libwebp's loop count is zero for idle and one for a single reaction.
            output = OUT / f"{clip}-motion-hd.webp"
            temporary = output.with_suffix(".tmp")
            images[0].save(
                temporary, format="WEBP", save_all=True, append_images=images[1:],
                duration=[round((i + 1) * 1000 / 24) - round(i * 1000 / 24) for i in range(len(images))],
                loop=0 if motion == "idle" else 1, quality=75, method=4, minimize_size=True,
            )
            temporary.replace(output)
    raise SystemExit(0)

if environ.get("COMPANION_HD_POSTERS") == "1":
    files = sorted(FRAMES.glob("*-hd.png"))
    expected = len(CHARACTERS) * (4 * 4 + len(ACCESSORIES))
    if len(files) != expected:
        raise RuntimeError(f"Expected {expected} HD layers, got {len(files)}")
    for file in files:
        with Image.open(file) as image:
            if image.size != (352, 352):
                raise RuntimeError(f"Invalid HD layer size: {file.name}")
        save(file, file.stem, quality=89)
    raise SystemExit(0)

for name in CHARACTERS:
    save(FRAMES / f"{name}-idle-0.png", name+"-poster")
    for layer in ACCESSORIES:
        save(FRAMES / f"{name}-{layer}.png", name+"-"+layer)
    for file in sorted(FRAMES.glob(name+"-stage-*.png")):
        if not re.search(r"-(idle|greet|celebrate)-\d+$", file.stem):
            save(file, file.stem)
    for stage in range(4):
        prefix = f"{name}-stage-{stage}" if stage else name
        for motion in ("idle","greet","celebrate"):
            first=Image.open(FRAMES / f"{prefix}-{motion}-0.png")
            width,height=first.size
            strip=Image.new("RGBA",(width*12,height))
            for index in range(12):
                with Image.open(FRAMES / f"{prefix}-{motion}-{index}.png") as frame:
                    strip.paste(frame,(index*width,0))
            strip.save(OUT / f"{prefix}-{motion}-sprite.webp",quality=83,method=5)

for name in THUMBNAILS:
    save(Path("/tmp") / f"lernhub-{name}-accessory.png", name+"-accessory")
