package tree_sitter_reason_test

import (
	"testing"

	tree_sitter "github.com/tree-sitter/go-tree-sitter"
	tree_sitter_reason "github.com/tree-sitter/tree-sitter-reason/bindings/go"
)

func TestCanLoadGrammar(t *testing.T) {
	language := tree_sitter.NewLanguage(tree_sitter_reason.Language())
	if language == nil {
		t.Errorf("Error loading Reason grammar")
	}
}
