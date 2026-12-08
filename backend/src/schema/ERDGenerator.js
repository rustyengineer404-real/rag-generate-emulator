export class ERDGenerator {
  generate(schema) {
    const lines = [
      '# Database ERD',
      '',
      `**Database:** \`${schema.database}\``,
      '',
      '## Overview',
      '',
      `This database contains ${schema.tables.length} table(s).`,
      '',
    ];

    for (const table of schema.tables) {
      lines.push(`## ${table.name}`);
      lines.push('');
      lines.push('| Column | Type | Nullable | Key | References |');
      lines.push('|---|---|---|---|---|');

      for (const col of table.columns) {
        const keys = [];
        if (col.primaryKey) keys.push('PRIMARY KEY');
        if (col.unique && !col.primaryKey) keys.push('UNIQUE');
        if (col.foreignKey) keys.push('FOREIGN KEY');

        const ref = col.references
          ? `${col.references.table}.${col.references.column}`
          : '';

        lines.push(
          `| ${col.name} | ${col.type} | ${col.nullable ? 'YES' : 'NO'} | ${keys.join(', ')} | ${ref} |`,
        );
      }

      if (table.indexes.length > 0) {
        lines.push('');
        lines.push('### Indexes');
        lines.push('');
        for (const idx of table.indexes) {
          const kind = idx.primary ? 'PRIMARY' : idx.unique ? 'UNIQUE' : 'INDEX';
          lines.push(`- **${idx.name}** (${kind}): ${idx.columns.join(', ')}`);
        }
      }

      if (table.relationships.length > 0) {
        lines.push('');
        lines.push('### Relationships');
        lines.push('');
        lines.push('```text');
        for (const rel of table.relationships) {
          lines.push(`${table.name}.${rel.column} → ${rel.referencedTable}.${rel.referencedColumn}`);
        }
        lines.push('```');
      }

      lines.push('');
      lines.push('---');
      lines.push('');
    }

    lines.push('## Relationship Summary');
    lines.push('');
    lines.push('```text');

    const summaryLines = this.buildRelationshipSummary(schema);
    if (summaryLines.length === 0) {
      lines.push('No foreign key relationships found.');
    } else {
      lines.push(...summaryLines);
    }

    lines.push('```');
    lines.push('');

    return lines.join('\n');
  }

  buildRelationshipSummary(schema) {
    const lines = [];
    const seen = new Set();

    for (const table of schema.tables) {
      for (const rel of table.relationships) {
        const key = `${table.name}.${rel.column}->${rel.referencedTable}.${rel.referencedColumn}`;
        if (seen.has(key)) continue;
        seen.add(key);

        lines.push(`${rel.referencedTable}.${rel.referencedColumn}`);
        lines.push('↓');
        lines.push(`${table.name}.${rel.column}`);
        lines.push('');
      }
    }

    return lines;
  }
}

export const erdGenerator = new ERDGenerator();
