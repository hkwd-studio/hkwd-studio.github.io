# hkwd-studio.github.io (Pages repo)

Hayley's GitHub Pages publishing repo (CCM M08 L04, created 23/12/2026). The GitHub repo is PUBLIC.

- `public-encrypted/`: source files you edit. Git-ignored, so it never reaches GitHub; backed up by Google Drive only.
- `public/`: what publishes. Only this folder is deployed (`.github/workflows/deploy.yml`, on push to main touching `public/**`, or run by hand).
- `public/<path>` = `https://hkwd-studio.github.io/<path>`.
- Sensitive pages are encrypted (CCM M08 L06) before they land in `public/`. Never copy an unencrypted client file into `public/`.
- One sub-folder per client inside `public-encrypted/` (M08 L04 tip).
- Exception to the `data/` + `drafts/` convention: work happens in project folders; only finished deliverables come here.
- Never push to `public/` without Hayley's clear "yes" (global never-go-live rule).
