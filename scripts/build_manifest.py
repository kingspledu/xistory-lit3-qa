import json
import glob
import os
from datetime import datetime, timezone, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES_DIR = os.path.join(ROOT, "data", "pages")
MANIFEST_PATH = os.path.join(ROOT, "data", "manifest.json")

def main():
    files = sorted(glob.glob(os.path.join(PAGES_DIR, "p*.json")))
    pages_meta = []
    total_paragraphs = 0
    total_qa = 0

    for fp in files:
        try:
            with open(fp, "r", encoding="utf-8") as f:
                data = json.load(f)
        except Exception as e:
            print(f"Skipping temporarily invalid JSON {os.path.basename(fp)}: {e}")
            continue
        p_count = len(data.get("paragraphs", []))
        q_count = sum(len(p.get("qa", [])) for p in data.get("paragraphs", []))
        total_paragraphs += p_count
        total_qa += q_count
        pages_meta.append({
            "page": data["page"],
            "file": f"data/pages/{os.path.basename(fp)}",
            "part": data.get("part", ""),
            "step": data.get("step", ""),
            "day": data.get("day", ""),
            "type": data.get("type", ""),
            "title": data.get("title", ""),
            "summary": data.get("summary", ""),
            "paragraphCount": p_count,
            "qaCount": q_count,
        })

    pages_meta.sort(key=lambda x: x["page"])
    kst = timezone(timedelta(hours=9))
    manifest = {
        "bookTitle": "자이스토리 중학 국어 문학 독해 + 문학 용어 3",
        "subtitle": "페이지별·문단별 내용 이해 문답집 (지문 근거 포함)",
        "updatedAt": datetime.now(kst).strftime("%Y-%m-%d %H:%M:%S KST"),
        "pageCount": len(pages_meta),
        "totalParagraphs": total_paragraphs,
        "totalQA": total_qa,
        "pages": pages_meta,
    }

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print(f"Built manifest: {len(pages_meta)} pages, {total_paragraphs} paragraphs, {total_qa} Q&A")

if __name__ == "__main__":
    main()
