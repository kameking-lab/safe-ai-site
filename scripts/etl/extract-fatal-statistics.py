"""厚労省「令和５年 労働災害発生状況」別添の死亡者数を照合台帳に取り込む。
python scripts/etl/extract-fatal-statistics.py 001100029.pdf 取得日(YYYY-MM-DD)
座標は確認済み版の左図と推移図に限定。別版への自動流用はしない。
"""
import hashlib
import json
import subprocess
import sys
from datetime import date
from pathlib import Path
from xml.etree import ElementTree

from _common import WEB_DATA_DIR, wareki_to_seireki

registry = WEB_DATA_DIR / "deaths-mhlw/verified-sources.json"
pdf = Path(sys.argv[1])
retrieved = date.fromisoformat(sys.argv[2])
digest = hashlib.sha256(pdf.read_bytes()).hexdigest()
if digest != "e6b998ba88648a860c6efe7bc00f8d21762702e5d00b34bb146de8811b42d60b":
    raise ValueError("PDFの版が異なります。図と座標を再確認してください")
pages = ElementTree.fromstring(subprocess.check_output(
    ["pdftotext", "-bbox", str(pdf), "-"]
)).findall(".//{*}page")


def column(page, left, right, top, bottom, by_year=False):
    cells = []
    for word in pages[page - 1].findall("./{*}word"):
        x, y = float(word.attrib["xMin"]), float(word.attrib["yMin"])
        if left < x < right and top < y < bottom and word.text.isdecimal():
            cells.append((x if by_year else y, word.text))
    return [v for _, v in sorted(cells)]


# 図の値ラベルは上下にずれているため、推移図だけは横軸の順に読む。
annual = column(4, 727, 795, 460, 496, True)
years = column(4, 727, 795, 526, 529, True)
if years != list("12345") or len(annual) != len(years):
    raise ValueError("推移図の区分を確認してください")
source = {
    "url": "https://www.mhlw.go.jp/content/11302000/001100029.pdf",
    "sha256": digest,
    "retrievedOn": retrieved.isoformat(),
    "title": "令和５年 労働災害発生状況（別添）",
    "note": "新型コロナウイルス感染症へのり患による労働災害を除いたもの。",
    "rows": [],
}


def add(page, axis, year, heading, label, quote):
    source["rows"].append({
        "page": page, "axis": axis, "year": wareki_to_seireki("令和", int(year)),
        "position": f"{heading}・死亡者数・令和{year}年・{label}",
        "label": label, "quote": quote,
    })


for year, quote in zip(years, annual, strict=True):
    add(4, "annual", year, "労働災害による死亡者数、死傷者数の推移", "全国", quote)
for page, axis, heading, labels in [
    (2, "industry", "業種別労働災害発生状況（確定値）",
     ["その他", "林業", "製造業", "建設業", "陸上貨物運送事業", "第三次産業"]),
    (3, "type", "事故の型別労働災害発生状況（確定値）",
     ["墜落・転落", "交通事故（道路）", "はさまれ・巻き込まれ", "激突され", "崩壊・倒壊", "飛来・落下", "その他"]),
]:
    for year, left in zip(years[-2:], [120, 260], strict=True):
        values = column(page, left, left + 40, 170, 480)
        if sum(map(int, values)) != int(annual[years.index(year)]):
            raise ValueError(f"全国計不一致 p.{page} 令和{year}年")
        for label, quote in zip(labels, values, strict=True):
            add(page, axis, year, heading, label, quote)

data = json.loads(registry.read_text(encoding="utf8"))
data["fatalStatistics"] = source
registry.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
