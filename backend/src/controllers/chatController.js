import { chatService } from '../services/ChatService.js';

export async function chat(req, res) {
  try {
    const sessionId = req.headers['x-session-id'];
    const { message } = req.body || {};

    if (!message?.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const result = await chatService.processMessage(sessionId, message.trim());
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}
