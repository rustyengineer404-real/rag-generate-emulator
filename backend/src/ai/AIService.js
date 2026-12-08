import { config } from '../config/index.js';

export class AIService {
  async chat(messages, options = {}) {
    if (!config.ai.apiKey) {
      throw new Error('AI_API_KEY is not configured. Set it in your .env file.');
    }

    const controller = new AbortController();
    const timeoutMs = options.timeoutMs ?? 60000;
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${config.ai.apiBase}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.ai.apiKey}`,
        },
        body: JSON.stringify({
          model: options.model || config.ai.model,
          messages,
          temperature: options.temperature ?? 0.1,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`AI API error (${response.status}): ${errorBody}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;

      if (!content) {
        throw new Error('AI API returned an empty response');
      }

      return content.trim();
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new Error('AI request timed out. Please try again.');
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

export const aiService = new AIService();
