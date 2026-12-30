"""Build the hub site with a fresh projects.json.

Finds public repos owned by gadots with the `gadots-hub` topic, reads each
one's .github/project.json, checks it against schema/project.schema.json,
copies its pictures into the site, adds repo, release and stars from the
GitHub API, merges in projects.manual.json and writes the whole site to an
output folder, ready for GitHub Pages.

Any problem (bad JSON, a schema error, a missing picture, two featured
projects) stops the build with a clear message, so the last good site stays
live.

Usage:
  python3 scripts/build.py [--out _site] [--include owner/repo[@ref] ...]

--include adds a repo even without the topic, optionally read from a branch
(for testing a project.json before it is merged). Needs the gh CLI, signed in
(in Actions: GH_TOKEN set to the workflow token), and jsonschema.
"""
import argparse
import base64
import datetime as dt
import html
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

from jsonschema import Draft202012Validator

OWNER = "gadots"
TOPIC = "gadots-hub"
ROOT = Path(__file__).resolve().parent.parent
PICTURE_FIELDS = ("icon", "screenshot")
PICTURE_TYPES = {".webp", ".png", ".jpg", ".jpeg", ".avif"}
MAX_PICTURE_BYTES = 2_000_000
STATUS_ORDER = {"live": 0, "coming-soon": 1}
# Files in this repo that the site doesn't need.
NOT_SERVED = (".github/", "scripts/")


class BuildError(Exception):
    pass


def gh(path, raw=False):
    """GET a GitHub API path with the gh CLI. Returns parsed JSON, raw bytes, or None on 404."""
    cmd = ["gh", "api", path]
    if raw:
        cmd[2:2] = ["-H", "Accept: application/vnd.github.raw"]
    res = subprocess.run(cmd, capture_output=True)
    if res.returncode != 0:
        err = (res.stdout + res.stderr).decode(errors="replace")
        if "HTTP 404" in err or '"status":"404"' in err:
            return None
        raise BuildError(f"GitHub API {path} failed: {err.strip()[:300]}")
    return res.stdout if raw else json.loads(res.stdout or b"null")


def find_repos():
    repos, page = [], 1
    while True:
        batch = gh(f"users/{OWNER}/repos?type=owner&per_page=100&page={page}") or []
        repos += batch
        if len(batch) < 100:
            break
        page += 1
    return [r for r in repos if not r["private"] and not r["archived"] and TOPIC in (r.get("topics") or [])]


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "project"


def check_entry(validator, entry, where):
    errors = []
    for err in validator.iter_errors(entry):
        field = "/".join(str(p) for p in err.absolute_path) or "(entry)"
        errors.append(f"{where}: {field}: {err.message}")
    return errors


def copy_pictures(entry, full_name, ref, out, where):
    """Picture paths in a project repo are copied to assets/projects/<slug>/ in the site."""
    for field in PICTURE_FIELDS:
        value = entry.get(field)
        if not value or value.startswith("https://"):
            continue
        p = Path(value)
        if value.startswith("/") or ".." in p.parts or "\\" in value:
            raise BuildError(f"{where}: {field}: use a path inside the repo, got {value!r}")
        if p.suffix.lower() not in PICTURE_TYPES:
            raise BuildError(f"{where}: {field}: {value!r} must be one of {', '.join(sorted(PICTURE_TYPES))}")
        data = gh(f"repos/{full_name}/contents/{value}?ref={ref}", raw=True)
        if data is None:
            raise BuildError(f"{where}: {field}: {value!r} is not in the repo")
        if len(data) > MAX_PICTURE_BYTES:
            raise BuildError(f"{where}: {field}: {value!r} is over {MAX_PICTURE_BYTES // 1_000_000} MB")
        rel = f"assets/projects/{slug(entry['name'])}/{field}{p.suffix.lower()}"
        dest = out / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
        entry[field] = rel


