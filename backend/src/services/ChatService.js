import { schemaRetriever } from '../schema/SchemaRetriever.js';
import { sqlGenerator } from '../ai/SqlGenerator.js';
import { sqlValidator } from '../utils/SqlValidator.js';
import { queryExecutor } from '../database/QueryExecutor.js';
import { answerGenerator } from '../ai/AnswerGenerator.js';
import { sessionService } from './SessionService.js';

export class ChatService {
  async processMessage(sessionId, message) {
    const schema = sessionService.getSchema(sessionId);
    const connectionConfig = sessionService.getConnectionConfig(sessionId);
    const pool = sessionService.getPool(sessionId);

    const retrieval = schemaRetriever.retrieve(schema, message);
    const schemaContext = retrieval.context || sessionService.getErd(sessionId);

    let sql;
    try {
      sql = await sqlGenerator.generate(message, schemaContext, connectionConfig.database);
      sqlValidator.validate(sql, connectionConfig.database);
    } catch (err) {
      return {
        question: message,
        error: err.message,
        retrievedTables: retrieval.tableNames,
        stage: sql ? 'validation' : 'sql_generation',
        sql: sql || null,
      };
    }

    let queryResult;
    try {
      queryResult = await queryExecutor.execute(pool, sql, connectionConfig.database);
    } catch (err) {
      return {
        question: message,
        sql,
        error: `Query execution failed: ${err.message}`,
        retrievedTables: retrieval.tableNames,
        stage: 'execution',
      };
    }

    let answer;
    try {
      answer = await answerGenerator.generate(message, sql, queryResult.rows);
    } catch (err) {
      return {
        question: message,
        sql,
        data: queryResult.rows,
        error: `Answer generation failed: ${err.message}`,
        retrievedTables: retrieval.tableNames,
        stage: 'answer_generation',
      };
    }

    return {
      question: message,
      sql,
      data: queryResult.rows,
      answer,
      retrievedTables: retrieval.tableNames,
      truncated: queryResult.truncated,
    };
  }
}

export const chatService = new ChatService();
