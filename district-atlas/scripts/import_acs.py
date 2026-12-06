"""Rebuild the Montana estimates from the 2024 ACS five-year summary files."""
import argparse
import csv
import json
from pathlib import Path

TABLES = {"vehicle": ("B08201", 2), "transit": ("B08301", 10), "heat": ("B25040", 4)}
GEOS = {"0400000US30"} | {f"620L900US30{number:03d}" for number in range(1, 101)}


def read_table(path, table, numerator):
    records = {}
    with path.open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream, delimiter="|"):
            geo = row["GEO_ID"]
            if geo not in GEOS:
                continue
            values = [
                int(row[f"{table}_{kind}{line:03d}"])
                for line in (numerator, 1)
                for kind in ("E", "M")
            ]
            count, _, total, _ = values
            if geo in records or min(values) < 0 or total == 0 or count > total:
                raise ValueError(f"Invalid or duplicate observation for {geo} in {table}")
            records[geo] = values
    if records.keys() != GEOS:
        raise ValueError(f"Missing {table} rows: {sorted(GEOS - records.keys())}")
    return records


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="Directory of downloaded .dat files")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    estimates = {geo: {} for geo in sorted(GEOS)}
    for metric, (table, numerator) in TABLES.items():
        path = args.directory / f"acsdt5y2024-{table.lower()}.dat"
        for geo, values in read_table(path, table, numerator).items():
            estimates[geo][metric] = values
    args.output.write_text(json.dumps(estimates, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
