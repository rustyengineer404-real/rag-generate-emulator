export class SchemaReader {
  async readSchema(connection, databaseName) {
    const [tables] = await connection.query(
      `SELECT TABLE_NAME AS name, TABLE_COMMENT AS comment
       FROM information_schema.tables
       WHERE table_schema = ? AND table_type = 'BASE TABLE'
       ORDER BY TABLE_NAME`,
      [databaseName],
    );

    const [columns] = await connection.query(
      `SELECT
         c.TABLE_NAME AS tableName,
         c.COLUMN_NAME AS name,
         c.DATA_TYPE AS dataType,
         c.COLUMN_TYPE AS columnType,
         c.IS_NULLABLE AS isNullable,
         c.COLUMN_DEFAULT AS defaultValue,
         c.COLUMN_KEY AS columnKey,
         c.EXTRA AS extra
       FROM information_schema.columns c
       WHERE c.table_schema = ?
       ORDER BY c.TABLE_NAME, c.ORDINAL_POSITION`,
      [databaseName],
    );

    const [constraints] = await connection.query(
      `SELECT
         tc.TABLE_NAME AS tableName,
         tc.CONSTRAINT_NAME AS constraintName,
         tc.CONSTRAINT_TYPE AS constraintType,
         kcu.COLUMN_NAME AS columnName,
         kcu.REFERENCED_TABLE_NAME AS referencedTable,
         kcu.REFERENCED_COLUMN_NAME AS referencedColumn
       FROM information_schema.table_constraints tc
       JOIN information_schema.key_column_usage kcu
         ON tc.CONSTRAINT_NAME = kcu.CONSTRAINT_NAME
        AND tc.TABLE_SCHEMA = kcu.TABLE_SCHEMA
        AND tc.TABLE_NAME = kcu.TABLE_NAME
       WHERE tc.table_schema = ?
       ORDER BY tc.TABLE_NAME, tc.CONSTRAINT_NAME, kcu.ORDINAL_POSITION`,
      [databaseName],
    );

    const [indexes] = await connection.query(
      `SELECT
         TABLE_NAME AS tableName,
         INDEX_NAME AS indexName,
         NON_UNIQUE AS nonUnique,
         GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) AS columns
       FROM information_schema.statistics
       WHERE table_schema = ?
       GROUP BY TABLE_NAME, INDEX_NAME, NON_UNIQUE
       ORDER BY TABLE_NAME, INDEX_NAME`,
      [databaseName],
    );

    const tableMap = new Map();

    for (const table of tables) {
      tableMap.set(table.name, {
        name: table.name,
        comment: table.comment || '',
        columns: [],
        indexes: [],
        relationships: [],
      });
    }

    for (const col of columns) {
      const table = tableMap.get(col.tableName);
      if (!table) continue;

      table.columns.push({
        name: col.name,
        type: col.columnType?.toUpperCase() || col.dataType?.toUpperCase(),
        dataType: col.dataType?.toUpperCase(),
        nullable: col.isNullable === 'YES',
        defaultValue: col.defaultValue,
        primaryKey: col.columnKey === 'PRI',
        unique: col.columnKey === 'UNI',
        autoIncrement: (col.extra || '').includes('auto_increment'),
        foreignKey: false,
        references: null,
      });
    }

    for (const constraint of constraints) {
      const table = tableMap.get(constraint.tableName);
      if (!table) continue;

      if (constraint.constraintType === 'FOREIGN KEY') {
        const column = table.columns.find((c) => c.name === constraint.columnName);
        if (column) {
          column.foreignKey = true;
          column.references = {
            table: constraint.referencedTable,
            column: constraint.referencedColumn,
          };
        }

        table.relationships.push({
          column: constraint.columnName,
          referencedTable: constraint.referencedTable,
          referencedColumn: constraint.referencedColumn,
          constraintName: constraint.constraintName,
        });
      }
    }

    for (const index of indexes) {
      const table = tableMap.get(index.tableName);
      if (!table) continue;

      table.indexes.push({
        name: index.indexName,
        unique: index.nonUnique === 0,
        columns: index.columns.split(','),
        primary: index.indexName === 'PRIMARY',
      });
    }

    return {
      database: databaseName,
      tables: Array.from(tableMap.values()),
    };
  }
}

export const schemaReader = new SchemaReader();
