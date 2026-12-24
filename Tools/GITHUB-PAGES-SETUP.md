# GitHub Pages setup for the JF LIFE Library

The public Pages site serves only the JF LIFE app shell and an empty manifest.
Private library files stay on the local machine or in a verified private destination.

GitHub Pages is currently a one-time manual setting. The default Actions token
cannot switch Pages on.

## One-time enable step

1. Open the repository on GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.
4. Open **Actions → Deploy JF LIFE Library to GitHub Pages**.
5. Choose **Run workflow**.

Until that setting is saved, the workflow still stages and privacy-checks the
public shell. It writes a clear summary and skips deploy, rather than publishing
anything or failing with a cryptic Pages error.

## What Pages is allowed to publish

- `index.html`
- `App/Library-Index.html`
- `App/manifest.webmanifest`
- `App/sw.js`
- `App/icons/*`
- an empty `Organisation/latest/File-Library-Manifest.json`

The workflow must never upload `Library/` files, client records, finance, legal,
contact, bank, or secret data.
