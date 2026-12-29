import json
import unittest
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[1]


class JfLifeAppTests(unittest.TestCase):
    def test_pwa_manifest_is_valid_and_standalone(self) -> None:
        manifest = json.loads(
            (REPO_ROOT / "App" / "manifest.webmanifest").read_text(encoding="utf-8")
        )
        self.assertEqual(manifest["name"], "JF LIFE Library")
        self.assertEqual(manifest["display"], "standalone")
        self.assertGreaterEqual(len(manifest["icons"]), 2)
        for icon in manifest["icons"]:
            self.assertTrue((REPO_ROOT / "App" / icon["src"]).is_file())

    def test_library_page_registers_pwa_features(self) -> None:
        html = (REPO_ROOT / "App" / "Library-Index.html").read_text(encoding="utf-8")
        self.assertIn('rel="manifest"', html)
        self.assertIn('navigator.serviceWorker.register("sw.js")', html)
        self.assertIn('id="filePicker"', html)
        self.assertIn('id="folderPicker"', html)
        self.assertIn('id="exportManifest"', html)
        self.assertIn('lang="en-AU"', html)
        self.assertIn("#040914", html)
        self.assertIn("#0c1730", html)
        self.assertIn("#00a8ff", html)
        self.assertIn("#22d3ee", html)
        self.assertNotIn("#f0cc73", html)
        self.assertNotIn("#151a22", html)
        self.assertIn("icons/jf-logo.png", html)
        self.assertIn("Built with AiAce", html)
        self.assertIn("Organise files", html)
        self.assertIn('id="fileCards"', html)

    def test_pwa_theme_matches_jf_brand(self) -> None:
        manifest = json.loads(
            (REPO_ROOT / "App" / "manifest.webmanifest").read_text(encoding="utf-8")
        )
        self.assertEqual(manifest["background_color"], "#040914")
        self.assertEqual(manifest["theme_color"], "#040914")
        self.assertTrue((REPO_ROOT / "App" / "icons" / "jf-logo.png").is_file())
        self.assertTrue((REPO_ROOT / "App" / "icons" / "favicon-32.png").is_file())

    def test_pages_workflow_is_manual_and_privacy_safe(self) -> None:
        workflow = (REPO_ROOT / ".github" / "workflows" / "pages.yml").read_text(
            encoding="utf-8"
        )
        self.assertIn("workflow_dispatch:", workflow)
        self.assertNotIn("branches: [main]", workflow)
        self.assertIn("Repository Settings → Pages", workflow)
        self.assertIn("Source** to **GitHub Actions**", workflow)
        self.assertIn("scripts/stage_pages_shell.py", workflow)
        self.assertIn("Public Pages manifest must stay empty.", (REPO_ROOT / "scripts" / "stage_pages_shell.py").read_text(encoding="utf-8"))
        self.assertIn("Private Library files must not be staged for Pages.", (REPO_ROOT / "scripts" / "stage_pages_shell.py").read_text(encoding="utf-8"))
        self.assertTrue((REPO_ROOT / "Tools" / "GITHUB-PAGES-SETUP.md").is_file())

    def test_jf_life_app_opens_local_bots(self) -> None:
        html = (REPO_ROOT / "App" / "JF-LIFE.html").read_text(encoding="utf-8")
        bots = (REPO_ROOT / "App" / "jf-bots.js").read_text(encoding="utf-8")
        index = (REPO_ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn("App/JF-LIFE.html", index)
        self.assertIn('src="jf-bots.js"', html)
        self.assertIn('id="botChipRow"', html)
        self.assertIn("JFLifeBots", bots)
        self.assertNotIn("Saved locally", html)
        self.assertNotIn("tailcbfd85", html)
        self.assertNotIn("tailcbfd85", bots)

    def test_mobile_app_assets_exist(self) -> None:
        app_json = json.loads(
            (REPO_ROOT / "mobile" / "jf-life-mobile" / "app.json").read_text(
                encoding="utf-8"
            )
        )
        self.assertEqual(app_json["expo"]["name"], "JF LIFE")
        self.assertEqual(app_json["expo"]["version"], "1.1.0")
        self.assertEqual(
            app_json["expo"]["ios"]["bundleIdentifier"],
            "com.jflife.mobile",
        )
        icon = REPO_ROOT / "mobile" / "jf-life-mobile" / "assets" / "icon.png"
        splash = REPO_ROOT / "mobile" / "jf-life-mobile" / "assets" / "splash.png"
        self.assertTrue(icon.is_file())
        self.assertTrue(splash.is_file())
        eas = json.loads(
            (REPO_ROOT / "mobile" / "jf-life-mobile" / "eas.json").read_text(
                encoding="utf-8"
            )
        )
        self.assertIn("preview", eas["build"])


if __name__ == "__main__":
    unittest.main()
