import { useEffect, useRef, useState } from 'react';

function ResultTable({ data }) {
  if (!Array.isArray(data) || data.length === 0) {
    return <p className="meta">No rows returned.</p>;
  }

  const columns = Object.keys(data[0]);

  return (
    <table className="result-table">
      <thead>
        <tr>
          {columns.map((col) => (
            <th key={col}>{col}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, index) => (
          <tr key={index}>
            {columns.map((col) => (
              <td key={col}>{String(row[col] ?? '')}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function ChatPanel({ sessionId, database, tables, onSend, messages, loading }) {
  const [input, setInput] = useState('');
  const chatLogRef = useRef(null);

  useEffect(() => {
    const node = chatLogRef.current;
    if (node) {
      node.scrollTop = node.scrollHeight;
    }
  }, [messages, loading]);

  async function handleSubmit(event) {
    event.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    setInput('');
    await onSend(text);
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: 0 }}>Chat</h2>
          <p className="meta">Connected to: <strong>{database}</strong></p>
        </div>
      </div>

      {tables?.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <p className="meta" style={{ marginBottom: 8 }}>Tables</p>
          <ul className="table-list">
            {tables.map((table) => (
              <li key={table}>{table}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="chat-log" ref={chatLogRef}>
        {messages.length === 0 && (
          <p className="meta">Ask a question about your database, for example: “How many orders did Ahmed make?”</p>
        )}
        {messages.map((msg, index) => (
          <div key={msg.id || index} className={`message ${msg.role}`}>
            <div className="role">{msg.role === 'user' ? 'You' : 'AI'}</div>
            {msg.role === 'user' ? (
              <p className="answer">{msg.content}</p>
            ) : msg.pending ? (
              <p className="answer thinking">Thinking…</p>
            ) : (
              <>
                {msg.error ? (
                  <div className="error">{msg.error}</div>
                ) : (
                  <p className="answer">{msg.answer}</p>
                )}
                {msg.sql && (
                  <details>
                    <summary>View generated SQL</summary>
                    <pre>{msg.sql}</pre>
                  </details>
                )}
                {msg.retrievedTables?.length > 0 && (
                  <p className="meta">Retrieved tables: {msg.retrievedTables.join(', ')}</p>
                )}
                {msg.data && (
                  <details open={!!msg.error}>
                    <summary>Query result</summary>
                    <ResultTable data={msg.data} />
                  </details>
                )}
              </>
            )}
          </div>
        ))}
      </div>

      <form className="chat-input-row" onSubmit={handleSubmit}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question…"
          disabled={loading || !sessionId}
        />
        <button type="submit" disabled={loading || !sessionId}>
          {loading ? 'Sending…' : 'Send'}
        </button>
      </form>
    </div>
  );
}
