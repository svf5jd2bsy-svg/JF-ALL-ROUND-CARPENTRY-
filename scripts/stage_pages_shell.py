#!/usr/bin/env python3
"""Stage the public GitHub Pages shell: app files, empty manifest, uploads off."""

from __future__ import annotations

import argparse
import json
import shutil
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
PUBLIC_ASSETS = (
    "index.html",
    "App/JF-LIFE.html",
    "App/jf-bots.js",
    "App/Library-Index.html",
    "App/manifest.webmanifest",
    "App/sw.js",
    "App/icons/apple-touch-icon.png",
    "App/icons/favicon-32.png",
    "App/icons/icon-192.png",
    "App/icons/icon-512.png",
    "App/icons/jf-logo.png",
)
EMPTY_MANIFEST = {
    "output_root": "Library",
    "sources": [],
    "files": [],
    "skipped": [],
}
PUBLIC_PAGES_ATTR = 'data-jf-public-pages="true"'


def mark_public_pages(html: str) -> str:
    if PUBLIC_PAGES_ATTR in html:
        return html
    if "<html lang=\"en-AU\">" in html:
        return html.replace("<html lang=\"en-AU\">", f"<html lang=\"en-AU\" {PUBLIC_PAGES_ATTR}>", 1)
    if "<html lang=\"en-AU\" />" in html:
        return html.replace("<html lang=\"en-AU\" />", f"<html lang=\"en-AU\" {PUBLIC_PAGES_ATTR} />", 1)
    raise ValueError("Could not mark the staged HTML as a public Pages build.")


def disable_library_uploads(html: str) -> str:
    html = mark_public_pages(html)
    replacements = (
        ('<input id="filePicker" type="file" multiple disabled>',
         '<input id="filePicker" type="file" multiple disabled>'),
        ('<input id="folderPicker" type="file" webkitdirectory directory multiple disabled>',
         '<input id="folderPicker" type="file" webkitdirectory directory multiple disabled>'),
        ('<button id="clearUploads" type="button" class="secondary" disabled>Clear local uploads</button>',
         '<button id="clearUploads" type="button" class="secondary" disabled>Clear local uploads</button>'),
        ('<div id="dropZone" class="drop-zone">',
         '<div id="dropZone" class="drop-zone" hidden>'),
    )
    for old, new in replacements:
        if old not in html:
            raise ValueError(f"Library Pages shell is missing expected upload markup: {old}")
        html = html.replace(old, new, 1)
    return html


def disable_app_uploads(html: str) -> str:
    html = mark_public_pages(html)
    replacements = (
        ('<input id="fileUploadInput" type="file" multiple style="display:none;" />',
         '<input id="fileUploadInput" type="file" multiple style="display:none;" disabled />'),
        ('<button id="btnTriggerUpload" class="btn-primary btn-sm" type="button">Choose Files</button>',
         '<button id="btnTriggerUpload" class="btn-primary btn-sm" type="button" disabled>Choose Files</button>'),
        ('<div id="uploadZone" class="upload-zone">',
         '<div id="uploadZone" class="upload-zone" hidden>'),
        ('<button id="orbUploadBtn" class="btn-sm btn-primary" type="button">⬆️ Upload</button>',
         '<button id="orbUploadBtn" class="btn-sm btn-primary" type="button" disabled hidden>⬆️ Upload</button>'),
        ('<button id="aceQuickUpload" type="button" style="justify-content:flex-start;">⬆️ Upload Local Library Files</button>',
         '<button id="aceQuickUpload" type="button" style="justify-content:flex-start;" disabled hidden>⬆️ Upload Local Library Files</button>'),
    )
    for old, new in replacements:
        if old not in html:
            raise ValueError(f"JF LIFE Pages shell is missing expected upload markup: {old}")
        html = html.replace(old, new, 1)
    return html


def stage_pages_shell(destination: Path, repo_root: Path = REPO_ROOT) -> Path:
    destination = destination.resolve()
    if destination.exists():
        shutil.rmtree(destination)
    destination.mkdir(parents=True)

    for relative in PUBLIC_ASSETS:
        source = repo_root / relative
        target = destination / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)

    library = destination / "App" / "Library-Index.html"
    library.write_text(disable_library_uploads(library.read_text(encoding="utf-8")), encoding="utf-8")
    app = destination / "App" / "JF-LIFE.html"
    app.write_text(disable_app_uploads(app.read_text(encoding="utf-8")), encoding="utf-8")

    manifest = destination / "Organisation" / "latest" / "File-Library-Manifest.json"
    manifest.parent.mkdir(parents=True, exist_ok=True)
    manifest.write_text(json.dumps(EMPTY_MANIFEST, indent=2) + "\n", encoding="utf-8")
    return destination


def verify_staged_shell(destination: Path) -> None:
    allowed = set(PUBLIC_ASSETS) | {"Organisation/latest/File-Library-Manifest.json"}
    found = {path.relative_to(destination).as_posix() for path in destination.rglob("*") if path.is_file()}
    extra = sorted(found - allowed)
    missing = sorted(allowed - found)
    if extra or missing:
        raise SystemExit(f"Staged Pages shell mismatch. extra={extra} missing={missing}")

    manifest = json.loads(
        (destination / "Organisation/latest/File-Library-Manifest.json").read_text(encoding="utf-8")
    )
    if manifest.get("files") or manifest.get("sources") or manifest.get("skipped"):
        raise SystemExit("Public Pages manifest must stay empty.")
    if (destination / "Library").exists():
        raise SystemExit("Private Library files must not be staged for Pages.")

    library = (destination / "App" / "Library-Index.html").read_text(encoding="utf-8")
    app = (destination / "App" / "JF-LIFE.html").read_text(encoding="utf-8")
    if PUBLIC_PAGES_ATTR not in library or PUBLIC_PAGES_ATTR not in app:
        raise SystemExit("Public Pages HTML must be marked as the public shell.")
    if 'id="filePicker" type="file" multiple disabled>' not in library:
        raise SystemExit("Public Pages library file picker must stay disabled.")
    if 'id="folderPicker" type="file" webkitdirectory directory multiple disabled>' not in library:
        raise SystemExit("Public Pages library folder picker must stay disabled.")
    if 'id="dropZone" class="drop-zone" hidden>' not in library:
        raise SystemExit("Public Pages library drag-drop must stay disabled.")
    if 'id="fileUploadInput" type="file" multiple style="display:none;" disabled />' not in app:
        raise SystemExit("Public Pages app file upload must stay disabled.")
    if 'id="btnTriggerUpload"' not in app or "disabled>Choose Files</button>" not in app:
        raise SystemExit("Public Pages app upload button must stay disabled.")
    if 'id="uploadZone" class="upload-zone" hidden>' not in app:
        raise SystemExit("Public Pages app drag-drop must stay disabled.")
    if 'id="orbUploadBtn"' not in app or "disabled hidden>⬆️ Upload</button>" not in app:
        raise SystemExit("Public Pages app upload shortcut must stay disabled.")
    print("Staged public shell is privacy-safe.")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--destination", default="_site", help="Directory to write the public shell into.")
    parser.add_argument("--verify-only", action="store_true", help="Verify an already staged directory.")
    args = parser.parse_args()
    destination = Path(args.destination)
    if not args.verify_only:
        stage_pages_shell(destination)
    verify_staged_shell(destination.resolve())
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
