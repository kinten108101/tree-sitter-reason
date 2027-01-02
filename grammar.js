// REASON GRAMMAR
//
const OP_CHAR = /[!$%&*+\-./:<=>?@^|~]/;

const PREC = {
  attribute: 1,
  prefix: 19,
  dot: 18,
  hash: 17,
  app: 16,
  neg: 15,
  pow: 14,
  mult: 13,
  add: 12,
  cons: 11,
  concat: 10,
  rel: 9,
  and: 8,
  or: 7,
  prod: 6,
  assign: 5,
  if: 4,
  seq: 3,
  match: 2,

  // I added
  index: 2,
  block: 2,
  signature_block: 2,
};

module.exports = grammar(require("./embedded/ocaml"), {
  name: "reason",

  conflicts: ($) => [[$._value_name, $._jsx_identifier]],

  externals: ($) => [
    // Ocaml specific
    $._ocaml_comment,
    $._left_quoted_string_delimiter,
    $._right_quoted_string_delimiter,
    '"',
    $.line_number_directive,
    $._null,

    // Javascript
    $._automaticsemicolon,
  ],

  extras: ($) => [/\s/, $.comment],

  rules: {
    // TODO: add the actual grammar rules
    compilation_unit: ($) => repeat($._statement),

    _statement: ($) =>
      seq(
        repeat($.item_attribute),
        choice(
          $.let_binding,
          $.type_definition,
          $.expression_statement,
          $.let_open_statement,
          $.open_statement,
          $.include_statement,
          $.let_module_definition,
          $.module_definition,
          $.module_type_definition,
          $.exception_definition,
          $.mutable_record_update,
          $.external,
        )
      ),

    _signature_statement: ($) =>
      seq(
        repeat($.item_attribute),
        choice(
          $.value_specification,
          $.open_statement,
          $.include_statement,
          $.type_definition,
        )
      ),

    expression_statement: ($) => seq($.expression, $.semicolon),
    let_open_statement: ($) => seq("let", "open", $._module_expression, $.semicolon),
    open_statement: ($) => seq("open", $._module_expression, $.semicolon),
    include_statement: ($) => seq("include", $._module_expression, $.semicolon),

    let_module_definition: ($) =>
      seq(
        "let",
        "module",
        // optional($._attribute),
        $.module_binding,
        $.semicolon,
      ),

    module_definition: ($) =>
      seq(
        "module",
        // optional($._attribute),
        optional("rec"),
        $.module_binding,
        $.semicolon,
      ),

    module_type_definition: ($) =>
      seq(
        "module",
        "type",
        // optional($._attribute),
        field("name", choice($._module_name, alias("_", $.module_name))),
        $._module_type_binding,

        $.semicolon,
      ),

    _module_type_binding: ($) =>
      seq(
        optional(choice("=", ":=")),
        field("body", $._module_type),
      ),

    _module_type: ($) =>
      choice(
        $.module_type_path,
        $._simple_module_type,
      ),

    _simple_module_type: ($) =>
      choice(
        $.signature_block,
      ),

    exception_definition: ($) =>
      seq(
        "exception",
        $.constructor_declaration,
        $.semicolon,
      ),

    external: ($) =>
      seq(
        // repeat($.item_attribute),
        "external",
        $._value_name,
        seq(":", $._type),
        "=",
        repeat1($.string),
        $.semicolon
      ),

    item_attribute: ($) =>
      seq("[@", $.attribute_id, optional($.attribute_payload), "]"),

    attribute_payload: ($) =>
      choice(
        $._statement,
        seq(":", optional(choice($._type/* , $._signature */))),
        seq("?", $._pattern, optional($.guard)),
      ),

    module_binding: ($) =>
      seq(
        field("name", choice($._module_name, alias("_", $.module_name))),
        optional($._module_parameters),
        // optional($._module_typed),
        optional(seq(
          optional(choice("=", ":=")),
          field("body", $._module_expression)
        )),
        // repeat($.item_attribute),
      ),

    _module_parameters: ($) =>
      parenthesize(
        sep0(",", $.module_parameter)
      ),

    module_parameter: ($) =>
      seq(
        field("name", choice($._module_name, alias("_", $.module_name))),
        $._module_typed,
      ),

    _module_expression: ($) =>
      choice(
        $._simple_module_expression,
        $.module_path,
        // $.structure,
        // $.functor,
        $.module_application,
      ),

    module_application: ($) =>
      seq(
        field("functor", $._module_expression),
        choice(field("argument", $._simple_module_expression), seq("(", ")")),
      ),

    module_application: ($) =>
      seq(
        field("functor", $._module_expression),
        "(",
        sep0(
          ",",
          field("argument", $._module_expression),
        ),
        ")"
      ),

    _simple_module_expression: ($) =>
      choice(
        $.block,
        $.parenthesized_module_expression,
      ),

    parenthesized_module_expression: ($) => parenthesize($._module_expression),

    mutable_record_update: ($) =>
      seq($.field_get_expression, "=", $.expression, $.semicolon),

    value_specification: ($) =>
      seq(
        "let",
        alias($._identifier, $.value_name),
        ":",
        choice(
          seq(
            repeat1($.type_variable),
            ".",
            $._type
          ),
          $._type
        ),
        $.semicolon,
      ),

    let_binding: ($) =>
      seq(
        $._let_binding_0,
        repeat($._let_and_binding),
        $.semicolon,
      ),

    let_operator: ($) => choice(
      alias(token(seq("let", /[$&*+\-/<=>@^|]/, repeat(OP_CHAR))), $.main),
      seq(
        alias(token(seq("let", "%")), $.main),
        alias(token(/(\\#)?[a-zA-Z_][a-zA-Z\.0-9_']*/), $.attribute_id),
      )
    ),

    let_and_operator: ($) => alias(token(seq("and", /[$&*+\-/<=>@^|]/, repeat(OP_CHAR))), $.main),

    _let_binding_0: ($) =>
      seq(
        choice("let", $.let_operator),
        optional("rec"),
        field("pattern", $._pattern),
        optional(seq(
          ":",
          optional(seq(
            choice(repeat1($.type_variable), alias($._abstract_type, $.abstract_type)),
            "."
          )),
          $._type
        )),
        "=",
        choice($.expression, $.block),
      ),

    _let_and_binding: ($) =>
      seq(
        choice("and", $.let_and_operator),
        field("pattern", $._pattern),
        optional(seq(
          ":",
          optional(seq(
            choice(repeat1($.type_variable), alias($._abstract_type, $.abstract_type)),
            "."
          )),
          $._type
        )),
        "=",
        choice($.expression, $.block),
      ),

    record_destructure: ($) =>
      seq("{", commaSep1($.record_destructure_field), "}"),
    record_destructure_field: ($) => $._value_name,

    record_pattern: ($) => seq("(", commaAtLeast1($._value_name), ")"),

    expression: ($) =>
      choice($._expression, seq("(", $.expression, ":", $._type, ")")),

    _expression: ($) =>
      choice(
        $._simple_expression,
        $.application_expression,
        $.infix_expression,
        $.sign_expression,
        // $.set_expression,
        $.if_expression,
        $.ternary_expression,
        // $.while_expression,
        // $.for_expression,
        $.switch_expression,
        $.function_expression,
        // $.fun_expression,
        $.try_expression,
        // $.let_expression,
        // $.assert_expression,
        // $.lazy_expression,
        // $.let_module_expression,
        $.paren_open_expression,
        // $.let_open_expression,
        // $.let_exception_expression
        $.paren_expression,

        // Reason Only
        $.unpack,

        // JSX
        $._jsx_element,
      ),

    paren_open_expression: ($) =>
      seq($.module_path, ".", "(", choice($.expression, $.block), ")"),

    paren_expression: ($) =>
      seq("(", $.expression, ")"),

    _simple_expression: ($) =>
      choice(
        $.value_path,
        $._constant,
        // $.typed_expression,
        $.constructor_path,
        $.tag,
        $.list_expression,
        $.array_expression,
        $.product_expression,
        $.record_expression,
        $.prefix_expression,
        // $.hash_expression,
        $.field_get_expression,
        $.array_get_expression,
        // $.string_get_expression,
        // $.bigarray_get_expression,
        // $.coercion_expression,
        // $.local_open_expression,
        $.package_expression,
        // $.new_expression,
        // $.object_copy_expression,
        // $.method_invocation,
        // $.object_expression,
        // $.parenthesized_expression,
        // $.ocamlyacc_value,
        // $._extension
      ),

    package_expression: ($) =>
      parenthesize(
        seq(
          "module",
          // optional($._attribute),
          $._module_expression,
          optional($._module_typed),
        ),
      ),

    grouped_expression: ($) => seq("(", $.expression, ")"),
    unpack: ($) => prec.left(PREC.prefix, seq("...", $._simple_expression)),

    switch_expression: ($) =>
      seq("switch", "(", $.expression, ")", "{", repeat($._switch_case), "}"),

    try_expression: ($) =>
      seq("try", "(", $.expression, ")", "{", repeat($._switch_case), "}"),

    _switch_case: ($) => seq("|", $._pattern, "=>", $.expression),

    _simple_pattern: ($) =>
      choice(
        $._value_pattern,
        $._signed_constant,
        // $.typed_pattern,
        $.constructor_path,
        $.tag,
        // $.polymorphic_variant_pattern,
        $.record_destructure,
        // $.record_pattern,
        // $.list_pattern,
        // $.array_pattern,
        // $.local_open_pattern,
        // $.package_pattern,
        // $.parenthesized_pattern,
        // $._extension
      ),

    _simple_value_pattern: ($) => alias($._identifier, $.value_pattern),

    _value_pattern: ($) =>
      choice($._simple_value_pattern /* , $.parenthesized_operator */),

    _pattern: ($) =>
      choice(
        $._simple_pattern,
        $.alias_pattern,
        // $.or_pattern,
        $.constructor_pattern,
        // $.tag_pattern,
        $.tuple_pattern,
        // $.cons_pattern,
        // $.range_pattern,
        // $.lazy_pattern,
        // $.exception_pattern
      ),

    tuple_pattern: ($) =>
      prec.left(PREC.prod, seq("(", $._pattern, ",", $._pattern, ")")),

    alias_pattern: ($) =>
      prec.left(PREC.match, seq($._pattern, "as", $._value_pattern)),

    // list_concat: ($) =>
    //   prec.left(PREC.concat, seq($.expression, "@", $.expression)),

    // Ocaml Overrides of basic types
    list_expression: ($) => seq("[", commaSep0($.expression), "]"),
    array_expression: ($) => seq("[|", commaSep0($.expression), "|]"),
    product_expression: ($) => seq("(", commaAtLeast1($.expression), ")"),

    // Built In Types
    array_get_expression: ($) =>
      prec.left(PREC.index, seq($.expression, "[", $.expression, "]")),

    record_expression: ($) =>
      seq(
        "{",
        optional(seq($.unpack, ",")),
        sep1(",", $.field_expression),
        optional(","),
        "}",
      ),

    field_expression: ($) =>
      prec.left(
        PREC.seq,
        seq(
          field("name", $.field_path),
          optional(seq(":", field("body", $._expression))),
        ),
      ),

    // record: ($) =>
    //   seq(
    //     "{",
    //     optional(seq($.unpack, optional(","))),
    //     commaSep0($.record_field),
    //     "}",
    //   ),
    // record_field: ($) => seq($.identifier, ":", $.expression),

    function_expression: ($) =>
      prec.right(
        PREC.app,
        seq(
          choice(seq("(", commaSep0($._parameter), ")"), $._parameter),
          optional(seq(":", $._type)),
          "=>",
          choice($.expression, $.block),
        ),
      ),

    // NOTE: Had more stuff in ocaml
    // choice(
    // alias($._parenthesized_abstract_type, $.abstract_type),
    // ),
    _parameter: ($) => $.parameter,

    parameter: ($) =>
      prec.right(
        PREC.prod,
        choice(
          $._abstract_type,
          seq($._identifier, optional($._typed)),
          seq("~", $._identifier, optional($._typed)),
          seq(
            "~",
            $._identifier,
            optional($._typed),
            "=",
            choice($.expression, "?"),
          ),
          // seq(
          //   choice('~', '?'),
          //   field('pattern', $._simple_value_pattern)
          // ),
          // seq(
          //   $._label,
          //   token.immediate(':'),
          //   field('pattern', $._simple_pattern)
          // ),
          // seq(
          //   choice('~', '?'),
          //   '(',
          //   field('pattern', $._simple_value_pattern),
          //   optional($._typed),
          //   optional(seq('=', $._sequence_expression)),
          //   ')'
          // ),
          // seq(
          //   $._label,
          //   token.immediate(':'),
          //   '(',
          //   field('pattern', $._pattern),
          //   optional($._typed),
          //   seq('=', $._sequence_expression),
          //   ')'
          // )
        ),
      ),

    // labeled_argument: ($) =>
    //   choice(
    //     seq("~", $._identifier, optional(seq(":", $.type_annotation))),
    //     seq(
    //       "~",
    //       $._identifier,
    //       optional(seq(":", $.type_annotation)),
    //       "=",
    //       choice($.expression, "?")
    //     )
    //   ),

    // _simple_expression: ($) => choice($.identifier),
    // choice(
    //   $.value_path,
    // $._constant,
    //   $.typed_expression,
    //   $.constructor_path,
    //   $.tag,
    //   $.list_expression,
    //   $.array_expression,
    //   $.record_expression,
    //   $.prefix_expression,
    //   $.hash_expression,
    //   $.field_get_expression,
    //   $.array_get_expression,
    //   $.string_get_expression,
    //   $.bigarray_get_expression,
    //   $.coercion_expression,
    //   $.local_open_expression,
    //   $.package_expression,
    //   $.new_expression,
    //   $.object_copy_expression,
    //   $.method_invocation,
    //   $.object_expression,
    //   $.parenthesized_expression,
    //   $.ocamlyacc_value,
    //   $._extension
    // ),

    // argument: ($) =>
    //   prec.left(
    //     1,
    //     choice(
    //       seq($._identifier, optional(seq(":", $.type_annotation))),
    //     )
    //   ),
    _argument: ($) => choice($.expression, $.block, $.labeled_argument),

    application_expression: ($) =>
      prec.left(
        PREC.app,
        seq(field("function", $.expression), "(", commaSep0($._argument), ")"),
      ),

    _label: ($) => seq("~", $._label_name),
    labeled_argument: ($) =>
      choice(
        $._label,
        // let print = (~prefix: option(string)=?, text) => text;
        seq("~", $._label_name, $._typed, "=", choice($.expression, "?")),
        seq($._label, token.immediate("="), $._simple_expression),
      ),

    variant_expression: ($) =>
      prec.right(
        choice(
          $.variant_identifier,
          seq($.variant_identifier, "(", commaSep1($.expression), ")"),
        ),
      ),

    variant_identifier: ($) => $._capitalized_identifier,

    if_expression: ($) =>
      seq(
        "if",
        "(",
        $.expression,
        ")",
        $.block,
        optional(seq("else", $.block)),
      ),

    block: ($) => prec.right(PREC.block, seq("{", repeat($._statement), "}")),

    signature_block: ($) => prec.right(PREC.signature_block, seq("{", repeat($._signature_statement), "}")),

    ternary_expression: ($) =>
      prec.left(
        PREC.and,
        seq($.expression, "?", $.expression, ":", $.expression),
      ),

    str_operation: ($) => prec.left(1, seq($.expression, "++", $.expression)),

    _bool_operations: ($) =>
      choice(
        $.not_operation,
        $.bool_compare,
        $.bool_operation,
        $.reference_equality,
        $.structural_equality,
      ),

    not_operation: ($) => seq("!", $.expression),

    bool_compare: ($) =>
      prec.left(
        1,
        seq($.expression, choice("<", ">", "<=", ">="), $.expression),
      ),

    bool_operation: ($) =>
      prec.left(2, seq($.expression, choice("&&", "||"), $.expression)),

    reference_equality: ($) =>
      prec.left(3, seq($.expression, choice("===", "!=="), $.expression)),

    structural_equality: ($) =>
      prec.left(3, seq($.expression, choice("==", "!="), $.expression)),

    // type_binding: ($) =>
    //   seq("type", $.type_declaration, "=", $.type_annotation, ";"),

    type_definition: ($) =>
      seq(
        "type",
        // optional($._attribute),
        optional("nonrec"),
        $.type_binding,
        $.semicolon,
      ),

    _type: ($) =>
      choice(
        $._simple_type,
        $.tuple_type,
        $.function_type,
        // $.aliased_type,
        $.type_nested
      ),

    type_variable: ($) =>
      token(seq('\'', /(\\#)?[a-z_][a-zA-Z0-9_]*/)),

    _simple_type: ($) =>
      choice(
        $.type_variable,
        $.type_constructor_path,
      ),

    type_nested: ($) =>
      prec.right(PREC.app, seq($._type, "(", commaSep1($._type), ")")),

    type_binding: ($) =>
      seq(
        optional($._type_params),
        choice($._type_binding, $._extensible_type_binding),
        repeat($.item_attribute),
      ),

    _type_identifier: ($) =>
      alias(choice($._identifier, seq("'", $._identifier)), $.type_constructor),

    _type_constructor: ($) =>
      prec.left(
        PREC.app,
        seq(
          $._type_identifier,
          optional(seq("(", commaSep1($._type_identifier), ")")),
        ),
      ),

    _type_binding: ($) =>
      seq(
        field("name", $._type_constructor),
        optional($._type_equation),
        optional(
          seq(
            "=",
            optional("private"),
            field(
              "body",
              choice($.variant_declaration, $.record_declaration, ".."),
            ),
          ),
        ),
        repeat($.type_constraint),
      ),

    function_type: ($) =>
      prec.right(PREC.match, seq(
        prec.right(PREC.match, choice(
          seq(
            "(",
            sep1(",", $._type),
            ")",
          ),
          $._simple_type
        )),
        "=>",
        $._type
      )),

    record_declaration: ($) =>
      seq("{", sep1(",", $.field_declaration), optional(","), "}"),

    // typed_label: ($) =>
    //   prec.left(PREC.seq, seq("~", $._label_name, ":", $._type)),

    _extensible_type_binding: ($) =>
      seq(
        field("name", $.type_constructor_path),
        seq("+=", optional("private"), field("body", $.variant_declaration)),
      ),

    constructor_declaration: ($) =>
      seq(
        choice(
          $._constructor_name,
          // alias(
          //   choice(seq("[", "]"), seq("(", ")"), "true", "false"),
          //   $.constructor_name,
          // ),
        ),
        optional(
          choice(
            seq("(", commaSep1($._constructor_argument), ")"),
            // seq(
            //   ":",
            //   optional(seq(repeat1($.type_variable), ".")),
            //   optional(seq($._constructor_argument, "->")),
            //   $._simple_type,
            // ),
            // seq("=", $.constructor_path),
          ),
        ),
      ),

    _constructor_name: ($) =>
      alias($._capitalized_identifier, $.constructor_name),

    // type_declaration: ($) => choice($.type_identifier, $.type_nested),
    // type_variant: ($) => repeat1(seq("|", $.type_variant_constructor)),
    //   prec.right(
    //     PREC.app,
    //     choice(
    //       $.type_variant_identifier,
    //       seq(
    //         $.type_variant_identifier,
    //         "(",
    //         commaSep1($.type_annotation),
    //         ")",
    //       ),
    //     ),
    //   ),
    // type_variant_identifier: ($) => /[A-Z][a-zA-Z0-9_]*/,

    // OCAML: tuple_type: ($) => prec(PREC.prod, seq($._tuple_type, "*", $._simple_type)),
    tuple_type: ($) => prec(PREC.prod, seq("(", commaSep1($._type), ")")),

    identifier: ($) => $._identifier,

    // Copied from JS
    // http://stackoverflow.com/questions/13014947/regex-to-match-a-c-style-multiline-comment/36328890#36328890
    comment: ($) =>
      choice(
        token(
          choice(seq("//", /.*/), seq("/*", /[^*]*\*+([^/*][^*]*\*+)*/, "/")),
        ),
      ),

    semicolon: ($) => choice(";", $._automaticsemicolon),

    // JSX {{{
    _jsx_element: ($) => choice($.jsx_element, $.jsx_self_closing_element),

    jsx_element: ($) =>
      seq(
        field("open_tag", $.jsx_opening_element),
        repeat($._jsx_child),
        field("close_tag", $.jsx_closing_element),
      ),

    _jsx_child: ($) =>
      choice(
        $.html_character_reference,
        $._jsx_element,
        $.jsx_expression,
        $.unpack,
      ),

    jsx_opening_element: ($) =>
      prec.dynamic(
        -1,
        seq(
          "<",
          optional(
            seq(
              field("name", $._jsx_element_name),
              repeat(field("attribute", $._jsx_attribute)),
            ),
          ),
          ">",
        ),
      ),

    jsx_closing_element: ($) =>
      seq("</", optional(field("name", $._jsx_element_name)), ">"),

    jsx_self_closing_element: ($) =>
      seq(
        "<",
        field("name", $._jsx_element_name),
        repeat(field("attribute", $._jsx_attribute)),
        "/>",
      ),

    _jsx_attribute: ($) => choice($.jsx_attribute, $.jsx_expression),
    _jsx_attribute_name: ($) => alias($._jsx_identifier, $.property_identifier),

    jsx_expression: ($) =>
      prec.left(
        PREC.app,
        choice(seq("{", optional($.expression), "}"), $._value_name, $.tag),
      ),

    jsx_attribute: ($) =>
      seq(
        $._jsx_attribute_name,
        optional(seq("=", optional("?"), $._jsx_attribute_value)),
      ),

    // An entity can be named, numeric (decimal), or numeric (hexadecimal). The
    // longest entity name is 29 characters long, and the HTML spec says that
    // no more will ever be added.
    html_character_reference: (_) =>
      /&(#([xX][0-9a-fA-F]{1,6}|[0-9]{1,5})|[A-Za-z]{1,30});/,

    jsx_identifier: (_) =>
      prec.right(/[a-zA-Z_$][a-zA-Z\d_$]*-[a-zA-Z\d_$\-]*/),

    _jsx_identifier: ($) =>
      alias(
        choice($.jsx_identifier, $._identifier, $._capitalized_identifier),
        $.identifier,
      ),

    _jsx_element_name: ($) =>
      choice(
        path($.module_path, $._jsx_identifier)
        // alias($.nested_identifier, $.member_expression),
      ),

    _jsx_attribute_value: ($) =>
      choice(
        /* alias($._jsx_string, $.string) ,*/
        $.jsx_expression,
        $._jsx_element,
        $.string,
        $.number,
      ),

    // }}}
  },
});

function commaSep0(rule, no_trailing) {
  return no_trailing
    ? optional(seq(rule, repeat(seq(",", rule))))
    : optional(seq(rule, repeat(seq(",", rule)), optional(",")));
}

function commaSep1(rule) {
  return seq(rule, repeat(seq(",", rule)), optional(","));
}

function commaAtLeast1(rule) {
  return seq(rule, repeat1(seq(",", rule)), optional(","));
}

function parenthesize(rule) {
  return seq("(", rule, ")");
}

function path(prefix, final) {
  return choice(final, seq(prefix, ".", final));
}

function sep(delimiter, rule) {
  return repeat(seq(delimiter, rule));
}

function sep1(delimiter, rule) {
  return seq(rule, repeat(seq(delimiter, rule)));
}

function sep0(delimiter, rule) {
  return optional(sep1(delimiter, rule));
}
