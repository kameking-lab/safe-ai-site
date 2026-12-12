"""Keep existing printed citations stable when adding online quiz sources."""

import json
import re
from pathlib import Path

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[2]
REGISTRY = ROOT / "src/data/safety-seminars/source-registry.json"
PDF = ROOT / "public/training/safety-seminars/fall-prevention/downloads/fall-prevention-sources.pdf"


def main() -> None:
    sources = json.loads(REGISTRY.read_text(encoding="utf-8"))
    remaining = {source["checksum"]: source for source in sources}
    if len(remaining) != len(sources):
        raise ValueError("Source checksums must be unique")
    text = "\n".join(page.extract_text() for page in PdfReader(PDF, strict=True).pages)
    entries = re.split(r"(?m)^\[(\d+)\]", text)[1:]
    if not entries:
        raise ValueError("No printed references found")
    ordered = []
    for number, entry in zip(entries[::2], entries[1::2], strict=True):
        checksums = re.findall(r"sha256:[a-f0-9]{64}", entry)
        if int(number) != len(ordered) + 1 or len(checksums) != 1:
            raise ValueError(f"Ambiguous printed reference {number}")
        ordered.append(remaining.pop(checksums[0]))
    print(f"Printed sources: {len(ordered)}, supplementary sources: {len(remaining)}")
    ordered.extend(remaining.values())
    if ordered != sources:
        objects = []
        for source in ordered:
            fields = [f'    "{key}": {json.dumps(value, ensure_ascii=False)}'
                      for key, value in source.items()]
            objects.append("  {\n" + ",\n".join(fields) + "\n  }")
        result = "[\n" + ",\n".join(objects) + "\n]\n"
        if json.loads(result) != ordered:
            raise ValueError("Source content changed")
        REGISTRY.write_text(result, encoding="utf-8")


if __name__ == "__main__":
    main()
