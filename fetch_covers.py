#!/usr/bin/env python3
"""Download album covers into album-covers/ using the iTunes Search API (no key needed).
Run from the site root:  python3 fetch_covers.py
Filenames match the layout: <artist-slug>-<album-slug>.jpg
"""
import csv, json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

def slug(s):  # mirrors Jekyll's slugify
    return re.sub(r"[\W_]+", "-", s.lower()).strip("-")

def norm(s): return re.sub(r"[\W_]+", " ", s.lower()).strip()

def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    return urllib.request.urlopen(req, timeout=20).read()

out = Path("album-covers"); out.mkdir(exist_ok=True)
rows = list(csv.DictReader(open("_data/albums.csv", encoding="utf-8")))
missing = []
for r in rows:
    album, artist = r["album"].strip(), r["artist"].strip()
    dest = out / f"{slug(artist)}-{slug(album)}.jpg"
    if dest.exists():
        continue
    q = urllib.parse.urlencode({"term": f"{artist} {album}", "entity": "album", "limit": 8})
    try:
        results = json.loads(fetch(f"https://itunes.apple.com/search?{q}"))["results"]
        best = next((x for x in results if norm(album) in norm(x["collectionName"])
                     and norm(artist.split(",")[0]) in norm(x["artistName"])), None) \
               or next((x for x in results if norm(album) in norm(x["collectionName"])), None)
        if not best:
            raise LookupError("no match")
        img = best["artworkUrl100"].replace("100x100bb", "600x600bb")
        dest.write_bytes(fetch(img))
        print("ok  ", dest.name)
    except Exception as e:
        print("MISS", artist, "-", album, f"({e})")
        missing.append(f"{artist} - {album}")
    time.sleep(3)  # iTunes API rate limit is ~20 requests/min

if missing:
    print(f"\n{len(missing)} not found; drop images in album-covers/ manually using the filename pattern.")
