# hkwd-studio.github.io (Pages repo)

Hayley's GitHub Pages publishing repo (CCM M08 L04, created 23/12/2026). The GitHub repo is PUBLIC.

- `public-encrypted/`: source files you edit. Git-ignored, so it never reaches GitHub; backed up by Google Drive only.
- `public/`: what publishes. Only this folder is deployed (`.github/workflows/deploy.yml`, on push to main touching `public/**`, or run by hand).
- `public/<path>` = `https://hkwd-studio.github.io/<path>`.
- Sensitive pages are encrypted (CCM M08 L06) before they land in `public/`. Never copy an unencrypted client file into `public/`.
- One sub-folder per client inside `public-encrypted/` (M08 L04 tip).
- Exception to the `data/` + `drafts/` convention: work happens in project folders; only finished deliverables come here.
- Never push to `public/` without Hayley's clear "yes" (global never-go-live rule).

## Encryption (CCM M08 L06, set up 23/12/2026)
- `/encryption-setup` skill (v2026.12.11): sources in `public-encrypted/<folder>/`, the commit check (lefthook) encrypts them into `public/`. `make encrypt` re-encrypts all; `make encrypt-show` gives counts only. Master secret: `.env` (git-ignored), backed up in 1Password as "hkwd-studio Pages – ENCRYPT_SECRET". Never print it.
- **Password pattern (Hayley's rule, 23/12/2026):** `Clinamen@XXX_########`.
  - `XXX`: 3 capitals for the brand or project, an acronym or its first 3 letters (Warwick Wood Artist → WWA, Castagna → CAS). Set per top folder in `scripts/encrypt/brand-codes.json`; a page in a folder with no code, or loose in `public-encrypted/`, stops the encryption.
  - `########`: 8 characters derived from the master secret + the page's path (looks random, always regenerable), capitals and digits without look-alikes (0/O, 1/I/L). 8, not 4: the encrypted pages are public, so the random part is what stops offline guessing.
  - This is a local change to `scripts/encrypt/encrypt_public.py` (marked LOCAL CHANGE). If the skill re-scaffolds that file, re-apply it.
- Passwords never go in the chat. Hayley sees them in her own terminal: `python3 scripts/encrypt/encrypt_public.py --show --reveal`. Send the URL and the password in separate messages.
