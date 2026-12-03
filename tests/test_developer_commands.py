"""The developer CLI exposes the standard operations consistently (FR-DEV-001)."""

import io
import json
import os
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest.mock import patch

from nikhi.adhara_sutra import __version__
from nikhi.adhara_sutra.cli import _load, main


class DeveloperCommandTests(unittest.TestCase):
    def test_help_lists_the_supported_operations(self):
        output = io.StringIO()
        with redirect_stdout(output):
            self.assertEqual(main([]), 0)
        text = output.getvalue()
        for command in ("run", "call", "version", "new", "doctor", "inspect", "verify", "migrate"):
            self.assertIn(command, text)

    def test_version_is_reported(self):
        output = io.StringIO()
        with redirect_stdout(output):
            self.assertEqual(main(["version"]), 0)
        self.assertEqual(output.getvalue().strip(), __version__)

    def test_call_uses_one_shot_protocol_for_inline_file_and_stdin(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "call_app.py"
            target.write_text(
                'from nikhi.adhara_sutra import Application\n'
                'app = Application("call_test", "1")\n'
                '@app.action("demo.echo")\n'
                'def echo(payload, context):\n'
                '    context.emit("demo.progress", {"done": True})\n'
                '    return payload\n', encoding="utf-8",
            )
            payload = Path(directory) / "payload.json"
            payload.write_text('{\n  "name": "Tāra"\n}', encoding="utf-8")
            command = [sys.executable, "-m", "nikhi.adhara_sutra.cli", "call", str(target)]
            environment = {**os.environ, "PYTHONIOENCODING": "utf-8"}
            for options, expected in (
                ([], {}),
                (["--payload", '{"name":"Tāra"}'], {"name": "Tāra"}),
                (["--payload-file", str(payload)], {"name": "Tāra"}),
                (["--payload-file", "-"], {"name": "Tāra"}),
            ):
                with self.subTest(options=options):
                    result = subprocess.run([*command, "demo.echo", *options], capture_output=True,
                                            input=payload.read_text(encoding="utf-8"), encoding="utf-8",
                                            env=environment, timeout=15)
                    self.assertEqual(result.returncode, 0, result.stderr)
                    event, response = map(json.loads, result.stdout.splitlines())
                    self.assertEqual((event["kind"], event["event"]), ("event", "demo.progress"))
                    self.assertEqual(event["request_id"], response["request_id"])
                    self.assertTrue(response["success"])
                    self.assertEqual(response["data"], expected)

            result = subprocess.run([*command, "demo.missing"], capture_output=True,
                                    encoding="utf-8", env=environment, timeout=15)
            self.assertEqual(result.returncode, 4, result.stderr)
            self.assertEqual(json.loads(result.stdout)["error"]["code"], "ACTION_NOT_FOUND")

    def test_call_rejects_invalid_payload_before_importing_target(self):
        for invalid in ('{"secret":"sentinel",', '[]', '{"amount":NaN}', '{"amount":1e1000}'):
            stderr = io.StringIO()
            stdout = io.StringIO()
            with self.subTest(invalid=invalid), redirect_stderr(stderr), redirect_stdout(stdout), patch("nikhi.adhara_sutra.cli._load") as load:
                self.assertEqual(main(["call", "unused", "demo.echo", "--payload", invalid]), 2)
                load.assert_not_called()
            self.assertEqual(stdout.getvalue(), "")
            self.assertIn("valid JSON object", stderr.getvalue())
            self.assertNotIn("sentinel", stderr.getvalue())

    def test_invalid_invocations_share_the_error_status(self):
        with redirect_stdout(io.StringIO()), redirect_stderr(io.StringIO()):
            with self.assertRaises(SystemExit) as raised:
                main(["unknown"])
        self.assertEqual(raised.exception.code, 2)

        with tempfile.TemporaryDirectory() as directory:
            missing = str(Path(directory) / "missing")
            for command in ("run", "doctor", "inspect", "verify", "migrate"):
                with redirect_stdout(io.StringIO()), redirect_stderr(io.StringIO()):
                    self.assertEqual(main([command, missing]), 2, command)

    def test_loader_preserves_standalone_behavior_and_relative_import_cause(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            standalone = root / "standalone.py"
            standalone.write_text('from nikhi.adhara_sutra import Application\napp = Application("standalone_loader", "1")\n', encoding="utf-8")
            self.assertEqual(_load(str(standalone)).name, "standalone_loader")
            package_file = root / "package_app.py"
            package_file.write_text("from .actions import register\n", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "dotted module target") as caught:
                _load(str(package_file))
            self.assertIsInstance(caught.exception.__cause__, ImportError)
            unrelated = root / "unrelated.py"
            unrelated.write_text('raise ImportError("different error")\n', encoding="utf-8")
            with self.assertRaisesRegex(ImportError, "different error"):
                _load(str(unrelated))

    def test_reports_can_be_emitted_for_tooling(self):
        for command in ("doctor", "inspect", "verify", "migrate"):
            output = io.StringIO()
            with redirect_stdout(output):
                with self.assertRaises(SystemExit) as raised:
                    main([command, "--help"])
            self.assertEqual(raised.exception.code, 0)
            self.assertIn("--json", output.getvalue())
            self.assertIn("--output", output.getvalue())


if __name__ == "__main__":
    unittest.main()
