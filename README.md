# Studio templates

Small games and work tools for **Explore** in App Studio, a part of [OpenBot](https://github.com/openbot-hub/openbot).

Each template is one HTML file with no dependencies and no build step. Open a file from `apps/` in a browser to try it.

| Path | Content |
| --- | --- |
| `apps/<slug>.html` | The template |
| `covers/<slug>.webp` | The picture that Explore shows |
| `templates.json` | Title, description, category and order in Explore |
| `openbot-ui.css` | The shared styles of the work tools. Each tool has its own copy in its HTML file. |

## Change or add a template

1. Edit or add `apps/<slug>.html`. Keep all code, styles and graphics in this file. Do not load anything from the network.
2. For a new template, add an entry to `templates.json`.
3. Make the cover: `bun install`, then `bun run covers <slug>`. This needs the Chromium of Playwright: `bunx playwright-core install chromium`.
4. Push the change to `main`.

A push does not change Explore. OpenBot publishes the commit in `scripts/studio-templates.ts` of its own repository. Change that commit there to publish a new version.

## Contributions

We do not accept contributions from outside the team. You can use, change and share the templates as the [MIT license](LICENSE) permits.
