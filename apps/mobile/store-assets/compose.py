"""
App Store ekran görüntüsü üretici (MyShelfie).

Ham simülatör görüntüsünü (iPhone 17 / 17 Pro Max, ⌘S) bordo zemin, başlık ve
telefon çerçevesiyle birleştirir. Düzen 1.0'daki görüntülerle (app-store/en)
birebir aynıdır: 1320×2868 (6.9") ve 1206×2622 (6.3").

Kullanım:
  cd apps/mobile/store-assets && python3 compose.py screens.json   (Pillow gerekir)
screens.json: [{"src": "raw/recap.png", "out": "01-recap.png",
                "line1": "Your year", "line2": "in books.", "sub": "…"}]
Ham görüntüleri raw/ klasörüne koy. Bezelli bir pencere görüntüsüyse
"crop": [x0, y0, x1, y1] ile ekran alanı verilebilir. Çıktılar app-store/en
(6.9") ve app-store/en-6.3 klasörlerine yazılır.
"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
# Fontlar uygulamanın kullandığı paketlerden (@expo-google-fonts)
_GF = os.path.join(HERE, "..", "..", "..", "node_modules", "@expo-google-fonts")
FONT_FILES = {
    "Fraunces_600SemiBold.ttf": os.path.join(_GF, "fraunces", "600SemiBold"),
    "Fraunces_600SemiBold_Italic.ttf": os.path.join(_GF, "fraunces", "600SemiBold_Italic"),
    "Inter_400Regular.ttf": os.path.join(_GF, "inter", "400Regular"),
}

BG = (90, 33, 52)
CREAM = (254, 249, 244)
GOLD = (224, 184, 102)
SUB = (236, 214, 200)
BEZEL = (40, 12, 22)

# 1320 genişlikteki ölçüler (1.0 görüntülerinden ölçüldü)
W, H = 1320, 2868
FRAME = (160, 630, 1160)  # sol, üst, sağ
BEZEL_W = 10
RADIUS = 100
LINE1_TOP, LINE2_TOP, SUB_TOP = 194, 326, 470
LINE1_WIDTH_REF = ("Every book on", 708)  # boyut kalibrasyonu
SUB_WIDTH_REF = ("Reading, read or up next — at a glance.", 849)


def font(name, size):
    return ImageFont.truetype(os.path.join(FONT_FILES[name], name), size)


def fit_size(name, text, width):
    lo, hi = 10, 300
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if font(name, mid).getlength(text) <= width:
            lo = mid
        else:
            hi = mid - 1
    return lo


HEAD_SIZE = fit_size("Fraunces_600SemiBold.ttf", *LINE1_WIDTH_REF)
SUB_SIZE = fit_size("Inter_400Regular.ttf", *SUB_WIDTH_REF)


def draw_centered(draw, text, top, fnt, fill):
    left, t, right, _ = draw.textbbox((0, 0), text, font=fnt)
    draw.text(((W - (right - left)) / 2 - left, top - t), text, font=fnt, fill=fill)


def rounded_mask(size, radius):
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), radius, fill=255)
    return mask


def compose(spec, base_dir):
    shot = Image.open(os.path.join(base_dir, spec["src"])).convert("RGB")
    if "crop" in spec:
        shot = shot.crop(tuple(spec["crop"]))

    canvas = Image.new("RGB", (W, H), BG)
    left, top, right = FRAME
    screen_w = right - left - 2 * BEZEL_W
    screen_h = round(shot.height * screen_w / shot.width)
    frame_h = screen_h + 2 * BEZEL_W

    # Yumuşak gölge
    shadow = Image.new("L", (W, H), 0)
    ImageDraw.Draw(shadow).rounded_rectangle((left, top + 18, right, top + frame_h + 18), RADIUS, fill=110)
    shadow = shadow.filter(ImageFilter.GaussianBlur(28))
    canvas.paste(Image.new("RGB", (W, H), (30, 8, 16)), (0, 0), shadow)

    # Çerçeve ve ekran
    ImageDraw.Draw(canvas).rounded_rectangle((left, top, right - 1, top + frame_h - 1), RADIUS, fill=BEZEL)
    screen = shot.resize((screen_w, screen_h), Image.LANCZOS)
    canvas.paste(screen, (left + BEZEL_W, top + BEZEL_W), rounded_mask(screen.size, RADIUS - BEZEL_W))

    # Başlık: krem satır + altın italik satır + alt metin
    draw = ImageDraw.Draw(canvas)
    draw_centered(draw, spec["line1"], LINE1_TOP, font("Fraunces_600SemiBold.ttf", HEAD_SIZE), CREAM)
    draw_centered(draw, spec["line2"], LINE2_TOP, font("Fraunces_600SemiBold_Italic.ttf", HEAD_SIZE), GOLD)
    draw_centered(draw, spec["sub"], SUB_TOP, font("Inter_400Regular.ttf", SUB_SIZE), SUB)

    return canvas


def main(path):
    base_dir = os.path.dirname(os.path.abspath(path))
    for spec in json.load(open(path, encoding="utf-8")):
        img = compose(spec, base_dir)
        for folder, size in (("en", (1320, 2868)), ("en-6.3", (1206, 2622))):
            out_dir = os.path.join(base_dir, "app-store", folder)
            os.makedirs(out_dir, exist_ok=True)
            out = img if size == (W, H) else img.resize(size, Image.LANCZOS)
            out.save(os.path.join(out_dir, spec["out"]), optimize=True)
            print(os.path.join(folder, spec["out"]), out.size)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "screens.json")
