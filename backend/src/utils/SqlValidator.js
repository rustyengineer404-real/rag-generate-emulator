import pkg from 'node-sql-parser';

const { Parser } = pkg;

const ALLOWED_TYPES = new Set(['select', 'with']);
const FORBIDDEN_KEYWORDS = [
  'insert', 'update', 'delete', 'drop', 'alter', 'create', 'truncate',
  'grant', 'revoke', 'replace', 'call', 'execute', 'load', 'rename',
  'lock', 'unlock', 'set', 'use',
];

export class SqlValidator {
  constructor() {
    this.parser = new Parser();
  }

  validate(sql, databaseName) {
    const trimmed = sql.trim();
    if (!trimmed) {
      throw new Error('SQL query is empty');
    }

    if (trimmed.includes(';')) {
      const parts = trimmed.split(';').map((p) => p.trim()).filter(Boolean);
      if (parts.length > 1) {
        throw new Error('Multiple SQL statements are not allowed');
      }
    }

    const normalized = trimmed.replace(/;\s*$/, '');
    const lower = normalized.toLowerCase();

    for (const keyword of FORBIDDEN_KEYWORDS) {
      const pattern = new RegExp(`\\b${keyword}\\b`, 'i');
      if (pattern.test(lower)) {
        throw new Error(`Forbidden SQL operation detected: ${keyword.toUpperCase()}`);
      }
    }

    const isShow = /^\s*show\b/i.test(normalized);
    const isDescribe = /^\s*(describe|desc)\b/i.test(normalized);
    const isExplain = /^\s*explain\b/i.test(normalized);

    if (isShow || isDescribe || isExplain) {
      return { sql: normalized, type: isShow ? 'show' : isDescribe ? 'describe' : 'explain' };
    }

    let ast;
    try {
      ast = this.parser.astify(normalized, { database: 'mysql' });
    } catch (err) {
      throw new Error(`Invalid SQL syntax: ${err.message}`);
    }

    const statements = Array.isArray(ast) ? ast : [ast];
    if (statements.length !== 1) {
      throw new Error('Only a single SQL statement is allowed');
    }

    const statement = statements[0];
    const type = statement.type?.toLowerCase();

    if (!ALLOWED_TYPES.has(type)) {
      throw new Error(`Only read-only queries are allowed (SELECT/WITH). Got: ${type || 'unknown'}`);
    }

    this.validateAstNodes(statement, databaseName);

    return { sql: normalized, type };
  }

  validateAstNodes(node, databaseName) {
    if (!node || typeof node !== 'object') return;

    const type = node.type?.toLowerCase();

    if (type && !ALLOWED_TYPES.has(type) && type !== 'column_ref' && type !== 'number' && type !== 'string' && type !== 'binary_expr' && type !== 'function' && type !== 'aggr_func' && type !== 'star' && type !== 'expr_list' && type !== 'case' && type !== 'when' && type !== 'else' && type !== 'cast' && type !== 'subquery' && type !== 'select' && type !== 'with' && type !== 'join' && type !== 'table' && type !== 'alias' && type !== 'order_by' && type !== 'group_by' && type !== 'limit' && type !== 'window_func') {
      if (FORBIDDEN_KEYWORDS.includes(type)) {
        throw new Error(`Forbidden SQL operation in AST: ${type.toUpperCase()}`);
      }
    }

    if (type === 'insert' || type === 'update' || type === 'delete' || type === 'drop' || type === 'alter' || type === 'create' || type === 'truncate') {
      throw new Error(`Forbidden SQL operation: ${type.toUpperCase()}`);
    }

    for (const value of Object.values(node)) {
      if (Array.isArray(value)) {
        value.forEach((child) => this.validateAstNodes(child, databaseName));
      } else if (value && typeof value === 'object') {
        this.validateAstNodes(value, databaseName);
      }
    }
  }
}

export const sqlValidator = new SqlValidator();
