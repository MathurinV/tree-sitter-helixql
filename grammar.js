/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

/**
 * Tree-sitter grammar for HelixQL - the query language for HelixDB
 */

module.exports = grammar({
  name: 'helixql',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // Entry point
    source_file: $ => repeat($._definition),

    _definition: $ => choice(
      $.query_definition,
      $.node_definition,
      $.edge_definition,
      $.vector_definition,
      $.schema_version_block,
    ),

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
    
    node_definition: $ => seq(
      'N',
      '::',
      field('name', $.identifier),
      '{',
      optional($.property_list),
      '}'
    ),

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

    vector_definition: $ => seq(
      'V',
      '::',
      field('name', $.identifier),
      '{',
      optional($.property_list),
      '}'
    ),

    schema_version_block: $ => seq(
      'schema',
      '::',
      field('version', $.integer),
      '{',
      repeat($._definition),
      '}'
    ),

    property_list: $ => commaSep1($.property),

    property: $ => seq(
      optional('INDEX'),
      field('name', $.identifier),
      ':',
      field('type', $.type),
      optional($.default_value),
    ),

    default_value: $ => seq(
      'DEFAULT',
      choice('NOW', $._expression),
    ),

    // ========== QUERY DEFINITIONS ==========

    query_definition: $ => seq(
      'QUERY',
      field('name', $.identifier),
      '(',
      optional($.parameter_list),
      ')',
      '=>',
      field('body', $.query_body),
    ),

    parameter_list: $ => commaSep1($.parameter),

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
    ),

    assignment_statement: $ => seq(
      field('variable', $.identifier),
      '<-',
      field('value', $._expression),
    ),

    return_statement: $ => seq(
      'RETURN',
      $._expression,
    ),

    // ========== EXPRESSIONS ==========

    _expression: $ => choice(
      $.binary_expression,
      $.unary_expression,
      $._primary_expression,
    ),

    _primary_expression: $ => choice(
      $.identifier,
      $.literal,
      $.call_expression,
      $.type_expression,
      $.member_expression,
      $.object_literal,
      $.array_literal,
      $.parenthesized_expression,
      $.underscore_expression,
    ),

    parenthesized_expression: $ => seq('(', $._expression, ')'),

    // N<Type>(args) or AddN<Type>({...})
    type_expression: $ => seq(
      field('operator', $.type_operator),
      '<',
      field('type', $.identifier),
      '>',
      optional(field('arguments', $.arguments)),
    ),

    type_operator: $ => choice(
      'N', 'E', 'V',
      'AddN', 'AddE', 'AddV',
      'SearchV',
      'Out', 'In', 'Both',
    ),

    // Function call: Embed(query), Count(), etc.
    call_expression: $ => seq(
      field('function', $.identifier),
      field('arguments', $.arguments),
    ),

    arguments: $ => seq('(', optional(commaSep1($._argument)), ')'),

    _argument: $ => choice(
      $._expression,
      $.named_argument,
    ),

    named_argument: $ => seq(
      field('name', $.identifier),
      ':',
      field('value', $._expression),
    ),

    // Method chaining: expr::Method<Type>(args)::Method2()
    member_expression: $ => prec.left(1, seq(
      field('object', $._primary_expression),
      repeat1($.member_access),
    )),

    member_access: $ => seq(
      '::',
      choice(
        $.method_invocation,
        $.where_clause,
        $.property_access,
      ),
    ),

    method_invocation: $ => prec.right(seq(
      field('method', $.identifier),
      optional(seq('<', field('type_arg', $.identifier), '>')),
      optional(field('arguments', $.arguments)),
    )),

    where_clause: $ => seq(
      'WHERE',
      '(',
      field('condition', $._expression),
      ')',
    ),

    // _::{field}::{field2}::GTE(value)
    underscore_expression: $ => prec.left(seq(
      '_',
      repeat1($.property_access),
      optional(seq('::', $.method_invocation)),
    )),

    property_access: $ => seq(
      '::',
      '{',
      field('property', $.identifier),
      '}',
    ),

    // Binary expressions with precedence
    binary_expression: $ => choice(
      prec.left(1, seq($._expression, 'OR', $._expression)),
      prec.left(1, seq($._expression, '||', $._expression)),
      prec.left(2, seq($._expression, 'AND', $._expression)),
      prec.left(2, seq($._expression, '&&', $._expression)),
      prec.left(3, seq($._expression, '==', $._expression)),
      prec.left(3, seq($._expression, '!=', $._expression)),
      prec.left(3, seq($._expression, 'EQ', $._expression)),
      prec.left(3, seq($._expression, 'NEQ', $._expression)),
      prec.left(4, seq($._expression, '<', $._expression)),
      prec.left(4, seq($._expression, '<=', $._expression)),
      prec.left(4, seq($._expression, '>', $._expression)),
      prec.left(4, seq($._expression, '>=', $._expression)),
      prec.left(4, seq($._expression, 'LT', $._expression)),
      prec.left(4, seq($._expression, 'LTE', $._expression)),
      prec.left(4, seq($._expression, 'GT', $._expression)),
      prec.left(4, seq($._expression, 'GTE', $._expression)),
      prec.left(5, seq($._expression, '+', $._expression)),
      prec.left(5, seq($._expression, '-', $._expression)),
      prec.left(6, seq($._expression, '*', $._expression)),
      prec.left(6, seq($._expression, '/', $._expression)),
      prec.left(6, seq($._expression, '%', $._expression)),
    ),

    unary_expression: $ => prec.right(7, seq(
      choice('!', '-', 'NOT'),
      $._expression,
    )),

    // Object literal: { key: value, ... }
    object_literal: $ => seq(
      '{',
      optional(commaSep1($.object_property)),
      '}'
    ),

    object_property: $ => seq(
      field('key', $.identifier),
      ':',
      field('value', $._expression),
    ),

    // Array literal: [elem, ...]
    array_literal: $ => seq(
      '[',
      optional(commaSep1($._expression)),
      ']'
    ),

    // ========== TYPES ==========

    type: $ => choice(
      $.primitive_type,
      $.array_type,
      $.identifier,
    ),

    primitive_type: $ => choice(
      'String', 'I32', 'I64', 'U32', 'U64',
      'F32', 'F64', 'Boolean', 'Date', 'ID', 'Vector',
    ),

    array_type: $ => seq('[', $.type, ']'),

    // ========== LITERALS ==========

    literal: $ => choice(
      $.string,
      $.number,
      $.boolean,
      $.null,
    ),

    string: $ => choice(
      seq('"', optional(alias(/[^"\\]*/, $.string_content)), '"'),
      seq("'", optional(alias(/[^'\\]*/, $.string_content)), "'"),
    ),

    number: $ => choice(
      $.float,
      $.integer,
    ),

    integer: $ => /\d+/,
    float: $ => /\d+\.\d+/,

    boolean: $ => choice('true', 'false'),
    null: $ => 'null',

    identifier: $ => /[a-zA-Z_][a-zA-Z0-9_]*/,
  }
});

// Helper function for comma-separated lists
function commaSep1(rule) {
  return seq(rule, repeat(seq(',', rule)), optional(','));
}
