import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit

import pyarrow.parquet as parquet
import requests

url = sys.stdin.readline().strip()
endpoint = "https://" + urlsplit(url).hostname + "/sql"
headers = {"Neon-Connection-String": url}
query = """
INSERT INTO asrs.source_report (acn, source_split, source_row, payload)
SELECT acn, source_split, source_row, payload
FROM jsonb_to_recordset($1::jsonb)
AS r(acn text, source_split text, source_row bigint, payload jsonb)
ON CONFLICT (acn) DO UPDATE SET
    source_split = EXCLUDED.source_split,
    source_row = EXCLUDED.source_row,
    payload = EXCLUDED.payload
"""


def upload(rows):
    for attempt in range(3):
        try:
            response = requests.post(
                endpoint, headers=headers,
                json={"query": query, "params": [json.dumps(rows, allow_nan=False)]},
                timeout=60,
            )
        except requests.RequestException:
            continue
        if response.ok:
            return len(rows)
        if response.status_code < 500 and response.status_code != 429:
            raise RuntimeError(f"Upload failed: HTTP {response.status_code}, SQLSTATE {response.json().get('code')}")
    raise RuntimeError("Upload failed after three attempts")


paths = {split: Path(__file__).with_name(f"{split}.parquet") for split in ("train", "validation", "test")}
acns = set()
for path in paths.values():
    for batch in parquet.ParquetFile(path).iter_batches(columns=["acn_num_ACN"]):
        for acn in batch.column(0).to_pylist():
            if not isinstance(acn, str) or not acn.isascii() or not acn.isdecimal() or acn in acns:
                raise ValueError("Unexpected or duplicate ACN")
            acns.add(acn)
if len(acns) != 47_723:
    raise ValueError(f"Expected 47,723 reports, got {len(acns)}")
print(f"Validated {len(acns):,} unique ACNs.", flush=True)

with ThreadPoolExecutor(max_workers=6) as pool:
    for split, path in paths.items():
        count = 0
        for batch in parquet.ParquetFile(path).iter_batches(batch_size=1800):
            rows = [
                {"acn": row["acn_num_ACN"], "source_split": split, "source_row": index, "payload": row}
                for index, row in enumerate(batch.to_pylist(), start=count)
            ]
            chunks = [rows[i:i + 300] for i in range(0, len(rows), 300)]
            count += sum(pool.map(upload, chunks))
            if count % 9000 == 0:
                print(f"Imported {count:,} {split} reports.", flush=True)
        print(f"Finished {split}: {count:,} reports.", flush=True)
