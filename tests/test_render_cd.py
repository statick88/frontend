#!/usr/bin/env python3
"""Contract tests for the CI-gated Render deploy request."""

import json
import os
import pathlib
import subprocess
import tempfile
import textwrap
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts" / "deploy-render.sh"
WORKFLOW = ROOT / ".github" / "workflows" / "ci.yml"
HOOK = "https://api.render.com/deploy/srv-dcgd5sc9v7es7395bmlg?key=dummy-test-key"
SHA = "a" * 40


class RenderCdWorkflowTest(unittest.TestCase):
    def test_ci_preserves_existing_jobs_and_gates_deployment(self) -> None:
        workflow = WORKFLOW.read_text()

        self.assertIn("  pull_request:\n", workflow)
        self.assertIn("  push:\n    branches: [main]\n", workflow)
        self.assertIn("  workflow_dispatch:\n", workflow)
        self.assertIn("permissions:\n  contents: read\n", workflow)
        self.assertIn("  check:\n", workflow)
        self.assertIn("  runtime:\n", workflow)
        self.assertIn("COMPOSE_DISABLE_ENV_FILE=1 docker compose -f compose.yaml run --build --rm --no-deps frontend-check", workflow)
        self.assertIn("curl --fail --silent --show-error --retry 10 --retry-connrefused http://127.0.0.1:$FRONTEND_PORT/ | grep --fixed-strings '<app-root'", workflow)
        self.assertIn("if: always()\n        run: COMPOSE_DISABLE_ENV_FILE=1 docker compose -f compose.yaml -p \"$COMPOSE_PROJECT\" down --remove-orphans", workflow)
        self.assertIn("actions/checkout@fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09", workflow)
        self.assertIn("persist-credentials: false", workflow)
        self.assertIn("group: frontend-ci-${{ github.workflow }}-${{ github.ref }}-${{ github.event_name }}", workflow)
        self.assertIn("cancel-in-progress: ${{ github.event_name == 'pull_request' }}", workflow)
        self.assertIn("shellcheck scripts/deploy-render.sh", workflow)
        self.assertLess(
            workflow.index("shellcheck scripts/deploy-render.sh"),
            workflow.index("python3 tests/test_render_cd.py"),
        )
        deploy = workflow.split("  deploy:\n", 1)[1]
        self.assertTrue(deploy.startswith("    needs: [check, runtime]\n"))
        self.assertIn(
            "if: github.event_name == 'push' && github.ref == 'refs/heads/main' && github.repository == 'statick88/frontend'",
            deploy,
        )
        self.assertNotIn("always()", deploy)
        self.assertIn("RENDER_DEPLOY_HOOK_URL: ${{ secrets.RENDER_DEPLOY_HOOK_URL }}", deploy)
        self.assertEqual(workflow.count("GH_TOKEN: ${{ github.token }}"), 1)
        self.assertIn("GH_TOKEN: ${{ github.token }}", deploy)
        self.assertIn("GITHUB_SHA: ${{ github.sha }}", deploy)
        self.assertIn("bash scripts/deploy-render.sh", deploy)
        self.assertIn("python3 tests/test_render_cd.py", workflow)
        self.assertLess(
            workflow.index("python3 tests/test_render_cd.py"),
            workflow.index("COMPOSE_DISABLE_ENV_FILE=1 docker compose -f compose.yaml run --build --rm --no-deps frontend-check"),
        )


