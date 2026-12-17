#!/usr/bin/env python3
"""Generate SkyLink (스카이링크 화상과외) PWA icons and OG image."""
from PIL import Image, ImageDraw, ImageFont

BG1 = (8, 15, 30)
BG2 = (16, 32, 60)
CYAN = (56, 189, 248)
SKY = (125, 211, 252)
WHITE = (238, 243, 255)
GOLD = (245, 158, 11)

KR_BOLD = "/workspace/.local/share/fonts/NanumGothic-Bold.ttf"
KR_REG = "/workspace/.local/share/fonts/NanumGothic-Regular.ttf"


def font(size, bold=True):
    try:
        return ImageFont.truetype(KR_BOLD if bold else KR_REG, size)
    except Exception:
        return ImageFont.load_default()


def gradient(size):
    img = Image.new("RGB", (size, size), BG1)
    d = ImageDraw.Draw(img)
    for y in range(size):
        t = y / max(size - 1, 1)
        c = tuple(int(BG1[i] + (BG2[i] - BG1[i]) * t) for i in range(3))
        d.line([(0, y), (size, y)], fill=c)
    return img


def draw_icon(size, maskable=False, path="icon.png"):
    img = gradient(size)
    d = ImageDraw.Draw(img, "RGBA")
    cx = size / 2
    # art box: maskable art stays inside the 80% safe zone
    s = size * (0.52 if maskable else 0.64)
    cy = size * (0.46 if maskable else 0.44)

    # soft glow
    d.ellipse([cx - s * 0.72, cy - s * 0.72, cx + s * 0.72, cy + s * 0.72],
              fill=(56, 189, 248, 24))

    # mortarboard (graduation cap)
    half_w = s * 0.60
    cap_h = s * 0.26
    top = cy - s * 0.10
    d.polygon([(cx, top - cap_h), (cx + half_w, top), (cx, top + cap_h), (cx - half_w, top)], fill=CYAN)

    # cap base
    bw = s * 0.36
    base = [
        (cx - bw, top + s * 0.05),
        (cx + bw, top + s * 0.05),
        (cx + bw, top + s * 0.34),
        (cx, top + s * 0.50),
        (cx - bw, top + s * 0.34),
    ]
    d.polygon(base, fill=SKY)

    # tassel (hangs on the right, stays above the link mark)
    tx = cx + half_w * 0.82
    d.line([(tx, top + s * 0.01), (tx, top + s * 0.30)], fill=WHITE, width=max(2, int(size * 0.016)))
    r = max(2, int(size * 0.024))
    d.ellipse([tx - r, top + s * 0.30, tx + r, top + s * 0.30 + 2 * r], fill=GOLD)

    # link rings under the cap (sky-link)
    ring_r = s * 0.115
    ring_y = cy + s * 0.66
    line_w = max(2, int(size * 0.022))
    for dx in (-ring_r * 0.95, ring_r * 0.95):
        d.ellipse([cx + dx - ring_r, ring_y - ring_r, cx + dx + ring_r, ring_y + ring_r],
                  outline=SKY, width=line_w)

    img.save(path, "PNG")
    print("wrote", path)


def draw_og(path="og-image.png"):
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), BG1)
    d = ImageDraw.Draw(img, "RGBA")
    for y in range(H):
        t = y / (H - 1)
        c = tuple(int(BG1[i] + (BG2[i] - BG1[i]) * t) for i in range(3))
        d.line([(0, y), (W, y)], fill=c)
    d.ellipse([W - 460, -260, W + 200, 380], fill=(56, 189, 248, 34))

    d.text((80, 78), "스카이링크 화상과외", font=font(34), fill=SKY)
    d.text((80, 150), "지방에서도 1:4 소그룹", font=font(64), fill=WHITE)
    d.text((80, 228), "화상 관리로 굴러가게", font=font(64), fill=WHITE)
    d.text((80, 330), "주 2회 플래너 점검 · 오답 3개 핵심 풀이 · 월 1회 현직자 라이브 Q&A",
           font=font(28, False), fill=(156, 176, 214))

    d.rounded_rectangle([80, 405, 620, 480], radius=16, fill=(16, 185, 129))
    d.text((106, 425), "월 99,000원 · 주 2회 40분 + 월 1회 현직자 라이브", font=font(24), fill=(4, 35, 26))

    d.text((80, 520), "스카이링크 화상과외  |  sangjun-park-psj.github.io/skylink/",
           font=font(22, False), fill=(140, 160, 200))
    img.save(path, "PNG")
    print("wrote", path)


if __name__ == "__main__":
    draw_icon(192, path="icon-192.png")
    draw_icon(512, path="icon-512.png")
    draw_icon(512, maskable=True, path="icon-maskable-512.png")
    draw_icon(180, path="apple-touch-icon.png")
    draw_icon(32, path="favicon-32.png")
    img = Image.open("favicon-32.png")
    img.save("favicon.ico", sizes=[(16, 16), (32, 32)])
    draw_og()
