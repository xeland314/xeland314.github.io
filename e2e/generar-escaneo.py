"""Genera escaneo-girado.pdf: cuatro hojas como las de un escáner (necesita Pillow).

Reúne lo que rompía las herramientas: imagen en blanco y negro CCITT, /Rotate alterno (270 y 90)
y un CropBox menor que el MediaBox. El dibujo es asimétrico para notar giros y reflejos.
"""
import io
from pathlib import Path
from PIL import Image, ImageDraw

ANCHO, ALTO = 1120, 792  # hoja derecha, a 2 px por punto más el margen oculto

def hoja(n):
    img = Image.new("1", (ANCHO, ALTO), 1)
    d = ImageDraw.Draw(img)
    d.rectangle((60, 60, 420, 200), fill=0)            # bloque arriba a la izquierda
    d.polygon([(1040, 80), (1040, 420), (760, 80)], fill=0)  # triángulo arriba a la derecha
    for i in range(n):                                  # tantas barras como número de hoja
        d.rectangle((80 + i * 90, 520, 130 + i * 90, 720), fill=0)
    for y in range(480, 720, 24):                       # renglones abajo a la derecha
        d.line((560, y, 1000 - (y - 480), y), fill=0, width=6)
    return img

def ccitt(img):
    buf = io.BytesIO()
    img.save(buf, "TIFF", compression="group4", tiffinfo={278: img.height})
    buf.seek(0)
    tif = Image.open(buf)
    (ini,), (largo,) = tif.tag_v2[273], tif.tag_v2[279]
    return buf.getvalue()[ini:ini + largo], tif.tag_v2[262] == 1

objs = ["<< /Type /Catalog /Pages 2 0 R >>", None]
paginas = []
for n in range(1, 5):
    rot = 270 if n % 2 else 90
    img = hoja(n).rotate(rot, expand=True)  # guardada girada: /Rotate la endereza
    w, h = img.width / 2, img.height / 2
    datos, blanco_es_cero = ccitt(img)
    num = len(objs) + 1
    objs.append(f"<< /Type /Page /Parent 2 0 R /Rotate {rot} /MediaBox [0 0 {w} {h}] "
                f"/CropBox [6 14 {w - 20} {h - 40}] /Contents {num + 1} 0 R "
                f"/Resources << /XObject << /I {num + 2} 0 R >> >> >>")
    dibujo = f"{w} 0 0 {h} 0 0 cm /I Do"
    objs.append((f"<< /Length {len(dibujo)} >>", dibujo.encode()))
    objs.append((f"<< /Type /XObject /Subtype /Image /Width {img.width} /Height {img.height} "
                 f"/ColorSpace /DeviceGray /BitsPerComponent 1 /Filter /CCITTFaxDecode /DecodeParms "
                 f"<< /K -1 /Columns {img.width} /Rows {img.height} "
                 f"/BlackIs1 {'true' if blanco_es_cero else 'false'} >> /Length {len(datos)} >>", datos))
    paginas.append(f"{num} 0 R")
objs[1] = f"<< /Type /Pages /Count 4 /Kids [{' '.join(paginas)}] >>"

out, pos = bytearray(b"%PDF-1.4\n"), []
for i, o in enumerate(objs, 1):
    pos.append(len(out))
    cab, datos = o if isinstance(o, tuple) else (o, None)
    out += f"{i} 0 obj\n{cab}\n".encode()
    if datos is not None:
        out += b"stream\n" + datos + b"\nendstream\n"
    out += b"endobj\n"
xref = len(out)
out += f"xref\n0 {len(objs) + 1}\n0000000000 65535 f \n".encode()
out += b"".join(f"{p:010d} 00000 n \n".encode() for p in pos)
out += f"trailer\n<< /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode()
Path(__file__).with_name("escaneo-girado.pdf").write_bytes(out)