def repo_entry(validator, repo, ref, out):
    full_name = repo["full_name"]
    ref = ref or repo["default_branch"]
    where = f"{full_name}/.github/project.json"
    meta = gh(f"repos/{full_name}/contents/.github/project.json?ref={ref}")
    if meta is None:
        raise BuildError(f"{where}: file not found on {ref} (every repo with the {TOPIC} topic needs one)")
    try:
        entry = json.loads(base64.b64decode(meta["content"]))
    except (ValueError, KeyError) as e:
        raise BuildError(f"{where}: not valid JSON ({e})")
    errors = check_entry(validator, entry, where)
    if errors:
        raise BuildError("\n".join(errors))
    entry.pop("$schema", None)
    copy_pictures(entry, full_name, ref, out, where)
    entry["repo"] = repo["html_url"]
    release = gh(f"repos/{full_name}/releases/latest")
    if release and release.get("tag_name"):
        entry["release"] = re.sub(r"^[vV]", "", release["tag_name"])
    entry["stars"] = repo.get("stargazers_count", 0)
    return entry


def copy_site(out):
    files = subprocess.run(["git", "ls-files"], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split("\n")
    for f in filter(None, files):
        if f.startswith(NOT_SERVED):
            continue
        dest = out / f
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / f, dest)


def text_en(v):
    return v.get("en", "") if isinstance(v, dict) else (v or "")


def write_noscript(out, entries):
    """Writes the project list into index.html's <noscript> block, so the page lists every project without JavaScript."""
    page = out / "index.html"
    s = page.read_text()
    start, end = "<!-- noscript-list", "<!-- /noscript-list -->"
    a, b = s.find(start), s.find(end)
    if a < 0 or b < a:
        raise BuildError("index.html: the <!-- noscript-list --> markers are missing")
    a = s.index("-->", a) + 3
    rows = []
    for e in entries:
        href = next((u for u in (e.get("url"), e.get("repo")) if isinstance(u, str) and u.startswith("https://")), "#quests")
        rows.append(f'\n          <p><a href="{html.escape(href)}">{html.escape(e["name"])}</a>: {html.escape(text_en(e.get("tagline")))}</p>')
    page.write_text(s[:a] + "".join(rows) + "\n          " + s[b:])


def build(out, includes, discover=True):
    validator = Draft202012Validator(json.loads((ROOT / "schema/project.schema.json").read_text()))
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    copy_site(out)

    repos = {r["full_name"].lower(): (r, None) for r in find_repos()} if discover else {}
    for inc in includes:
        name, _, ref = inc.partition("@")
        repo = gh(f"repos/{name}")
        if repo is None:
            raise BuildError(f"--include {inc}: repo not found")
        repos[repo["full_name"].lower()] = (repo, ref or None)

    errors, entries = [], []
    for _, (repo, ref) in sorted(repos.items()):
        try:
            entries.append(repo_entry(validator, repo, ref, out))
        except BuildError as e:
            errors.append(str(e))

    manual = json.loads((ROOT / "projects.manual.json").read_text())
    taken = {e["name"].casefold() for e in entries}
    for i, entry in enumerate(manual):
        errors += check_entry(validator, entry, f"projects.manual.json [{i}]")
        if entry.get("name", "").casefold() not in taken:
            entry.pop("$schema", None)
            entries.append(entry)

    names = [e["name"].casefold() for e in entries]
    for n in sorted({n for n in names if names.count(n) > 1}):
        errors.append(f"two projects are named {n!r}")
    featured = [e["name"] for e in entries if e.get("featured")]
    if len(featured) > 1:
        errors.append(f"only one project can be featured, found: {', '.join(featured)}")
    if errors:
        raise BuildError("\n".join(errors))

    entries.sort(key=lambda e: (not e.get("featured"), STATUS_ORDER.get(e["status"], 9), e["name"].casefold()))
    (out / "projects.json").write_text(json.dumps({
        "generated": dt.date.today().isoformat(),
        "note": "Built by scripts/build.py from repos with the gadots-hub topic plus projects.manual.json. Don't edit by hand.",
        "projects": entries,
    }, indent=2, ensure_ascii=False) + "\n")
    write_noscript(out, entries)
    return entries


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="_site")
    ap.add_argument("--include", action="append", default=[])
    ap.add_argument("--no-discovery", action="store_true", help="only use --include repos (for local tests)")
    args = ap.parse_args()
    try:
        entries = build(Path(args.out).resolve(), args.include, discover=not args.no_discovery)
    except BuildError as e:
        print("Build failed, the live site was not changed:\n" + str(e), file=sys.stderr)
        sys.exit(1)
    print(f"OK, {len(entries)} project(s): " + ", ".join(e["name"] for e in entries))


if __name__ == "__main__":
    main()
