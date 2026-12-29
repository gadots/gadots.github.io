# SideQuest Labs

_by gadots_

The public hub for gadots' side projects, served by GitHub Pages at https://gadots.github.io.

Each project keeps its own page in its own repo. The hub is the way in to all of them.

## How the page works

`index.html` is a static page with no build step. It reads `projects.json` and draws two things from it:

- **The dock** at the top: one icon per project. A small preview card (screenshot, one line, buttons) floats over the active icon and moves along the dock every few seconds; hovering or focusing an icon pins it.
- **The cards** below: one card per project, all the same size, with its screenshot, highlights, a "Visit site" button when the project has a page and a "View on GitHub" button when its code is public.

The page is in English; project files may still carry a Spanish `es` text, which the page doesn't show. Fonts (Space Grotesk and Inter, SIL Open Font License) are served from `assets/fonts/`, so the page loads nothing from other sites.

`projects.json` is the list the page reads. Nobody writes it by hand: the **Build the hub** Action (`.github/workflows/hub.yml`, `scripts/build.py`) builds it and deploys the site to GitHub Pages every day, on every push to `main`, when run by hand from the Actions tab, and on a `project-updated` repository dispatch. It reads:

- public `gadots` repos with the `gadots-hub` topic and a `.github/project.json` file, and
- `projects.manual.json` in this repo, for products whose code is private (like nextread). If a repo with the topic has the same name as a manual entry, the repo wins.

For repo projects the Action adds `repo`, `release` (latest release, without the leading `v`) and `stars` from the GitHub API, and copies the `icon` and `screenshot` pictures from the project repo into `assets/projects/<name>/`. Projects are listed featured first, then live, then coming soon, then by name.

If any file is wrong (bad JSON, a schema error, a missing picture, two featured projects), the run fails with a message saying which file and field, nothing is deployed, and the last good site stays live. Removing the topic from a repo removes the project at the next run.

## Adding a project

1. Add `.github/project.json` to the repo, following `schema/project.schema.json`. See `examples/screensun.project.json`. Picture paths are paths in that repo.
2. Add the `gadots-hub` topic to the repo (repo page > About > gear icon > Topics).
3. Run **Build the hub** from the Actions tab, or wait for the daily run.

For a product with a private repo, add an entry to `projects.manual.json` instead. Its picture paths point at `assets/` in this repo.

Fields:

| Field | Required | Notes |
| --- | --- | --- |
| `name` | yes | Up to 40 characters |
| `category` | yes | Short label, like "Mac app". Plain text or `{ "en": "...", "es": "..." }` |
| `tagline` | yes | One line on what it does. Same text format as `category` |
| `status` | yes | `live` or `coming-soon` |
| `url` | no | The project's own page, `https://` only. Can be outside GitHub |
| `screenshot` | no | 16:10 picture, about 1200×750, path or `https://` URL |
| `icon` | no | Square picture, path or `https://` URL |
| `color` | no | Color for the icon and card when there's no icon or screenshot, like `#2f5d50` |
| `highlights` | no | Up to three short facts shown as chips, like `"macOS 13+"` |
| `featured` | no | Shown first in the dock and the list. One project at a time |

Check files with:

```
pip install jsonschema
python3 scripts/validate.py path/to/project.json
```

Build the site locally (needs the `gh` CLI, signed in) with `python3 scripts/build.py --out _site`, then serve `_site/`. `--include owner/repo@branch` adds a repo that doesn't have the topic yet, read from a branch, to try a `project.json` before it is merged.

Work is tracked on the Project hub board and in this repo's issues.
