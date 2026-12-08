import { config } from '../config/index.js';

export class QueryExecutor {
  async execute(pool, sql, databaseName) {
    const connection = await pool.getConnection();

    try {
      await connection.query(`USE \`${databaseName.replace(/`/g, '``')}\``);
      await connection.query(`SET SESSION MAX_EXECUTION_TIME = ${config.query.timeoutMs}`);

      const [rows, fields] = await connection.query({
        sql,
        timeout: config.query.timeoutMs,
      });

      const limitedRows = Array.isArray(rows) ? rows.slice(0, config.query.maxRows) : rows;

      return {
        rows: limitedRows,
        rowCount: Array.isArray(limitedRows) ? limitedRows.length : 0,
        truncated: Array.isArray(rows) && rows.length > config.query.maxRows,
        fields: fields?.map((f) => f.name) || [],
      };
    } finally {
      connection.release();
    }
  }
}

export const queryExecutor = new QueryExecutor();
