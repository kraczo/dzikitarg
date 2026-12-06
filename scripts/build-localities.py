"""Generate mobile-sized lookup files from official GUS SIMC and TERC (wersja podstawowa) CSVs.
Usage: python3 scripts/build-localities.py SIMC.csv TERC.csv
Source: https://eteryt.stat.gov.pl/ (Baza TERYT > Pobieranie > Pliki pełne).
"""
import csv
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path


def records(filename):
    with open(filename, encoding="utf-8-sig", newline="") as stream:
        yield from csv.DictReader(stream, delimiter=";")


def area(row, kind):
    return tuple(row[key] for key in ("WOJ", "POW", "GMI")) + (row[kind],)


areas = {area(row, "RODZ"): row["NAZWA"] for row in records(sys.argv[2])}
shards = defaultdict(list)
for row in records(sys.argv[1]):
    if row["SYM"] != row["SYMPOD"] or row["RM"] in ("95", "98"):
        continue  # Address the parent town, not a city district or a part of a village.
    name = row["NAZWA"]
    initial = unicodedata.normalize("NFD", name.lower().replace("ł", "l"))[0]
    woj, powiat, gmina, kind = area(row, "RODZ_GMI")
    shards[initial].append((name, row["SYM"], areas[woj, "", "", ""].lower(),
                            areas[woj, powiat, "", ""], areas[woj, powiat, gmina, kind],
                            "1" if row["RM"] == "96" else "0"))

dest = Path(__file__).resolve().parents[1] / "src/data/miejscowosci"
dest.mkdir(exist_ok=True, parents=True)
for initial, rows in shards.items():
    with (dest / (initial + ".tsv")).open("w", encoding="utf-8", newline="") as stream:
        for row in sorted(rows):
            if any("\t" in field or "\n" in field for field in row):
                raise ValueError(f"Unexpected separator in locality {row[1]}")
            stream.write("\t".join(row) + "\n")
