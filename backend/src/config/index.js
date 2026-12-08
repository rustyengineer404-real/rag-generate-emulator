import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT) || 3001,
  ai: {
    apiKey: process.env.AI_API_KEY || '',
    model: process.env.AI_MODEL || 'gpt-4o-mini',
    apiBase: (process.env.AI_API_BASE || 'https://api.openai.com/v1').replace(/\/$/, ''),
  },
  generatedDir: process.env.GENERATED_DIR || '../../generated',
  query: {
    timeoutMs: Number(process.env.QUERY_TIMEOUT_MS) || 10000,
    maxRows: Number(process.env.QUERY_MAX_ROWS) || 1000,
  },
};
