"""Produce a portable Python zipapp containing only the checker and Apache notices."""
from pathlib import Path
import sys
from zipfile import ZipFile, ZipInfo

root = Path(__file__).resolve().parent
if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python3 build.py new-output.pyz")
    license_path = next(p / "LICENSE" for p in (root, *root.parents) if (p / "LICENSE").is_file())
    with ZipFile(sys.argv[1], "x") as archive:
        for path in (root / "__main__.py", root / "preflight.py", license_path):
            archive.writestr(ZipInfo(path.name), path.read_bytes())
        archive.writestr(ZipInfo("NOTICE"), "SiftKit Check\nCopyright 2026 hellokaton\n")
