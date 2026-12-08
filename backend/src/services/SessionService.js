import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config/index.js';
import { databaseConnectionService } from '../database/DatabaseConnectionService.js';
import { schemaReader } from '../schema/SchemaReader.js';
import { erdGenerator } from '../schema/ERDGenerator.js';

class SessionService {
  constructor() {
    this.sessions = new Map();
  }

  createSession() {
    const id = uuidv4();
    this.sessions.set(id, {
      id,
      connectionConfig: null,
      schema: null,
      erdMarkdown: null,
      connectedAt: null,
    });
    return id;
  }

  getSession(sessionId) {
    return this.sessions.get(sessionId) || null;
  }

  ensureSession(sessionId) {
    if (!sessionId || !this.sessions.has(sessionId)) {
      throw new Error('Invalid or expired session. Please connect to the database again.');
    }
    return this.sessions.get(sessionId);
  }

  async connect(sessionId, connectionConfig) {
    const session = sessionId ? this.getSession(sessionId) : null;
    const id = session ? sessionId : this.createSession();

    await databaseConnectionService.testConnection(connectionConfig);

    const connection = await databaseConnectionService.createConnection(connectionConfig);
    try {
      const schema = await schemaReader.readSchema(connection, connectionConfig.database);
      const erdMarkdown = erdGenerator.generate(schema);
      await this.saveErd(erdMarkdown);

      this.sessions.set(id, {
        id,
        connectionConfig,
        schema,
        erdMarkdown,
        connectedAt: new Date().toISOString(),
      });

      return {
        sessionId: id,
        database: connectionConfig.database,
        tables: schema.tables.map((t) => t.name),
        schema,
        erdMarkdown,
      };
    } finally {
      await connection.end();
    }
  }

  async refreshSchema(sessionId) {
    const session = this.ensureSession(sessionId);
    if (!session.connectionConfig) {
      throw new Error('No database connection configured for this session');
    }

    return this.connect(sessionId, session.connectionConfig);
  }

  getPool(sessionId) {
    const session = this.ensureSession(sessionId);
    return databaseConnectionService.getPool(session.connectionConfig);
  }

  getConnectionConfig(sessionId) {
    return this.ensureSession(sessionId).connectionConfig;
  }

  getSchema(sessionId) {
    return this.ensureSession(sessionId).schema;
  }

  getErd(sessionId) {
    return this.ensureSession(sessionId).erdMarkdown;
  }

  async saveErd(markdown) {
    const dir = path.resolve(config.generatedDir);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, 'ERD.md'), markdown, 'utf8');
  }
}

export const sessionService = new SessionService();
