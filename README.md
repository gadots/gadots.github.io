# SideQuest Labs

_by gadots_

The public hub for gadots' side projects, served by GitHub Pages at https://gadots.github.io.

Each project keeps its own page in its own repo. The hub is the way in to all of them.

## How the page works

`index.html` is a static page with no build step. It reads `projects.json` and draws two things from it:

- **The dock** at the top: one icon per project. A small preview card (screenshot, one line, buttons) floats over the active icon and moves along the dock every few seconds; hovering or focusing an icon pins it.
- **The cards** below: one card per project, all the same size, with its screenshot, highlights, a "Visit site" button when the project has a page and a "View on GitHub" button when its code is public.

The page is in English; project files may still carry a Spanish `es` text, which the page doesn't show. Fonts (Space Grotesk and Inter, SIL Open Font License) are served from `assets/fonts/`, so the page loads nothing from other sites.

`projects.json` is the list the page reads. For now it is written by hand; the list Action (#5) will rebuild it every day from:

- public repos with the `gadots-hub` topic and a `.github/project.json` file, and
- `projects.manual.json` in this repo, for products whose code is private (like nextread).

The Action adds `repo` and `release` from the GitHub API, so those don't go in the project files.

## Adding a project

1. Add the `gadots-hub` topic to the repo.
2. Add `.github/project.json`, following `schema/project.schema.json`. See `examples/screensun.project.json`.
3. For a product with a private repo, add an entry to `projects.manual.json` instead.

Until the list Action (#5) runs, the page only reads `projects.json`, so a new project also gets its entry added there by hand (Quill was added this way).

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
python3 scripts/validate.py
```

Work is tracked on the Project hub board and in this repo's issues.
