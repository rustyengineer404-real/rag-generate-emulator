import { sessionService } from '../services/SessionService.js';

export async function connectDatabase(req, res) {
  try {
    const { host, port, database, username, password, sessionId } = req.body || {};

    const result = await sessionService.connect(sessionId, {
      host,
      port,
      database,
      username,
      password,
    });

    res.json({
      ok: true,
      sessionId: result.sessionId,
      database: result.database,
      tables: result.tables,
    });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
}

export async function getSchema(req, res) {
  try {
    const sessionId = req.headers['x-session-id'];
    const schema = sessionService.getSchema(sessionId);

    res.json({
      database: schema.database,
      tables: schema.tables.map((table) => ({
        name: table.name,
        columns: table.columns,
        relationships: table.relationships,
        indexes: table.indexes,
      })),
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function getErd(req, res) {
  try {
    const sessionId = req.headers['x-session-id'];
    const erd = sessionService.getErd(sessionId);
    res.type('text/markdown').send(erd);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function refreshSchema(req, res) {
  try {
    const sessionId = req.headers['x-session-id'];
    const result = await sessionService.refreshSchema(sessionId);

    res.json({
      ok: true,
      database: result.database,
      tables: result.tables,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function getSchemaTree(req, res) {
  try {
    const sessionId = req.headers['x-session-id'];
    const schema = sessionService.getSchema(sessionId);

    const tree = schema.tables.map((table) => ({
      name: table.name,
      columns: table.columns.map((col) => ({
        name: col.name,
        type: col.type,
        primaryKey: col.primaryKey,
        foreignKey: col.foreignKey,
        references: col.references,
      })),
      relationships: table.relationships,
    }));

    res.json({ database: schema.database, tree });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}
