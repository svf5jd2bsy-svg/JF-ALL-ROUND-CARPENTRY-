import importlib.util
import json
import sys
import tempfile
import unittest
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[1]
SCRIPT = REPO_ROOT / "scripts" / "stage_pages_shell.py"
SPEC = importlib.util.spec_from_file_location("stage_pages_shell", SCRIPT)
assert SPEC and SPEC.loader
STAGE_PAGES = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = STAGE_PAGES
SPEC.loader.exec_module(STAGE_PAGES)
PUBLIC_ASSETS = STAGE_PAGES.PUBLIC_ASSETS
PUBLIC_PAGES_ATTR = STAGE_PAGES.PUBLIC_PAGES_ATTR


class PagesShellTests(unittest.TestCase):
    def test_local_app_keeps_upload_controls_available(self) -> None:
        library = (REPO_ROOT / "App" / "Library-Index.html").read_text(encoding="utf-8")
        app = (REPO_ROOT / "App" / "JF-LIFE.html").read_text(encoding="utf-8")
        self.assertNotIn(PUBLIC_PAGES_ATTR, library)
        self.assertNotIn(PUBLIC_PAGES_ATTR, app)
        self.assertIn("uploadsAvailable = true;", library)
        self.assertIn("filePicker.disabled = false;", library)
        self.assertIn('id="dropZone"', library)
        self.assertIn('id="fileUploadInput"', app)
        self.assertIn("handleFiles(e.dataTransfer.files)", app)

    def test_staged_pages_artifact_is_blank_shell_with_uploads_disabled(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            destination = Path(temp) / "_site"
            STAGE_PAGES.stage_pages_shell(destination, REPO_ROOT)
            STAGE_PAGES.verify_staged_shell(destination)

            found = {
                path.relative_to(destination).as_posix()
                for path in destination.rglob("*")
                if path.is_file()
            }
            self.assertEqual(
                found,
                set(PUBLIC_ASSETS) | {"Organisation/latest/File-Library-Manifest.json"},
            )
            manifest = json.loads(
                (destination / "Organisation/latest/File-Library-Manifest.json").read_text(
                    encoding="utf-8"
                )
            )
            self.assertEqual(manifest["files"], [])
            self.assertEqual(manifest["sources"], [])
            self.assertEqual(manifest["skipped"], [])
            self.assertFalse((destination / "Library").exists())

            library = (destination / "App" / "Library-Index.html").read_text(encoding="utf-8")
            app = (destination / "App" / "JF-LIFE.html").read_text(encoding="utf-8")
            self.assertIn(PUBLIC_PAGES_ATTR, library)
            self.assertIn(PUBLIC_PAGES_ATTR, app)
            self.assertIn('id="filePicker" type="file" multiple disabled>', library)
            self.assertIn(
                'id="folderPicker" type="file" webkitdirectory directory multiple disabled>',
                library,
            )
            self.assertIn('id="dropZone" class="drop-zone" hidden>', library)
            self.assertIn("if (publicPages)", library)
            self.assertIn(
                'id="fileUploadInput" type="file" multiple style="display:none;" disabled />',
                app,
            )
            self.assertIn("disabled>Choose Files</button>", app)
            self.assertIn('id="uploadZone" class="upload-zone" hidden>', app)
            self.assertIn("disabled hidden>⬆️ Upload</button>", app)


if __name__ == "__main__":
    unittest.main()
