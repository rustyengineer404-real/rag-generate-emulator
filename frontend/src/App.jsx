import { useEffect, useState } from 'react';
import ConnectionForm from './components/ConnectionForm.jsx';
import ChatPanel from './components/ChatPanel.jsx';
import SchemaViewer from './components/SchemaViewer.jsx';
import {
  connectDatabase,
  getSchemaTree,
  refreshSchema,
  sendChatMessage,
} from './services/api.js';

const SESSION_KEY = 'ai-db-chatbot-session';
const CONNECTION_KEY = 'ai-db-chatbot-connection';

export default function App() {
  const [sessionId, setSessionId] = useState(() => localStorage.getItem(SESSION_KEY) || '');
  const [connectionConfig, setConnectionConfig] = useState(() => {
    try {
      const raw = sessionStorage.getItem(CONNECTION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [connected, setConnected] = useState(false);
  const [database, setDatabase] = useState('');
  const [tables, setTables] = useState([]);
  const [activeTab, setActiveTab] = useState('chat');
  const [connectLoading, setConnectLoading] = useState(false);
  const [connectError, setConnectError] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const [schemaTree, setSchemaTree] = useState(null);
  const [schemaLoading, setSchemaLoading] = useState(false);
  const [schemaError, setSchemaError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [restoring, setRestoring] = useState(true);

  useEffect(() => {
    if (sessionId) {
      localStorage.setItem(SESSION_KEY, sessionId);
    }
  }, [sessionId]);

  useEffect(() => {
    restoreSession();
  }, []);

  useEffect(() => {
    if (connected && sessionId && activeTab === 'schema') {
      loadSchema();
    }
  }, [connected, sessionId, activeTab]);

  async function restoreSession() {
    if (!sessionId) {
      setRestoring(false);
      return;
    }

    try {
      const tree = await getSchemaTree(sessionId);
      setSchemaTree(tree);
      setDatabase(tree.database);
      setTables(tree.tree.map((t) => t.name));
      setConnected(true);
    } catch {
      if (connectionConfig) {
        try {
          await handleConnect(connectionConfig, { silent: true });
        } catch {
          clearSession();
        }
      } else {
        clearSession();
      }
    } finally {
      setRestoring(false);
    }
  }

  function clearSession() {
    setSessionId('');
    setConnected(false);
    setDatabase('');
    setTables([]);
    setMessages([]);
    localStorage.removeItem(SESSION_KEY);
  }

  async function loadSchema() {
    setSchemaLoading(true);
    setSchemaError('');
    try {
      const tree = await getSchemaTree(sessionId);
      setSchemaTree(tree);
    } catch (err) {
      setSchemaError(err.message);
    } finally {
      setSchemaLoading(false);
    }
  }

  async function handleConnect(form, options = {}) {
    if (!options.silent) {
      setConnectLoading(true);
      setConnectError('');
    }

    try {
      const result = await connectDatabase(form, sessionId || undefined);
      setSessionId(result.sessionId);
      setConnectionConfig(form);
      sessionStorage.setItem(CONNECTION_KEY, JSON.stringify(form));
      setDatabase(result.database);
      setTables(result.tables || []);
      setConnected(true);
      if (!options.silent) {
        setMessages([]);
      }
      setSchemaTree(null);
      return result;
    } catch (err) {
      if (!options.silent) {
        setConnectError(err.message);
      }
      throw err;
    } finally {
      if (!options.silent) {
        setConnectLoading(false);
      }
    }
  }

  async function handleSend(message) {
    const pendingId = `pending-${Date.now()}`;

    setMessages((prev) => [
      ...prev,
      { role: 'user', content: message },
      { role: 'assistant', pending: true, id: pendingId },
    ]);
    setChatLoading(true);

    try {
      const result = await sendChatMessage(sessionId, message);
      setMessages((prev) => [
        ...prev.filter((msg) => msg.id !== pendingId),
        { role: 'assistant', ...result },
      ]);
    } catch (err) {
      const sessionLost = /session/i.test(err.message);

      if (sessionLost && connectionConfig) {
        try {
          const reconnected = await handleConnect(connectionConfig, { silent: true });
          setConnectError('');
          const retry = await sendChatMessage(reconnected.sessionId, message);
          setMessages((prev) => [
            ...prev.filter((msg) => msg.id !== pendingId),
            { role: 'assistant', ...retry },
          ]);
          return;
        } catch (retryErr) {
          clearSession();
          setConnectError('Session expired. Please connect to the database again.');
          setMessages((prev) => [
            ...prev.filter((msg) => msg.id !== pendingId),
            { role: 'assistant', error: retryErr.message, answer: '' },
          ]);
          return;
        }
      }

      setMessages((prev) => [
        ...prev.filter((msg) => msg.id !== pendingId),
        { role: 'assistant', error: err.message, answer: '' },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  async function handleRefreshSchema() {
    setRefreshing(true);
    setSchemaError('');
    try {
      const result = await refreshSchema(sessionId);
      setTables(result.tables || []);
      await loadSchema();
    } catch (err) {
      setSchemaError(err.message);
    } finally {
      setRefreshing(false);
    }
  }

  if (restoring) {
    return (
      <div className="app">
        <header className="header">
          <h1>AI Database Chatbot</h1>
          <p className="meta">Restoring session…</p>
        </header>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <h1>AI Database Chatbot</h1>
        <p>Connect to MySQL, explore the schema, and ask natural-language questions.</p>
      </header>

      {!connected ? (
        <ConnectionForm
          onConnect={handleConnect}
          loading={connectLoading}
          error={connectError}
          initialValues={connectionConfig}
        />
      ) : (
        <>
          <div className="tabs">
            <button
              type="button"
              className={`tab ${activeTab === 'chat' ? 'active' : ''}`}
              onClick={() => setActiveTab('chat')}
            >
              Chat
            </button>
            <button
              type="button"
              className={`tab ${activeTab === 'schema' ? 'active' : ''}`}
              onClick={() => setActiveTab('schema')}
            >
              Schema
            </button>
          </div>

          {activeTab === 'chat' ? (
            <ChatPanel
              sessionId={sessionId}
              database={database}
              tables={tables}
              onSend={handleSend}
              messages={messages}
              loading={chatLoading}
            />
          ) : (
            <SchemaViewer
              schemaTree={schemaTree}
              loading={schemaLoading}
              error={schemaError}
              onRefresh={handleRefreshSchema}
              refreshing={refreshing}
            />
          )}
        </>
      )}
    </div>
  );
}
