#!/usr/bin/env python3
"""Generate LastPick (라스트픽) PWA icons and OG image."""
from PIL import Image, ImageDraw, ImageFont

BG1 = (12, 24, 19)
BG2 = (24, 48, 36)
LIME = (182, 242, 74)
CORAL = (255, 122, 61)
WHITE = (244, 248, 240)

KR_BOLD = "/workspace/.local/share/fonts/NanumGothic-Bold.ttf"
KR_REG = "/workspace/.local/share/fonts/NanumGothic-Regular.ttf"


def tag_points(cx, cy, w, h, angle_deg=-38):
    import math
    a = math.radians(angle_deg)
    ca, sa = math.cos(a), math.sin(a)
    # tag silhouette: rectangle with pointed left end
    pts = [
        (-w / 2, 0),
        (-w / 2 + h / 2.0, -h / 2),
        (w / 2, -h / 2),
        (w / 2, h / 2),
        (-w / 2 + h / 2.0, h / 2),
    ]
    out = []
    for x, y in pts:
        out.append((cx + x * ca - y * sa, cy + x * sa + y * ca))
    return out


def draw_icon(size, maskable=False, path="icon.png"):
    img = Image.new("RGB", (size, size), BG1)
    d = ImageDraw.Draw(img)
    # vertical gradient
    for y in range(size):
        t = y / max(size - 1, 1)
        c = tuple(int(BG1[i] + (BG2[i] - BG1[i]) * t) for i in range(3))
        d.line([(0, y), (size, y)], fill=c)
    pad = int(size * (0.20 if maskable else 0.10))
    box = size - pad * 2
    # soft lime glow circle
    d.ellipse([pad, pad, pad + box, pad + box], outline=(60, 96, 60), width=max(2, size // 90))
    cx, cy = size / 2, size / 2
    tag_w = box * 0.66
    tag_h = box * 0.46
    d.polygon(tag_points(cx, cy, tag_w, tag_h), fill=LIME)
    # hole
    hr = tag_h * 0.13
    import math
    a = math.radians(-38)
    hx = cx + (-tag_w / 2 + tag_h * 0.30) * math.cos(a) - 0 * math.sin(a)
    hy = cy + (-tag_w / 2 + tag_h * 0.30) * math.sin(a)
    d.ellipse([hx - hr, hy - hr, hx + hr, hy + hr], fill=BG1)
    # percent mark
    f = None
    for cand in [KR_BOLD, KR_REG]:
        try:
            f = ImageFont.truetype(cand, int(tag_h * 0.52))
            break
        except Exception:
            pass
    if f:
        txt = "%"
        bb = d.textbbox((0, 0), txt, font=f)
        tw, th = bb[2] - bb[0], bb[3] - bb[1]
        d.text((cx + tag_w * 0.10 - tw / 2, cy - th / 2 - bb[1]), txt, font=f, fill=BG1)
    img.save(path, "PNG", optimize=True)
    print("saved", path, size)


def og_image(path="og-image.png"):
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), BG1)
    d = ImageDraw.Draw(img)
    for y in range(H):
        t = y / (H - 1)
        c = tuple(int(BG1[i] + (BG2[i] - BG1[i]) * t) for i in range(3))
        d.line([(0, y), (W, y)], fill=c)
    # accents
    d.ellipse([W - 420, -180, W + 120, 360], fill=(26, 56, 38))
    d.ellipse([-160, H - 300, 320, H + 160], fill=(20, 44, 32))
    try:
        f_big = ImageFont.truetype(KR_BOLD, 86)
        f_mid = ImageFont.truetype(KR_BOLD, 40)
        f_small = ImageFont.truetype(KR_REG, 28)
    except Exception:
        f_big = f_mid = f_small = ImageFont.load_default()
    d.polygon(tag_points(165, 145, 210, 138, -30), fill=LIME)
    d.text((185, 145), "%", font=ImageFont.truetype(KR_BOLD, 62), fill=BG1, anchor="mm")
    d.text((390, 112), "LASTPICK · 라스트픽", font=f_small, fill=LIME)
    d.text((390, 152), "오늘 안에, 반값으로", font=f_big, fill=WHITE)
    d.text((120, 285), "마감 임박 식품 · 못난이 농산물 · 당일 빈방", font=f_mid, fill=WHITE)
    d.text((120, 350), "오늘 안에 파는 사람과 오늘 안에 사는 사람을 연결합니다", font=f_small, fill=(196, 214, 190))
    d.rounded_rectangle([120, 420, 520, 492], radius=36, fill=LIME)
    d.text((320, 456), "특가 보드 · 손실 계산기", font=ImageFont.truetype(KR_BOLD, 28), fill=BG1, anchor="mm")
    d.text((560, 448), "월 4,900원 VIP 알림 패스 · 첫 3건 무료 등록", font=f_small, fill=(196, 214, 190))
    img.save(path, "PNG", optimize=True)
    print("saved", path)


if __name__ == "__main__":
    draw_icon(192, path="icon-192.png")
    draw_icon(512, path="icon-512.png")
    draw_icon(512, maskable=True, path="icon-maskable-512.png")
    draw_icon(180, path="apple-touch-icon.png")
    draw_icon(32, path="favicon-32.png")
    og_image()
    ico = Image.open("icon-192.png").resize((48, 48), Image.LANCZOS)
    ico.save("favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    print("saved favicon.ico")