class RenderDeployScriptTest(unittest.TestCase):
    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        self.addCleanup(self.tempdir.cleanup)
        self.temp = pathlib.Path(self.tempdir.name)
        self.requests = self.temp / "requests.jsonl"
        self.github_calls = self.temp / "github-calls.jsonl"
        fake_gh = self.temp / "gh"
        fake_gh.write_text(
            textwrap.dedent(
                """\
                #!/usr/bin/env python3
                import json
                import os
                import pathlib
                import sys

                pathlib.Path(os.environ["FAKE_GH_LOG"]).open("a").write(json.dumps(sys.argv[1:]) + "\\n")
                sys.stderr.write(os.environ.get("FAKE_GH_STDERR", ""))
                sys.stdout.write(os.environ.get("FAKE_GH_STDOUT", ""))
                raise SystemExit(int(os.environ.get("FAKE_GH_EXIT", "0")))
                """
            )
        )
        fake_gh.chmod(0o755)
        fake_curl = self.temp / "curl"
        fake_curl.write_text(
            textwrap.dedent(
                """\
                #!/usr/bin/env python3
                import json
                import os
                import pathlib
                import sys

                pathlib.Path(os.environ["FAKE_CURL_LOG"]).open("a").write(json.dumps(sys.argv[1:]) + "\\n")
                sys.stderr.write(os.environ.get("FAKE_CURL_STDERR", ""))
                sys.stdout.write(os.environ.get("FAKE_CURL_STDOUT", "200"))
                raise SystemExit(int(os.environ.get("FAKE_CURL_EXIT", "0")))
                """
            )
        )
        fake_curl.chmod(0o755)

    def run_script(
        self,
        hook: str | None = HOOK,
        sha: str | None = SHA,
        *,
        gh_stdout: str = SHA,
        gh_stderr: str = "",
        gh_exit: str = "0",
        **curl: str,
    ) -> subprocess.CompletedProcess[str]:
        for log in (self.requests, self.github_calls):
            if log.exists():
                log.unlink()
        environment = os.environ | {
            "PATH": f"{self.temp}{os.pathsep}{os.environ['PATH']}",
            "FAKE_CURL_LOG": str(self.requests),
            "FAKE_CURL_STDOUT": curl.get("stdout", "200"),
            "FAKE_GH_LOG": str(self.github_calls),
            "FAKE_GH_STDOUT": gh_stdout,
            "FAKE_GH_STDERR": gh_stderr,
            "FAKE_GH_EXIT": gh_exit,
            "GH_TOKEN": "unmistakably-fake-gh-token",
            "FAKE_CURL_STDERR": curl.get("stderr", ""),
            "FAKE_CURL_EXIT": curl.get("exit", "0"),
        }
        if hook is None:
            environment.pop("RENDER_DEPLOY_HOOK_URL", None)
        else:
            environment["RENDER_DEPLOY_HOOK_URL"] = hook
        if sha is None:
            environment.pop("GITHUB_SHA", None)
        else:
            environment["GITHUB_SHA"] = sha
        return subprocess.run(
            ["bash", str(SCRIPT)], cwd=ROOT, env=environment, text=True, capture_output=True, check=False
        )

    def recorded_requests(self) -> list[list[str]]:
        if not self.requests.exists():
            return []
        return [json.loads(line) for line in self.requests.read_text().splitlines()]

    def recorded_github_calls(self) -> list[list[str]]:
        if not self.github_calls.exists():
            return []
        return [json.loads(line) for line in self.github_calls.read_text().splitlines()]

    def assert_rejected_without_request(self, result: subprocess.CompletedProcess[str]) -> None:
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(result.stdout, "")
        self.assertEqual(result.stderr, "Render deploy request was not accepted.\n")
        self.assertEqual(self.recorded_requests(), [])
        self.assertEqual(self.recorded_github_calls(), [])

    def test_200_starts_deploy_with_post_and_exact_ref(self) -> None:
        result = self.run_script(stdout="200")

        self.assertEqual(result.returncode, 0)
        self.assertEqual(
            result.stdout,
            "Render deploy request accepted (HTTP 200); deployment has started but is not confirmed live.\n",
        )
        self.assertEqual(result.stderr, "")
        request = self.recorded_requests()
        self.assertEqual(len(request), 1)
        self.assertIn("--request", request[0])
        self.assertIn("POST", request[0])
        self.assertNotIn("--data-urlencode", request[0])
        self.assertNotIn("--data", request[0])
        self.assertEqual(request[0][-1], f"{HOOK}&ref={SHA}")
        self.assertEqual(
            self.recorded_github_calls(),
            [["api", "--hostname", "github.com", "repos/statick88/frontend/git/ref/heads/main", "--jq", ".object.sha"]],
        )

    def test_202_queues_deploy(self) -> None:
        result = self.run_script(stdout="202")

        self.assertEqual(result.returncode, 0)
        self.assertEqual(
            result.stdout,
            "Render deploy request accepted (HTTP 202); deployment is queued but is not confirmed live.\n",
        )
        self.assertEqual(result.stderr, "")
        self.assertEqual(len(self.recorded_requests()), 1)
        self.assertEqual(len(self.recorded_github_calls()), 1)

    def test_stale_main_skips_render_request(self) -> None:
        result = self.run_script(gh_stdout="b" * 40)

        self.assertEqual(result.returncode, 0)
        self.assertEqual(result.stdout, "Render deploy request skipped: main has advanced.\n")
        self.assertEqual(result.stderr, "")
        self.assertEqual(self.recorded_requests(), [])
        self.assertEqual(len(self.recorded_github_calls()), 1)

    def test_github_metadata_failure_or_malformed_sha_rejects_without_render_request(self) -> None:
        secret_canary = "github-metadata-secret-canary"
        for gh_stdout, gh_stderr, gh_exit in (
            ("", secret_canary, "1"),
            ("not-a-commit", secret_canary, "0"),
        ):
            with self.subTest(gh_stdout=gh_stdout, gh_exit=gh_exit):
                result = self.run_script(gh_stdout=gh_stdout, gh_stderr=gh_stderr, gh_exit=gh_exit)
                self.assertNotIn(secret_canary, result.stdout + result.stderr)
                self.assertNotEqual(result.returncode, 0)
                self.assertEqual(result.stdout, "")
                self.assertEqual(result.stderr, "Render deploy request was not accepted.\n")
                self.assertEqual(self.recorded_requests(), [])
                self.assertEqual(len(self.recorded_github_calls()), 1)

    def test_missing_hook_is_rejected_without_request(self) -> None:
        self.assert_rejected_without_request(self.run_script(hook=None))

    def test_wrong_service_hook_is_rejected_without_request(self) -> None:
        self.assert_rejected_without_request(
            self.run_script(hook="https://api.render.com/deploy/srv-other?key=dummy-test-key")
        )

    def test_wrong_host_hook_is_rejected_without_request(self) -> None:
        self.assert_rejected_without_request(
            self.run_script(hook="https://example.test/deploy/srv-dcgd5sc9v7es7395bmlg?key=dummy-test-key")
        )

    def test_hook_with_extra_ref_is_rejected_without_request(self) -> None:
        self.assert_rejected_without_request(self.run_script(hook=f"{HOOK}&ref={SHA}"))

    def test_invalid_hook_or_sha_is_rejected_without_request(self) -> None:
        for hook, sha in (
            (f"{HOOK}#fragment", SHA),
            (f"{HOOK}\r", SHA),
            (f"{HOOK}\n", SHA),
            (HOOK, None),
            (HOOK, "not-a-commit"),
        ):
            with self.subTest(hook=hook, sha=sha):
                self.assert_rejected_without_request(self.run_script(hook=hook, sha=sha))

    def test_http_failure_hides_hook_and_curl_error(self) -> None:
        secret_hook = f"{HOOK}-secret-value"
        result = self.run_script(hook=secret_hook, stdout="500", stderr=f"curl: failure {secret_hook}")

        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(result.stdout, "")
        self.assertEqual(result.stderr, "Render deploy request was not accepted.\n")
        self.assertNotIn(secret_hook, result.stdout + result.stderr)
        self.assertEqual(len(self.recorded_requests()), 1)

    def test_network_failure_hides_hook_and_curl_error(self) -> None:
        secret_hook = f"{HOOK}-secret-value"
        result = self.run_script(hook=secret_hook, stderr=f"curl: network failure {secret_hook}", exit="7")

        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(result.stdout, "")
        self.assertEqual(result.stderr, "Render deploy request was not accepted.\n")
        self.assertNotIn(secret_hook, result.stdout + result.stderr)
        self.assertEqual(len(self.recorded_requests()), 1)


if __name__ == "__main__":
    unittest.main()
