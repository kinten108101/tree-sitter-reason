from unittest import TestCase

import tree_sitter, tree_sitter_reason


class TestLanguage(TestCase):
    def test_can_load_grammar(self):
        try:
            tree_sitter.Language(tree_sitter_reason.language())
        except Exception:
            self.fail("Error loading Reason grammar")
