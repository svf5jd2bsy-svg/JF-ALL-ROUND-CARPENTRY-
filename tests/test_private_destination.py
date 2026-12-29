import os
import stat
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch


REPO_ROOT = Path(__file__).resolve().parents[1]
SCRIPT = REPO_ROOT / "scripts" / "jf_life_link.py"
UPLOAD_PS1 = REPO_ROOT / "scripts" / "RUN-JF-UPLOAD.ps1"
SECRET_MARKERS = (
    "ghp_",
    "gho_",
    "github_pat_",
    "Bearer ",
    "GH_TOKEN",
    "GITHUB_TOKEN",
)


def _write_fake_gh(directory: Path, visibility: str) -> Path:
    gh = directory / "gh"
    gh.write_text(
        "#!/usr/bin/env python3\n"
        "import os, sys\n"
        "token = os.environ.get('GH_TOKEN') or os.environ.get('GITHUB_TOKEN') or ''\n"
        "if token:\n"
        "    sys.stderr.write('gh invoked without printing credentials\\n')\n"
        f"print({visibility!r})\n",
        encoding="utf-8",
    )
    gh.chmod(gh.stat().st_mode | stat.S_IEXEC)
    return gh


def _init_origin(repo: Path, url: str, env: dict[str, str]) -> None:
    subprocess.run(["git", "init"], cwd=repo, check=True, capture_output=True, text=True, env=env)
    subprocess.run(
        ["git", "remote", "add", "origin", url],
        cwd=repo,
        check=True,
        capture_output=True,
        text=True,
        env=env,
    )


class PrivateDestinationPublishTests(unittest.TestCase):
    def test_upload_launcher_requires_private_destination_check(self) -> None:
        script = UPLOAD_PS1.read_text(encoding="utf-8")
        self.assertIn("--verify-private-destination", script)
        self.assertIn("verified private GitHub push destination", script)
        self.assertNotIn("blocked while the GitHub repository is public", script)
        self.assertNotIn("Make the repository private in GitHub Settings", script)

    def _run_verify(self, visibility: str, origin: str) -> subprocess.CompletedProcess[str]:
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            repo = root / "repo"
            bindir = root / "bin"
            repo.mkdir()
            bindir.mkdir()
            gitconfig = root / "gitconfig"
            gitconfig.write_text("[user]\n\tname = JF LIFE Test\n", encoding="utf-8")
            env = {
                **os.environ,
                "PATH": f"{bindir}{os.pathsep}{os.environ.get('PATH', '')}",
                "GH_TOKEN": "ghp_this_must_never_be_printed",
                "GITHUB_TOKEN": "gho_this_must_never_be_printed",
                "GIT_CONFIG_GLOBAL": str(gitconfig),
                "GIT_CONFIG_SYSTEM": "/dev/null",
                "NO_COLOR": "1",
            }
            _init_origin(repo, origin, env)
            _write_fake_gh(bindir, visibility)
            helper = (
                "import os, sys\n"
                f"sys.path.insert(0, {str(REPO_ROOT / 'scripts')!r})\n"
                f"os.chdir({str(repo)!r})\n"
                "import jf_life_link\n"
                "jf_life_link.require_private_push_destinations()\n"
                "print('Private GitHub push destination verified.')\n"
            )
            return subprocess.run(
                [sys.executable, "-c", helper],
                cwd=repo,
                text=True,
                capture_output=True,
                env=env,
                check=False,
            )

    def test_private_destination_passes_and_prints_no_secrets(self) -> None:
        result = self._run_verify("private", "https://github.com/example/private-library.git")
        combined = f"{result.stdout}\n{result.stderr}"
        self.assertEqual(result.returncode, 0, combined)
        self.assertIn("Private GitHub push destination verified.", result.stdout)
        for marker in SECRET_MARKERS:
            self.assertNotIn(marker, combined)
        self.assertNotIn("ghp_this_must_never_be_printed", combined)
        self.assertNotIn("gho_this_must_never_be_printed", combined)

    def test_public_destination_is_refused_with_clear_message(self) -> None:
        result = self._run_verify("public", "https://github.com/example/public-library.git")
        combined = f"{result.stdout}\n{result.stderr}"
        self.assertNotEqual(result.returncode, 0, combined)
        self.assertIn("private GitHub repository", combined)
        for marker in SECRET_MARKERS:
            self.assertNotIn(marker, combined)

    def test_unknown_destination_is_refused_with_clear_message(self) -> None:
        result = self._run_verify("null", "https://github.com/example/unknown-library.git")
        combined = f"{result.stdout}\n{result.stderr}"
        self.assertNotEqual(result.returncode, 0, combined)
        self.assertIn("private GitHub repository", combined)
        for marker in SECRET_MARKERS:
            self.assertNotIn(marker, combined)

    def test_verify_flag_exits_before_reading_sources(self) -> None:
        import importlib.util

        spec = importlib.util.spec_from_file_location("jf_life_link_verify", SCRIPT)
        assert spec and spec.loader
        module = importlib.util.module_from_spec(spec)
        sys.modules[spec.name] = module
        spec.loader.exec_module(module)
        with (
            patch.object(sys, "argv", [str(SCRIPT), "--verify-private-destination"]),
            patch.object(module, "require_private_push_destinations") as require_private,
            patch.object(module, "iter_files") as iter_files,
            patch.object(sys, "stdout"),
        ):
            self.assertEqual(module.main(), 0)
            require_private.assert_called_once_with()
            iter_files.assert_not_called()


if __name__ == "__main__":
    unittest.main()
