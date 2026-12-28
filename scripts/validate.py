"""Check project entries against schema/project.schema.json.

Usage: python3 scripts/validate.py [file ...]
With no files, checks examples/*.project.json and projects.manual.json.
Needs: pip install jsonschema
"""
import glob, json, sys
from pathlib import Path

from jsonschema import Draft202012Validator

root = Path(__file__).resolve().parent.parent
schema = json.loads((root / "schema/project.schema.json").read_text())
validator = Draft202012Validator(schema)

files = sys.argv[1:] or sorted(glob.glob(str(root / "examples/*.project.json"))) + [str(root / "projects.manual.json")]
failed = False
for f in files:
    data = json.loads(Path(f).read_text())
    entries = data if isinstance(data, list) else [data]
    for i, entry in enumerate(entries):
        for err in validator.iter_errors(entry):
            failed = True
            where = "/".join(str(p) for p in err.absolute_path) or "(entry)"
            print(f"{f} [{i}] {where}: {err.message}")
    featured = [e for e in entries if e.get("featured")]
    if len(featured) > 1:
        failed = True
        print(f"{f}: more than one featured project")
print("FAIL" if failed else f"OK, {len(files)} file(s)")
sys.exit(1 if failed else 0)
