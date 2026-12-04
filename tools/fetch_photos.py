#!/usr/bin/env python3
"""Finds candidate real photos on Wikimedia Commons (free licences) for tools/photo_queries.json.
Writes cand/<key>_<n>.jpg, cand/meta.json and contact sheets cand/sheet_<n>.jpg for review."""
import json, os, sys, time, urllib.parse, urllib.request
from io import BytesIO
from PIL import Image, ImageDraw

UA = {'User-Agent': 'MHMKidsApp/1.0 (personal educational app; github.com/Mahmoud99410/mhm-kids)'}
API = 'https://commons.wikimedia.org/w/api.php'
OUT = 'cand'; os.makedirs(OUT, exist_ok=True)
Q = json.load(open('tools/photo_queries.json', encoding='utf-8'))
PER = 6

def get(url, tries=4):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                return r.read()
        except Exception as e:
            time.sleep(2 + 3 * i)
    return None

def search(q, quality):
    s = q + ' filetype:bitmap' + (' incategory:Quality_images' if quality else '')
    p = {'action': 'query', 'format': 'json', 'generator': 'search', 'gsrsearch': s, 'gsrnamespace': 6, 'gsrlimit': 12,
         'prop': 'imageinfo', 'iiprop': 'url|extmetadata|size', 'iiurlwidth': 640}
    d = get(API + '?' + urllib.parse.urlencode(p))
    if not d: return []
    pages = json.loads(d).get('query', {}).get('pages', {})
    res = sorted(pages.values(), key=lambda x: x.get('index', 99))
    out = []
    for pg in res:
        ii = (pg.get('imageinfo') or [{}])[0]
        md = ii.get('extmetadata', {})
        lic = md.get('LicenseShortName', {}).get('value', '')
        if not any(t in lic for t in ('CC', 'Public domain', 'PD')): continue
        if ii.get('width', 0) < 600: continue
        out.append({'title': pg['title'], 'thumb': ii.get('thumburl'), 'page': ii.get('descriptionurl'), 'license': lic,
                    'artist': md.get('Artist', {}).get('value', ''), 'quality': quality})
    return out

meta = {}
for key, q in Q.items():
    c = search(q, True)
    if len(c) < PER: c += [x for x in search(q, False) if x['title'] not in {y['title'] for y in c}]
    c = c[:PER]
    meta[key] = []
    for i, x in enumerate(c):
        b = get(x['thumb'])
        if not b: continue
        try:
            im = Image.open(BytesIO(b)).convert('RGB')
        except Exception:
            continue
        im.save(f'{OUT}/{key}_{i}.jpg', quality=88)
        x['n'] = i; meta[key].append(x)
        time.sleep(0.4)
    print(key, len(meta[key]), flush=True)
json.dump(meta, open(f'{OUT}/meta.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# contact sheets: one row per item, 6 candidates, 150px each
keys = list(meta.keys()); S = 150; per = 10
for si in range(0, len(keys), per):
    ks = keys[si:si + per]
    sheet = Image.new('RGB', (130 + PER * (S + 6), len(ks) * (S + 6)), 'white'); d = ImageDraw.Draw(sheet)
    for r, k in enumerate(ks):
        d.text((4, r * (S + 6) + 60), k[:18], fill='black')
        for x in meta[k]:
            im = Image.open(f'{OUT}/{k}_{x["n"]}.jpg'); im.thumbnail((S, S))
            sheet.paste(im, (130 + x['n'] * (S + 6), r * (S + 6)))
            d.text((130 + x['n'] * (S + 6) + 3, r * (S + 6) + 3), str(x['n']), fill='red')
    sheet.save(f'{OUT}/sheet_{si // per}.jpg', quality=80)
