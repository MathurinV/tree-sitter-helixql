/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

/**
 * Tree-sitter grammar for HelixQL - the query language for HelixDB
 * 
 * HelixQL is a strongly typed, compiled query language for graph and vector operations.
 * This grammar supports:
 * - Schema definitions (Nodes, Edges, Vectors)
 * - Query definitions with parameters and return statements
 * - Graph traversals and operations
 * - Vector operations (search, embedding)
 * - Type annotations
 */

module.exports = grammar({
  name: 'helixql',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // Entry point - a source file contains multiple definitions
    source_file: $ => repeat(choice(
      $.query_definition,
      $.node_definition,
      $.edge_definition,
      $.vector_definition,
      $.schema_version_block,
    )),

    // Comments
    comment: $ => choice(
      $.line_comment,
      $.block_comment,
    ),

    line_comment: $ => token(seq('//', /.*/)),
    
    block_comment: $ => token(seq(
      '/*',
      /[^*]*\*+([^/*][^*]*\*+)*/,
      '/'
    )),

    // ========== SCHEMA DEFINITIONS ==========
    
    // Node definition: N::TypeName { properties }
    node_definition: $ => seq(
      'N',
      '::',
      field('name', $.identifier),
      '{',
      optional($.property_list),
      '}'
    ),

    // Edge definition: E::TypeName { From: Type, To: Type, Properties: { ... } }
    edge_definition: $ => seq(
      'E',
      '::',
      field('name', $.identifier),
      '{',
      $.edge_body,
      '}'
    ),

    edge_body: $ => seq(
      'From',
      ':',
      $.identifier,
      ',',
      'To',
      ':',
      $.identifier,
      optional(seq(',', $.properties_block)),
    ),

    properties_block: $ => seq(
      'Properties',
      ':',
      '{',
      optional($.property_list),
      '}'
    ),

    // Vector definition: V::TypeName { properties }
    vector_definition: $ => seq(
      'V',
      '::',
      field('name', $.identifier),
      '{',
      optional($.property_list),
      '}'
    ),

    // Schema versioning: schema::1 { ... }
    schema_version_block: $ => seq(
      'schema',
      '::',
      field('version', $.integer),
      '{',
      repeat(choice(
        $.node_definition,
        $.edge_definition,
        $.vector_definition,
      )),
      '}'
    ),

    // Property list for schema definitions
    property_list: $ => seq(
      $.property,
      repeat(seq(',', $.property)),
      optional(','),
    ),

    property: $ => seq(
      optional('INDEX'),
      field('name', $.identifier),
      ':',
      field('type', $.type),
      optional($.default_value),
    ),

    default_value: $ => seq(
      'DEFAULT',
      choice(
        'NOW',
        $.expression,
      ),
    ),

    // ========== QUERY DEFINITIONS ==========

    // Query definition: QUERY Name(params) => body RETURN result
    query_definition: $ => seq(
      'QUERY',
      field('name', $.identifier),
      '(',
      optional($.parameter_list),
      ')',
      '=>',
      field('body', $.query_body),
    ),

    parameter_list: $ => seq(
      $.parameter,
      repeat(seq(',', $.parameter)),
      optional(','),
    ),

    parameter: $ => seq(
      field('name', $.identifier),
      ':',
      field('type', $.type),
    ),

    query_body: $ => seq(
      repeat($.statement),
      $.return_statement,
    ),

    statement: $ => choice(
      $.assignment_statement,
      $.expression_statement,
    ),

    assignment_statement: $ => seq(
      field('variable', $.identifier),
      '<-',
      field('value', $.expression),
    ),

    expression_statement: $ => $.expression,

    return_statement: $ => seq(
      'RETURN',
      $.expression,
    ),

    // ========== EXPRESSIONS ==========

    expression: $ => choice(
      $.primary_expression,
      $.method_chain,
      $.binary_expression,
      $.unary_expression,
      $.conditional_expression,
    ),

    primary_expression: $ => choice(
      $.identifier,
      $.literal,
      $.function_call,
      $.type_operation,
      $.object_literal,
      $.array_literal,
      $.property_access,
      $.parenthesized_expression,
    ),

    parenthesized_expression: $ => seq('(', $.expression, ')'),

    // Method chaining: expr::Method(args)::Method2(args)
    method_chain: $ => prec.left(2, seq(
      $.expression,
      repeat1($.method_call),
    )),

    method_call: $ => seq(
      '::',
      choice(
        // Method with arguments
        seq($.identifier, '(', optional($.argument_list), ')'),
        // Method without arguments (like property access)
        $.identifier,
        // Special underscore for current context
        seq('_', optional($.property_chain)),
        // WHERE clause
        seq('WHERE', '(', $.expression, ')'),
      ),
    ),

    property_chain: $ => repeat1(seq('::', '{', $.identifier, '}')),

    // Type operations: N<Type>, AddN<Type>, SearchV<Type>, etc.
    type_operation: $ => seq(
      $.operation_name,
      '<',
      $.type_reference,
      '>',
      optional(seq('(', optional($.argument_list), ')')),
    ),

    operation_name: $ => choice(
      'N',
      'E',
      'V',
      'AddN',
      'AddE',
      'AddV',
      'SearchV',
      'Out',
      'In',
      'Both',
    ),

    // Function calls: FunctionName(args)
    function_call: $ => seq(
      field('name', $.identifier),
      '(',
      optional($.argument_list),
      ')',
    ),

    argument_list: $ => seq(
      $.argument,
      repeat(seq(',', $.argument)),
      optional(','),
    ),

    argument: $ => choice(
      $.expression,
      $.named_argument,
    ),

    named_argument: $ => seq(
      $.identifier,
      ':',
      $.expression,
    ),

    // Binary expressions
    binary_expression: $ => choice(
      prec.left(1, seq($.expression, choice('||', 'OR'), $.expression)),
      prec.left(2, seq($.expression, choice('&&', 'AND'), $.expression)),
      prec.left(3, seq($.expression, choice('==', '!=', 'EQ', 'NEQ'), $.expression)),
      prec.left(4, seq($.expression, choice('<', '<=', '>', '>=', 'LT', 'LTE', 'GT', 'GTE'), $.expression)),
      prec.left(5, seq($.expression, choice('+', '-'), $.expression)),
      prec.left(6, seq($.expression, choice('*', '/', '%'), $.expression)),
    ),

    // Unary expressions
    unary_expression: $ => prec.right(7, seq(
      choice('!', '-', 'NOT'),
      $.expression,
    )),

    // Conditional expression: IF condition THEN expr ELSE expr
    conditional_expression: $ => seq(
      'IF',
      $.expression,
      'THEN',
      $.expression,
      optional(seq('ELSE', $.expression)),
    ),

    // Object literal: { key: value, ... }
    object_literal: $ => seq(
      '{',
      optional(seq(
        $.object_property,
        repeat(seq(',', $.object_property)),
        optional(','),
      )),
      '}'
    ),

    object_property: $ => seq(
      field('key', $.identifier),
      ':',
      field('value', $.expression),
    ),

    // Array literal: [elem, ...]
    array_literal: $ => seq(
      '[',
      optional(seq(
        $.expression,
        repeat(seq(',', $.expression)),
        optional(','),
      )),
      ']'
    ),

    // Property access: _::{property_name}
    property_access: $ => seq(
      '_',
      '::',
      '{',
      $.identifier,
      '}',
    ),

    // ========== TYPES ==========

    type: $ => choice(
      $.primitive_type,
      $.array_type,
      $.type_reference,
    ),

    primitive_type: $ => choice(
      'String',
      'I32',
      'I64',
      'U32',
      'U64',
      'F32',
      'F64',
      'Boolean',
      'Date',
      'ID',
      'Vector',
    ),

    array_type: $ => seq('[', $.type, ']'),

    type_reference: $ => $.identifier,

    // ========== LITERALS ==========

    literal: $ => choice(
      $.string,
      $.number,
      $.boolean,
      $.null,
    ),

    string: $ => choice(
      seq('"', optional($.string_content), '"'),
      seq("'", optional($.string_content_single), "'"),
    ),

    string_content: $ => repeat1(choice(
      /[^"\\]+/,
      $.escape_sequence,
    )),

    string_content_single: $ => repeat1(choice(
      /[^'\\]+/,
      $.escape_sequence,
    )),

    escape_sequence: $ => token.immediate(seq(
      '\\',
      choice(
        /[\\'"nrt0]/,
        /x[0-9a-fA-F]{2}/,
        /u\{[0-9a-fA-F]+\}/,
      )
    )),

    number: $ => choice(
      $.integer,
      $.float,
    ),

    integer: $ => /\d+/,

    float: $ => /\d+\.\d+/,

    boolean: $ => choice('true', 'false'),

    null: $ => 'null',

    // Identifier
    identifier: $ => /[a-zA-Z_][a-zA-Z0-9_]*/,
  }
});
