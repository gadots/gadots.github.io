# SideQuest Labs

_by gadots_

The public hub for gadots' side projects, served by GitHub Pages at https://gadots.github.io.

Each project keeps its own page in its own repo. The hub is the way in to all of them.

## How the page works

`index.html` is a static page with no build step. It reads `projects.json` and draws a featured card plus a grid of the rest. Text shows in Spanish when the browser's first language is Spanish, and in English otherwise (`?lang=es` or `?lang=en` forces one).

`projects.json` is the list the page reads. For now it is written by hand; the list Action (#5) will rebuild it every day from:

- public repos with the `gadots-hub` topic and a `.github/project.json` file, and
- `projects.manual.json` in this repo, for products whose code is private (like nextread).

The Action adds `repo` and `release` from the GitHub API, so those don't go in the project files.

## Adding a project

1. Add the `gadots-hub` topic to the repo.
2. Add `.github/project.json`, following `schema/project.schema.json`. See `examples/screensun.project.json`.
3. For a product with a private repo, add an entry to `projects.manual.json` instead.

Fields:

| Field | Required | Notes |
| --- | --- | --- |
| `name` | yes | Up to 40 characters |
| `category` | yes | Short label, like "Mac app". Plain text or `{ "en": "...", "es": "..." }` |
| `tagline` | yes | One line on what it does. Same text format as `category` |
| `status` | yes | `live` or `coming-soon` |
| `url` | no | The project's own page, `https://` only. Can be outside GitHub |
| `screenshot` | no | 16:9 picture, path or `https://` URL |
| `icon` | no | Square picture, path or `https://` URL |
| `color` | no | Card color when there's no screenshot, like `#2f5d50` |
| `featured` | no | Big card at the top. One project at a time |

Check files with:

```
pip install jsonschema
python3 scripts/validate.py
```

Work is tracked on the Project hub board and in this repo's issues.
