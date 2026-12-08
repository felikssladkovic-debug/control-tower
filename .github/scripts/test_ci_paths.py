import unittest
from ci_paths import classify


class PathMappingTests(unittest.TestCase):
    def test_docs_only(self):
        self.assertEqual(classify(["docs/a.md", "research/x.md"]), dict.fromkeys(("backend", "frontend", "integration"), False))

    def test_application_changes(self):
        self.assertEqual(classify(["apps/frontend/src/App.vue"]), {"backend": False, "frontend": True, "integration": True})
        self.assertEqual(classify(["apps/backend/pom.xml"]), {"backend": True, "frontend": False, "integration": True})

    def test_mixed_paths_combine_requirements(self):
        self.assertTrue(all(classify(["docs/a.md", "apps/backend/pom.xml", "apps/frontend/package.json"]).values()))

    def test_unknown_and_workflow_changes_fail_closed(self):
        for path in ("unexpected.file", ".github/workflows/ci.yml", "compose.yaml", "scripts/check.sh"):
            self.assertTrue(all(classify([path]).values()))
