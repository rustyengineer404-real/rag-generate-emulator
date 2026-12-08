import { Router } from 'express';
import {
  connectDatabase,
  getSchema,
  getErd,
  refreshSchema,
  getSchemaTree,
} from '../controllers/databaseController.js';
import { chat } from '../controllers/chatController.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'ai-db-chatbot-backend' });
});

router.post('/database/connect', connectDatabase);
router.get('/database/schema', getSchema);
router.get('/database/schema/tree', getSchemaTree);
router.get('/database/erd', getErd);
router.post('/database/refresh-schema', refreshSchema);
router.post('/chat', chat);

export default router;
