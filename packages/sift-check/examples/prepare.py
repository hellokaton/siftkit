#!/usr/bin/env python3
"""Convert a local TLC or Census Reporter source to an integer CSV."""

import argparse
import csv
import json
import shutil
from decimal import Decimal
from pathlib import Path
from tempfile import TemporaryFile


TLC_GROUPS = (
    "VendorID", "payment_type", "RatecodeID", "trip_type", "passenger_count",
    "PULocationID", "DOLocationID", "store_and_fwd_flag",
)
TLC_FEES = (
    "fare_amount", "extra", "mta_tax", "tip_amount", "tolls_amount", "ehail_fee",
    "improvement_surcharge", "congestion_surcharge", "cbd_congestion_fee",
)
ACS_COMPONENTS = ("B11001003", "B11001005", "B11001006", "B11001008", "B11001009")
ACS_TARGETS = {"all": "B11001001", "family": "B11001002", "nonfamily": "B11001007"}
ACS_DIVISIONS = {
    ("Northeast", "New England"): "09 23 25 33 44 50",
    ("Northeast", "Middle Atlantic"): "34 36 42",
    ("Midwest", "East North Central"): "17 18 26 39 55",
    ("Midwest", "West North Central"): "19 20 27 29 31 38 46",
    ("South", "South Atlantic"): "10 11 12 13 24 37 45 51 54",
    ("South", "East South Central"): "01 21 28 47",
    ("South", "West South Central"): "05 22 40 48",
    ("West", "Mountain"): "04 08 16 30 32 35 49 56",
    ("West", "Pacific"): "02 06 15 41 53",
}


def exact_units(value, scale):
    if value is None:
        return None
    decimal = Decimal(str(value))
    if not decimal.is_finite():
        raise ValueError(f"Expected a finite number, got {value}")
    numerator, denominator = decimal.as_integer_ratio()
    integer, remainder = divmod(numerator * scale, denominator)
    if remainder:
        raise ValueError(f"{value} is not a multiple of one unit at scale {scale}")
    return integer


def tlc_rows(path):
    try:
        from pyarrow.parquet import ParquetFile
    except ModuleNotFoundError as exc:
        raise ValueError("The tlc converter requires pyarrow") from exc

    yield ("id", *TLC_GROUPS, *TLC_FEES, "target")
    monetary = (*TLC_FEES, "total_amount")
    row_id = 0
    with ParquetFile(path) as source:
        for batch in source.iter_batches(columns=[*TLC_GROUPS, *monetary]):
            for row in batch.to_pylist():
                row_id += 1
                yield (row_id, *(row[k] for k in TLC_GROUPS),
                       *(exact_units(row[k], 100) for k in monetary))


def acs_rows(path):
    with path.open(encoding="utf-8") as stream:
        source = json.load(stream, parse_float=Decimal)
    if source["release"]["id"] != "acs2024_1yr":
        raise ValueError("Expected the ACS 2024 1-year release")

    lookup = {}
    for (region, division), codes in ACS_DIVISIONS.items():
        for index, fips in enumerate(sorted(codes.split())):
            split = "test" if index % 3 == 1 else "train"
            lookup[f"04000US{fips}"] = region, division, split
    if source["data"].keys() != lookup.keys():
        raise ValueError("Expected the 50 states and the District of Columbia")

    yield ("id", "group", "region", "division", *ACS_COMPONENTS, "target", "split")
    for geoid, entry in sorted(source["data"].items()):
        region, division, split = lookup[geoid]
        estimates = entry["B11001"]["estimate"]
        components = tuple(exact_units(estimates[c], 1) for c in ACS_COMPONENTS)
        for group, column in ACS_TARGETS.items():
            target = exact_units(estimates[column], 1)
            yield (f"{geoid}:{group}", group, region, division, *components, target, split)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dataset", choices=("tlc", "acs"))
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    rows = tlc_rows(args.source) if args.dataset == "tlc" else acs_rows(args.source)
    line_ending = "\r\n" if args.dataset == "tlc" else "\n"
    try:
        with TemporaryFile(mode="w+", encoding="utf-8", newline="") as prepared:
            csv.writer(prepared, lineterminator=line_ending).writerows(rows)
            prepared.seek(0)
            with args.output.open("x", encoding="utf-8", newline="") as output:
                shutil.copyfileobj(prepared, output)
    except (OSError, ValueError, KeyError, ArithmeticError, TypeError):
        parser.error("Check source schema, integer units, output availability and PyArrow for Parquet.")


if __name__ == "__main__":
    main()
