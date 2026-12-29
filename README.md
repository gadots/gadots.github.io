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

## Shared strip and footer for project pages

Every project page carries the same two SideQuest Labs pieces, so a visitor can always find the way back here:

- **The strip**: a thin dark bar at the very top, "A SideQuest Labs project · by gadots" on the left and "All projects →" on the right, both linking to the hub.
- **The footer**: a dark band at the very bottom with the SideQuest Labs name, one line about the lab, links to all projects and GitHub, and "More side quests": chips for up to four other projects from `projects.json`, each linking to its page (or its repo, when it has no page yet).

Both are drawn by `shared/sidequest.js`, served from the hub at `https://gadots.github.io/shared/sidequest.js`. A change to that file reaches every page at the next hub deploy, with no change in the project repos. Each piece draws inside its own shadow root, so the page's CSS doesn't reach it and its CSS doesn't reach the page. The text follows the page's `<html lang>`: Spanish when it starts with `es`, English otherwise, and it switches when the page changes `lang` (as Screensun's ES/EN buttons do). If `projects.json` doesn't load, the footer leaves the chips out.

To add them to a page, paste this in the `<head>`:

```html
<script src="https://gadots.github.io/shared/sidequest.js" defer></script>
<style>
  /* Keeps their space and shows the plain links until the script runs (or when JavaScript is off). */
  sidequest-strip, sidequest-footer { display: block; background: #101113; }
  sidequest-strip { min-height: 49px; }
  sidequest-strip > a, sidequest-footer > a { display: block; padding: 12px 20px; color: #f1efe9; font-size: 16px; line-height: 25px; }
</style>
```

then this as the first thing in `<body>`:

```html
<sidequest-strip><a href="https://gadots.github.io/">A SideQuest Labs project</a></sidequest-strip>
```

and this as the last thing before the page's scripts, after the page's own footer:

```html
<sidequest-footer project="Screensun"><a href="https://gadots.github.io/">More projects at SideQuest Labs</a></sidequest-footer>
```

Options:

| Where | What it does |
| --- | --- |
| `project="Name"` on the footer | Leaves that project out of "More side quests". Use the project's `name` from its `project.json` |
| `projects="none"` on the footer | No "More side quests" chips (the hub uses this, since it lists every project already) |
| `--sq-max` CSS variable | Full width of the content column, padding included. Default `1120px` |
| `--sq-pad` CSS variable | Space at each side of the column. Default `20px`; the safe areas of a phone are kept either way |

Set the variables on the elements to line them up with the page's own column, like `sidequest-footer { --sq-pad: 24px; }`. Text is 16px or more (small labels 13 to 14px) and every link is at least 48px tall. The strip is not sticky and doesn't cover anything, so the page's own header stays as it is. The hub itself uses the footer, not the strip.

Work is tracked on the Project hub board and in this repo's issues.
