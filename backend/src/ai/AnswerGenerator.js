import { aiService } from './AIService.js';

export class AnswerGenerator {
  async generate(question, sql, data) {
    const dataPreview = JSON.stringify(data, null, 2);
    const truncated = dataPreview.length > 8000
      ? `${dataPreview.slice(0, 8000)}\n... (truncated)`
      : dataPreview;

    const prompt = `You are a helpful database assistant.

User question: ${question}

SQL executed:
${sql}

Query result:
${truncated}

Provide a concise natural-language answer based only on the query result.
If the result is empty, say so clearly. Do not mention internal system details.`;

    return aiService.chat([
      { role: 'system', content: 'Answer database questions clearly and concisely based on query results.' },
      { role: 'user', content: prompt },
    ]);
  }
}

export const answerGenerator = new AnswerGenerator();
