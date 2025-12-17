; HelixQL Syntax Highlighting for Tree-sitter

; Keywords
[
  "QUERY"
  "RETURN"
  "DEFAULT"
  "NOW"
  "INDEX"
  "From"
  "To"
  "Properties"
  "IF"
  "THEN"
  "ELSE"
  "WHERE"
  "AND"
  "OR"
  "NOT"
] @keyword

; Schema definition keywords
(node_definition "N" @keyword.storage)
(edge_definition "E" @keyword.storage)
(vector_definition "V" @keyword.storage)
(schema_version_block "schema" @keyword.storage)

; Operators
[
  "=>"
  "<-"
  "::"
  ":"
  "="
  "+"
  "-"
  "*"
  "/"
  "%"
  ">"
  "<"
  ">="
  "<="
  "=="
  "!="
  "&&"
  "||"
  "!"
] @operator

; Comparison function keywords
[
  "EQ"
  "NEQ"
  "LT"
  "LTE"
  "GT"
  "GTE"
] @function.builtin

; Type operation names
(operation_name) @function.builtin

; Function calls
(function_call
  name: (identifier) @function)

; Type names
(primitive_type) @type.builtin

; Type references
(type_reference) @type

; Query name
(query_definition
  name: (identifier) @function)

; Schema type definitions
(node_definition
  name: (identifier) @type)

(edge_definition
  name: (identifier) @type)

(vector_definition
  name: (identifier) @type)

; Property names in schema
(property
  name: (identifier) @property)

; Object property keys
(object_property
  key: (identifier) @property)

; Parameter names
(parameter
  name: (identifier) @variable.parameter)

; Variables
(assignment_statement
  variable: (identifier) @variable)

(identifier) @variable

; Strings
(string) @string
(string_content) @string
(string_content_single) @string
(escape_sequence) @string.escape

; Numbers
(integer) @number
(float) @number

; Booleans
(boolean) @boolean

; Null
(null) @constant.builtin

; Comments
(line_comment) @comment
(block_comment) @comment

; Punctuation - brackets
[
  "("
  ")"
] @punctuation.bracket

[
  "{"
  "}"
] @punctuation.bracket

[
  "["
  "]"
] @punctuation.bracket

[
  "<"
  ">"
] @punctuation.bracket

; Punctuation - delimiters
[
  ","
] @punctuation.delimiter

; Property access underscore
(property_access "_" @variable.special)
