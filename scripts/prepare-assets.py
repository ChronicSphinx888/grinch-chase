#!/usr/bin/env python3
"""Prepare seamless equirectangular head texture and avatar medallion from the portrait photo."""

import base64
import math
import os
from PIL import Image

INPUT_PATH = "/home/antigravity/upload/56d5de88-febc-412b-ac30-7679252d515a/boy_realistic_front_portrait-fy6kv9.jpg"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_DIR = os.path.join(ROOT, "assets")
GEN_DIR = os.path.join(ROOT, "src", "generated")

os.makedirs(ASSETS_DIR, exist_ok=True)
os.makedirs(GEN_DIR, exist_ok=True)


def clamp(v, lo=0.0, hi=1.0):
    return lo if v < lo else (hi if v > hi else v)


def smoothstep(edge0, edge1, x):
    t = clamp((x - edge0) / (edge1 - edge0))
    return t * t * (3.0 - 2.0 * t)


def lerp(a, b, t):
    return a + (b - a) * t


def lerp_rgb(c1, c2, t):
    return (
        lerp(c1[0], c2[0], t),
        lerp(c1[1], c2[1], t),
        lerp(c1[2], c2[2], t),
    )


def bilinear_sample(pixels, w, h, x, y):
    x = clamp(x, 0.0, w - 1.001)
    y = clamp(y, 0.0, h - 1.001)
    x0 = int(x)
    y0 = int(y)
    fx = x - x0
    fy = y - y0
    p00 = pixels[x0, y0]
    p10 = pixels[x0 + 1, y0]
    p01 = pixels[x0, y0 + 1]
    p11 = pixels[x0 + 1, y0 + 1]
    r = (p00[0] * (1 - fx) + p10[0] * fx) * (1 - fy) + (p01[0] * (1 - fx) + p11[0] * fx) * fy
    g = (p00[1] * (1 - fx) + p10[1] * fx) * (1 - fy) + (p01[1] * (1 - fx) + p11[1] * fx) * fy
    b = (p00[2] * (1 - fx) + p10[2] * fx) * (1 - fy) + (p01[2] * (1 - fx) + p11[2] * fx) * fy
    return (r, g, b)


def procedural_hair(az, el, sx, sy, sz):
    """Smooth directional sandy-blonde / light-brown brushed hair matching the boy's portrait."""
    dark = (114.0, 86.0, 62.0)     # #72563e
    mid = (150.0, 118.0, 86.0)     # #967656
    light = (186.0, 152.0, 116.0)  # #ba9874
    hi = (208.0, 178.0, 138.0)     # #d0b28a

    # Hair flows gently downward/side-swept across the scalp without cross-hatch artifacts
    flow = az + math.sin(el * 2.5) * 0.14
    fine = (
        0.50 * math.sin(flow * 46.0 + math.sin(el * 4.0) * 1.1)
        + 0.30 * math.sin(flow * 92.0 - el * 6.0)
        + 0.20 * math.sin(flow * 165.0 + 0.7)
    )
    clump = 0.5 + 0.5 * math.sin(flow * 13.0 + math.cos(el * 3.0) * 0.8)
    strand01 = clamp(0.5 + 0.36 * fine + 0.18 * (clump - 0.5))

    crown = smoothstep(-0.30, 0.72, sy)
    base = lerp_rgb(dark, mid, clamp(crown * 0.72 + strand01 * 0.38))
    col = lerp_rgb(base, light, smoothstep(0.36, 0.86, strand01) * (0.40 + 0.60 * crown))
    col = lerp_rgb(col, hi, smoothstep(0.76, 0.98, strand01) * crown * 0.48)
    nape_ao = lerp(0.78, 1.0, smoothstep(-0.46, 0.18, sy))
    return (col[0] * nape_ao, col[1] * nape_ao, col[2] * nape_ao)


def procedural_skin(sx, sy, sz):
    """Warm skin tone matched to portrait forehead/cheeks/chin with gentle natural shading."""
    base = (236.0, 193.0, 176.0)
    under_chin = (208.0, 159.0, 143.0)
    shade = smoothstep(-0.92, -0.28, sy)
    col = lerp_rgb(under_chin, base, shade)
    side_shade = lerp(0.93, 1.0, smoothstep(-0.35, 0.55, sz))
    return (col[0] * side_shade, col[1] * side_shade, col[2] * side_shade)


