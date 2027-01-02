#!/usr/bin/env python3
"""Trae el gato de pixel-desk al creador (/pixel-desk/).

    python3 scripts/pixel-desk-cat.py ../../apps/this_pc/pixel-desk

Lee android/app/src/main/assets y escribe:
  public/assets/images/pixel-desk/cat.png   atlas y, debajo, a qué zona pertenece cada píxel
  src/components/tools/pixel-desk/catData.js   cuadros, animaciones y paleta de origen
  src/components/tools/pixel-desk/presets.json los gatos de serie
y copia de android/tools/export/creator:
  public/assets/images/pixel-desk/cat-skin.png      qué celda del modelo 3D se ve en cada píxel
  src/components/tools/pixel-desk/cat-model.json    el modelo: cajas y poses
"""
import json
import shutil
import sys
from pathlib import Path

from PIL import Image

repo = Path(__file__).resolve().parent.parent
desk = Path(sys.argv[1]).resolve()
src = desk / "android/app/src/main/assets"
creator = desk / "android/tools/export/creator"
tool = repo / "src/components/tools/pixel-desk"

spec = json.loads((src / "dark/scene.json").read_text())
cats = json.loads((src / "cats.json").read_text())
cat = Image.open(src / "dark/day/cat.png").convert("RGBA")
roles = Image.open(src / "cat-roles.png").convert("RGBA")
assert cat.size == roles.size
sheet = Image.new("RGBA", (cat.width, cat.height * 2))
sheet.paste(cat, (0, 0))
sheet.paste(roles, (0, cat.height))
out = repo / "public/assets/images/pixel-desk/cat.png"
out.parent.mkdir(parents=True, exist_ok=True)
sheet.quantize(256).save(out, optimize=True) if len(sheet.getcolors(1 << 20)) <= 256 else sheet.save(out, optimize=True)

shutil.copyfile(creator / "cat-skin.png", out.parent / "cat-skin.png")
shutil.copyfile(creator / "cat-model.json", tool / "cat-model.json")

names = ["sit", "blink", "napIn", "sleep", "napOut", "peek", "bellyIn", "bellyLoop", "bellyOut"]
data = {
    "aw": cat.width, "ah": cat.height,
    "base": cats[0]["palette"],
    "frames": ";".join(",".join(map(str, f)) for f in spec["frames"]),
    "anims": {n: spec["anim"][n] for n in names},
    "z": [[p["x"], p["y"]] for p in spec["z"]],
    # De la vuelta de la siesta: camina hacia la derecha, de cara.
    "walk": [91, 91, 92, 92, 93, 93, 92, 92],
}
(tool / "catData.js").write_text(f"""// Datos del gato de pixel-desk. Generado por scripts/pixel-desk-cat.py: no editar a mano.
//
// cat.png son dos hojas iguales, una sobre otra: el gato de día y, debajo, la
// zona de cada píxel en gris: 1 cuerpo, 2 rayas, 3 pecho, 4 orejas, 5 ojos, 6 nariz.
// `base` son los colores con que está horneado: recolorear es multiplicar cada
// píxel por color nuevo / base, así se conserva el sombreado.
(function () {{
  'use strict';
  window.PixelDeskData = {json.dumps(data, separators=(",", ":"))};
}})();
""")
(tool / "presets.json").write_text("[\n" + ",\n".join("  " + json.dumps(c, ensure_ascii=False) for c in cats) + "\n]\n")
print(out.stat().st_size, "bytes")
