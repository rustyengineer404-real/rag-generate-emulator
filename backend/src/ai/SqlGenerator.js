import { aiService } from './AIService.js';

export class SqlGenerator {
  async generate(question, schemaContext, databaseName) {
    const systemPrompt = `You are a SQL assistant for MySQL.
You have access to the following database schema:

${schemaContext}

Rules:
1. Only generate SELECT or WITH queries. Never modify data.
2. Use only tables and columns that exist in the schema.
3. Respect primary-key and foreign-key relationships.
4. Do not invent columns or tables.
5. Return SQL only — no markdown fences, no explanation.`;

    const userPrompt = `Database: ${databaseName}
User question: ${question}

Generate a read-only MySQL query that answers the question.`;

    const raw = await aiService.chat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ]);

    return this.extractSql(raw);
  }

  extractSql(text) {
    const fenced = text.match(/```(?:sql)?\s*([\s\S]*?)```/i);
    if (fenced) {
      return fenced[1].trim();
    }

    const lines = text.trim().split('\n');
    const sqlLines = [];
    let started = false;

    for (const line of lines) {
      const trimmed = line.trim();
      if (!started && /^(select|with|show|describe|desc|explain)\b/i.test(trimmed)) {
        started = true;
      }
      if (started) {
        sqlLines.push(line);
      }
    }

    if (sqlLines.length > 0) {
      return sqlLines.join('\n').replace(/;\s*$/, '').trim();
    }

    return text.replace(/```/g, '').trim();
  }
}

export const sqlGenerator = new SqlGenerator();
