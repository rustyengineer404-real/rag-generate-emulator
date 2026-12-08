import mysql from 'mysql2/promise';

const pools = new Map();

function poolKey(config) {
  return `${config.host}:${config.port}:${config.database}:${config.username}`;
}

export class DatabaseConnectionService {
  async testConnection(connectionConfig) {
    const connection = await this.createConnection(connectionConfig);
    try {
      await connection.ping();
      return { ok: true };
    } finally {
      await connection.end();
    }
  }

  async createConnection(connectionConfig) {
    const { host, port, database, username, password } = connectionConfig;

    if (!host || !database || !username) {
      throw new Error('Host, database, and username are required');
    }

    return mysql.createConnection({
      host,
      port: Number(port) || 3306,
      database,
      user: username,
      password: password || '',
      multipleStatements: false,
    });
  }

  getPool(connectionConfig) {
    const key = poolKey(connectionConfig);
    if (!pools.has(key)) {
      const { host, port, database, username, password } = connectionConfig;
      pools.set(
        key,
        mysql.createPool({
          host,
          port: Number(port) || 3306,
          database,
          user: username,
          password: password || '',
          waitForConnections: true,
          connectionLimit: 5,
          multipleStatements: false,
        }),
      );
    }
    return pools.get(key);
  }

  async closePool(connectionConfig) {
    const key = poolKey(connectionConfig);
    const pool = pools.get(key);
    if (pool) {
      await pool.end();
      pools.delete(key);
    }
  }
}

export const databaseConnectionService = new DatabaseConnectionService();
