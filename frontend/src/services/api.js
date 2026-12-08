const API_URL = import.meta.env.VITE_API_URL || '';

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 30000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_URL}/api${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const body = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      const message = isJson ? body.error || JSON.stringify(body) : body;
      throw new Error(message || `Request failed (${response.status})`);
    }

    return body;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Request timed out. Check that the backend is running and reachable.');
    }
    if (err.message === 'Failed to fetch') {
      throw new Error('Could not reach the backend API. Refresh the page and try again.');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function connectDatabase(config, sessionId) {
  return request('/database/connect', {
    method: 'POST',
    body: JSON.stringify({ ...config, sessionId }),
    timeoutMs: 60000,
  });
}

export function refreshSchema(sessionId) {
  return request('/database/refresh-schema', {
    method: 'POST',
    headers: { 'X-Session-Id': sessionId },
  });
}

export function getSchemaTree(sessionId) {
  return request('/database/schema/tree', {
    headers: { 'X-Session-Id': sessionId },
  });
}

export function sendChatMessage(sessionId, message) {
  return request('/chat', {
    method: 'POST',
    headers: { 'X-Session-Id': sessionId },
    body: JSON.stringify({ message }),
    timeoutMs: 120000,
  });
}
