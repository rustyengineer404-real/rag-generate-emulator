const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
  'should', 'may', 'might', 'must', 'shall', 'can', 'need', 'dare',
  'ought', 'used', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by',
  'from', 'as', 'into', 'through', 'during', 'before', 'after', 'above',
  'below', 'between', 'under', 'again', 'further', 'then', 'once', 'here',
  'there', 'when', 'where', 'why', 'how', 'all', 'each', 'few', 'more',
  'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own',
  'same', 'so', 'than', 'too', 'very', 'just', 'and', 'but', 'if', 'or',
  'because', 'until', 'while', 'what', 'which', 'who', 'whom', 'this',
  'that', 'these', 'those', 'am', 'it', 'its', 'they', 'them', 'their',
  'we', 'our', 'you', 'your', 'he', 'she', 'his', 'her', 'my', 'me',
  'i', 'show', 'tell', 'give', 'list', 'get', 'find', 'many', 'much',
  'total', 'amount', 'spent', 'spend', 'money', 'customer', 'customers',
  'user', 'users', 'order', 'orders', 'product', 'products', 'category',
  'categories', 'item', 'items', 'purchased', 'purchase', 'placed', 'never',
  'most', 'each', 'how', 'who', 'which',
]);

export class SchemaRetriever {
  chunkSchema(schema) {
    return schema.tables.map((table) => ({
      id: table.name,
      tableName: table.name,
      text: this.tableToText(table),
      table,
    }));
  }

  tableToText(table) {
    const lines = [`Table: ${table.name}`];

    for (const col of table.columns) {
      const tags = [];
      if (col.primaryKey) tags.push('PK');
      if (col.foreignKey) tags.push(`FK->${col.references.table}.${col.references.column}`);
      if (col.unique) tags.push('UNIQUE');
      lines.push(`- ${col.name}: ${col.type}${tags.length ? ` (${tags.join(', ')})` : ''}`);
    }

    if (table.relationships.length > 0) {
      lines.push('Relationships:');
      for (const rel of table.relationships) {
        lines.push(`- ${table.name}.${rel.column} -> ${rel.referencedTable}.${rel.referencedColumn}`);
      }
    }

    return lines.join('\n');
  }

  tokenize(text) {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9_\s]/g, ' ')
      .split(/\s+/)
      .filter((word) => word.length > 1 && !STOP_WORDS.has(word));
  }

  scoreChunk(chunk, tokens) {
    let score = 0;
    const tableName = chunk.tableName.toLowerCase();
    const tableSingular = tableName.endsWith('s') ? tableName.slice(0, -1) : tableName;
    const columnNames = chunk.table.columns.map((c) => c.name.toLowerCase());

    for (const token of tokens) {
      if (tableName === token || tableSingular === token) score += 10;
      if (tableName.includes(token) || token.includes(tableSingular)) score += 5;
      if (columnNames.some((col) => col === token || col.includes(token))) score += 3;

      if (chunk.text.toLowerCase().includes(token)) score += 1;
    }

    return score;
  }

  retrieve(schema, question, limit = 5) {
    const chunks = this.chunkSchema(schema);
    const tokens = this.tokenize(question);

    const scored = chunks
      .map((chunk) => ({ chunk, score: this.scoreChunk(chunk, tokens) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);

    let selected = scored.slice(0, limit).map((item) => item.chunk);

    if (selected.length === 0) {
      selected = chunks.slice(0, Math.min(limit, chunks.length));
    } else {
      const selectedNames = new Set(selected.map((c) => c.tableName));
      for (const item of scored) {
        for (const rel of item.chunk.table.relationships || []) {
          if (selected.length >= limit) break;
          if (!selectedNames.has(rel.referencedTable)) {
            const related = chunks.find((c) => c.tableName === rel.referencedTable);
            if (related) {
              selected.push(related);
              selectedNames.add(related.tableName);
            }
          }
        }
      }
    }

    return {
      chunks: selected,
      context: selected.map((c) => c.text).join('\n\n'),
      tableNames: selected.map((c) => c.tableName),
    };
  }
}

export const schemaRetriever = new SchemaRetriever();
