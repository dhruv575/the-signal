"""
Cut people out of their photos for the zine collages: background removed, cropped to the person, WebP with alpha.

    python -m venv .venv-cutouts && .venv-cutouts/Scripts/pip install "rembg[cpu]==2.0.89" scipy pillow
    .venv-cutouts/Scripts/python -I scripts/cutouts.py <photos dir> <out dir>

<photos dir> holds the R2 photos as <prefix>_<slug>.jpg (people_x.jpg, team_y.jpg). Uses isnet-general-use
(best hair edges), then keeps only the large connected shapes so background objects don't survive. Check the
output by eye: a few photos need u2net_human_seg instead (it ignores scenery), e.g. team/alison-yau.
Upload each to R2 as cutouts/<prefix>/<slug>.webp and set `cutout` in content/*.json.
"""
import sys, glob, os
import numpy as np
from PIL import Image
from scipy import ndimage
from rembg import remove, new_session
src, out = sys.argv[1], sys.argv[2]
s = new_session("isnet-general-use")
for f in sorted(glob.glob(os.path.join(src, "*.jpg"))):
    name = os.path.basename(f)[:-4]
    dst = os.path.join(out, name + ".webp")
    if os.path.exists(dst): continue
    im = Image.open(f).convert("RGB"); im.thumbnail((1000, 1000))
    o = remove(im, session=s, post_process_mask=True)
    a = np.array(o.getchannel("A"))
    lab, n = ndimage.label(a > 40)
    if n > 1:
        sizes = ndimage.sum(np.ones_like(a), lab, range(1, n + 1))
        keep = np.isin(lab, [i + 1 for i, sz in enumerate(sizes) if sz >= 0.15 * sizes.max()])
        a = np.where(keep, a, 0).astype(np.uint8)
    cover = (a > 40).mean()
    o.putalpha(Image.fromarray(a))
    bbox = o.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()
    if bbox: o = o.crop(bbox)
    o.save(dst, "WEBP", quality=82, method=6)
    print(f"{name}\t{cover:.2f}\t{o.size}")
