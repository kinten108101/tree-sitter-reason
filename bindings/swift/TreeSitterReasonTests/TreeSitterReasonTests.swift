import XCTest
import SwiftTreeSitter
import TreeSitterReason

final class TreeSitterReasonTests: XCTestCase {
    func testCanLoadGrammar() throws {
        let parser = Parser()
        let language = Language(language: tree_sitter_reason())
        XCTAssertNoThrow(try parser.setLanguage(language),
                         "Error loading Reason grammar")
    }
}
