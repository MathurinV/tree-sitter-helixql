# tree-sitter-helixql

Tree-sitter grammar for [HelixQL](https://docs.helix-db.com/documentation/hql/hql), the query language for HelixDB.

## Overview

HelixQL is a strongly typed, compiled query language for HelixDB that combines graph and vector operations. This grammar provides parsing support for:

- **Schema Definitions**: Node (`N::`), Edge (`E::`), and Vector (`V::`) type definitions
- **Query Definitions**: `QUERY` blocks with parameters, body, and `RETURN` statements
- **Graph Traversals**: Node lookups, edge traversals (`Out`, `In`, `Both`)
- **Vector Operations**: `SearchV`, `AddV`, `Embed`
- **Type System**: Primitive types (`String`, `I32`, `U32`, `F64`, etc.) and custom types
- **Expressions**: Binary operations, method chaining, conditionals

## Installation

### For Zed Editor

This grammar is used by the [HelixQL Zed extension](https://github.com/your-username/helixql-zed).

### For Other Editors

```bash
npm install tree-sitter-helixql
```

## Usage

### Node.js

```javascript
const Parser = require('tree-sitter');
const HelixQL = require('tree-sitter-helixql');

const parser = new Parser();
parser.setLanguage(HelixQL);

const sourceCode = `
QUERY getUser(user_id: ID) =>
    user <- N<User>(user_id)
    RETURN user
`;

const tree = parser.parse(sourceCode);
console.log(tree.rootNode.toString());
```

## Syntax Examples

### Schema Definition

```helixql
// Node definition
N::User {
    INDEX name: String,
    age: U32,
    email: String,
    created_at: Date DEFAULT NOW
}

// Edge definition
E::Follows {
    From: User,
    To: User,
    Properties: {
        since: Date DEFAULT NOW
    }
}

// Vector definition
V::Document {
    content: String,
    created_at: Date DEFAULT NOW
}
```

### Query Examples

```helixql
// Simple node lookup
QUERY getUser(user_id: ID) =>
    user <- N<User>(user_id)
    RETURN user

// Create a node
QUERY createUser(name: String, age: U32, email: String) =>
    user <- AddN<User>({name: name, age: age, email: email})
    RETURN user

// Graph traversal
QUERY getUserFollowers(user_id: ID) =>
    followers <- N<User>(user_id)::In<Follows>::N<User>
    RETURN followers

// Vector search with embedding
QUERY searchDocuments(query: String, limit: I64) =>
    documents <- SearchV<Document>(Embed(query), limit)
    RETURN documents

// Filtered query
QUERY getRecentPosts(user_id: ID, cutoff: Date) =>
    posts <- N<User>(user_id)::Out<Created>::N<Post>
                ::WHERE(_::{created_at}::GTE(cutoff))
    RETURN posts
```

## Development

### Building

```bash
npm install
npm run generate
```

### Testing

```bash
npm test
```

### Generating Parser

```bash
npx tree-sitter generate
```

## File Types

- `.hx` - HelixQL files (queries and schemas)
- `schema.hx` - Schema definitions
- `queries.hx` - Query definitions

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License - see [LICENSE](LICENSE) for details.

## Related

- [HelixDB](https://github.com/HelixDB/helix-db) - The graph-vector database
- [HelixDB Documentation](https://docs.helix-db.com) - Official documentation
- [HelixQL Zed Extension](https://github.com/your-username/helixql-zed) - Zed editor extension