def main():
    src = Image.open(INPUT_PATH).convert("RGB")
    sw, sh = src.size
    spix = src.load()
    bg_rgb = (230.0, 230.0, 232.0)

    out_w, out_h = 1024, 512
    out = Image.new("RGB", (out_w, out_h))
    opix = out.load()

    # Source face anchor measurements from portrait (768x1024)
    # head x: 138..638 (center 384), y: 64..656, eyes y ~390, smile y ~538, chin y ~635
    cx = 384.0
    cy = 404.0
    scale_x = 232.0
    scale_y = 262.0

    for py in range(out_h):
        v = (py + 0.5) / out_h
        el = (0.5 - v) * math.pi  # +pi/2 top, -pi/2 bottom
        sin_el = math.sin(el)
        cos_el = math.cos(el)

        for px in range(out_w):
            u = (px + 0.5) / out_w
            az = (u - 0.5) * 2.0 * math.pi  # 0 at front (+Z)

            sx = math.sin(az) * cos_el
            sy = sin_el
            sz = math.cos(az) * cos_el

            # Base hair vs skin transition across side/back/neck
            back_factor = smoothstep(0.42, -0.25, sz)
            hairline_y = lerp(0.56, -0.20, back_factor)
            sideburn = math.exp(-((abs(az) - 1.38) / 0.36) ** 2) * 0.24
            hair_mask = smoothstep(hairline_y - 0.14 - sideburn, hairline_y + 0.08 - sideburn, sy)
            hair_mask = max(hair_mask, smoothstep(0.62, 0.78, sy))

            hair_col = procedural_hair(az, el, sx, sy, sz)
            skin_col = procedural_skin(sx, sy, sz)
            base_col = lerp_rgb(skin_col, hair_col, hair_mask)

            final_col = base_col

            if sz > 0.05:
                src_x = cx + sx * scale_x
                src_y = cy - sy * scale_y

                if 0 <= src_x < sw - 1 and 0 <= src_y < sh - 1:
                    face_col = bilinear_sample(spix, sw, sh, src_x, src_y)

                    # Wider face mask keeping ears & grey studio background cleanly excluded
                    taper = lerp(0.79, 1.02, smoothstep(-0.85, 0.10, sy))
                    ex = (src_x - cx) / (228.0 * taper)
                    ey_denom = 296.0 if sy > 0 else 258.0
                    ey = (src_y - (cy - 10.0)) / ey_denom
                    rad = math.sqrt(ex * ex + ey * ey)

                    mask = 1.0 - smoothstep(0.76, 1.02, rad)
                    front_fade = smoothstep(0.14, 0.44, sz)
                    mask *= front_fade

                    # Reject grey studio background pixels so they NEVER bleed onto the 3D head
                    dr = face_col[0] - bg_rgb[0]
                    dg = face_col[1] - bg_rgb[1]
                    db = face_col[2] - bg_rgb[2]
                    bg_dist = math.sqrt(dr * dr + dg * dg + db * db)
                    chroma = max(face_col) - min(face_col)
                    if face_col[0] > 185 and face_col[1] > 185 and face_col[2] > 185:
                        not_bg = max(smoothstep(18.0, 42.0, bg_dist), smoothstep(12.0, 26.0, chroma))
                        mask *= not_bg

                    # Prevent black polo shirt pixels near bottom neck from bleeding onto chin
                    lum = (face_col[0] + face_col[1] + face_col[2]) / 3.0
                    if sy < -0.64:
                        not_polo = smoothstep(45.0, 95.0, lum)
                        mask *= not_polo

                    final_col = lerp_rgb(base_col, face_col, mask)

            opix[px, py] = (
                int(clamp(final_col[0], 0, 255)),
                int(clamp(final_col[1], 0, 255)),
                int(clamp(final_col[2], 0, 255)),
            )

    head_path = os.path.join(ASSETS_DIR, "boy-head-equirect.jpg")
    out.save(head_path, "JPEG", quality=88, optimize=True)

    # Avatar medallion crop (192x192) centered tightly on boy's smiling face
    crop_cx, crop_cy, crop_r = 384, 385, 310
    crop_box = (
        max(0, crop_cx - crop_r),
        max(0, crop_cy - crop_r),
        min(sw, crop_cx + crop_r),
        min(sh, crop_cy + crop_r),
    )
    avatar = src.crop(crop_box).resize((192, 192), Image.LANCZOS)
    avatar_path = os.path.join(ASSETS_DIR, "boy-avatar.jpg")
    avatar.save(avatar_path, "JPEG", quality=88, optimize=True)

    # Export data URIs for zero-CDN single-file bundling
    with open(head_path, "rb") as f:
        head_b64 = base64.b64encode(f.read()).decode("ascii")
    with open(avatar_path, "rb") as f:
        avatar_b64 = base64.b64encode(f.read()).decode("ascii")

    js_path = os.path.join(GEN_DIR, "portraitAssets.js")
    with open(js_path, "w", encoding="utf-8") as f:
        f.write("// Auto-generated by scripts/prepare-assets.py\n")
        f.write(f'export const BOY_HEAD_DATA_URI = "data:image/jpeg;base64,{head_b64}";\n')
        f.write(f'export const BOY_AVATAR_DATA_URI = "data:image/jpeg;base64,{avatar_b64}";\n')

    print(f"Saved {head_path} ({os.path.getsize(head_path)} bytes)")
    print(f"Saved {avatar_path} ({os.path.getsize(avatar_path)} bytes)")
    print(f"Saved {js_path} ({os.path.getsize(js_path)} bytes)")


if __name__ == "__main__":
    main()
