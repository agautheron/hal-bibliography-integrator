"""
Extract the conference proceedings of a scimago CSV and rank them by SJR.

Scimago gives no quartile to proceedings. The rank written here (1 = highest SJR,
ties share the same rank) lets the plugin compute one among proceedings only,
all fields together. It is NOT a scimago quartile.

Usage: python scimago-proceedings.py "scimagojr 2024.csv"
"""
import csv
import json
import re
import sys
from pathlib import Path

if __name__ == "__main__":
    csv_path = Path(sys.argv[1])
    year = int(re.search(r"(\d{4})\.csv$", csv_path.name).group(1))

    with open(csv_path, encoding="utf-8-sig", newline="") as f:
        rows = [r for r in csv.DictReader(f, delimiter=";")
                if r["Type"] == "conference and proceedings" and r["SJR"].strip()]

    sjr = [float(r["SJR"].replace(",", ".")) for r in rows]
    proceedings = [{
        "Title": r["Title"],
        "Issn": r["Issn"],
        "SJR": r["SJR"],
        "Sourceid": r["Sourceid"],
        "Position": 1 + sum(other > value for other in sjr),
    } for r, value in zip(rows, sjr)]
    proceedings.sort(key=lambda p: (p["Position"], p["Title"]))

    output = csv_path.with_name("scimago-proceedings.json")
    with open(output, "w", encoding="utf-8") as f:
        json.dump({"year": year, "proceedings": proceedings}, f, indent=1, ensure_ascii=False)
    print(f"{len(proceedings)} proceedings written to {output}")
