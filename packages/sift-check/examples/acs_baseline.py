"""Compare published subtotals and ordinary least squares on the ACS fixture."""
import csv
from pathlib import Path
import sys
from sklearn.linear_model import LinearRegression
from prepare import ACS_COMPONENTS


def compare(path):
    with path.open(encoding="utf-8") as stream:
        rows = list(csv.DictReader(stream))
    train = [r for r in rows if r["split"] == "train"]
    test = [r for r in rows if r["split"] == "test"]

    def vector(row):
        return [int(row[key]) for key in ACS_COMPONENTS]

    models = {}
    for group in ("all", "family", "nonfamily"):
        samples = [r for r in train if r["group"] == group]
        models[group] = LinearRegression(fit_intercept=False).fit(
            list(map(vector, samples)), [int(r["target"]) for r in samples])
    baseline = definition = fitted = 0
    for row in test:
        x, group, y = vector(row), row["group"], int(row["target"])
        baseline += sum(x) == y
        definition += sum({"all": x, "family": x[:3], "nonfamily": x[3:]}[group]) == y
        fitted += int(round(models[group].predict([x])[0]) == y)
    print(f"ACS n={len(test)} sum={baseline} published={definition} grouped_ols={fitted}")


if __name__ == "__main__":
    compare(Path(sys.argv[1]))
