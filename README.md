# RAG Generate Emulator (AI Database Chatbot)

A full-stack Retrieval-Augmented Generation (RAG) chatbot for querying MySQL databases in natural language. It introspects your database schema, retrieves relevant table context, generates validated read-only SQL queries using an OpenAI-compatible LLM, executes them safely, and returns clear natural-language answers alongside query results.

## Features

- **Natural Language to SQL**: Ask questions in plain English and get generated SQL, raw results, and summarized answers.
- **Schema Introspection & RAG Retrieval**: Reads MySQL table definitions, columns, and relationships, then retrieves relevant schema context for each question.
- **Schema Tree & ERD Generation**: Inspect the database schema structure and generated Entity-Relationship Diagrams directly in the UI.
- **Read-Only SQL Guardrails**: Validates every generated query with `node-sql-parser` to enforce single-statement, read-only (`SELECT`, `WITH`, `SHOW`, `DESCRIBE`, `EXPLAIN`) execution.
- **Dockerized Stack**: Ships with MySQL 8.0 (seeded with a demo schema and read-only user), an Express backend, and a React + Vite frontend served via Nginx.

## Project Structure

```text
rag-generate-emulator/
├── backend/                  # Express API, schema reader, RAG retriever, AI & SQL services
│   ├── src/
│   │   ├── ai/               # AIService, SqlGenerator, AnswerGenerator
│   │   ├── config/           # Environment configuration
│   │   ├── controllers/      # Chat and database HTTP handlers
│   │   ├── database/         # MySQL connection and query execution
│   │   ├── routes/           # Express API routes
│   │   ├── schema/           # SchemaReader, SchemaRetriever, ERDGenerator
│   │   ├── services/         # ChatService, SessionService
│   │   ├── utils/            # SqlValidator (AST-based read-only enforcement)
│   │   └── server.js
│   ├── Dockerfile
│   └── package.json
├── frontend/                 # React + Vite UI
│   ├── src/
│   │   ├── components/       # ConnectionForm, SchemaViewer, ChatPanel
│   │   ├── services/         # API client
│   │   └── App.jsx
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── database/
│   └── init/                 # Demo MySQL schema and read-only user seed scripts
├── generated/                # Output directory for generated schema/ERD artifacts
├── docker-compose.yml
└── .env.example
```

## Prerequisites

- Docker and Docker Compose (recommended)
- An OpenAI-compatible API key (`AI_API_KEY`)
- Node.js 18+ (only required if running backend/frontend outside Docker)

## Quick Start (Docker Compose)

1. **Create your environment file:**

   ```bash
   cp .env.example .env
   ```

2. **Configure `.env`:**

   Set `AI_API_KEY` (and optionally `AI_MODEL` / `AI_API_BASE` for any OpenAI-compatible provider).

3. **Start the stack:**

   ```bash
   docker compose up --build
   ```

4. **Open the application:**

   - **Frontend UI:** `http://localhost:3010`
   - **Backend API:** `http://localhost:3011/api`
   - **Demo MySQL:** `127.0.0.1:3310`

### Demo Database Credentials

When connecting from the UI to the bundled MySQL instance, use:

- **Host:** `127.0.0.1`
- **Port:** `3310`
- **Database:** `demo`
- **User:** `readonly`
- **Password:** `password`

## Local Development

### Backend

```bash
cd backend
npm install
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `MYSQL_ROOT_PASSWORD` | `root` | Root password for the bundled MySQL container |
| `MYSQL_DATABASE` | `demo` | Default database created on MySQL initialization |
| `MYSQL_USER` | `readonly` | Read-only demo user |
| `MYSQL_PASSWORD` | `password` | Password for the read-only demo user |
| `AI_API_KEY` | *(empty)* | API key for the LLM provider |
| `AI_MODEL` | `gpt-4o-mini` | Model name used for SQL and answer generation |
| `AI_API_BASE` | `https://api.openai.com/v1` | OpenAI-compatible API base URL |
| `BACKEND_PORT` | `3011` | Port the backend server listens on (`PORT` inside container) |
| `FRONTEND_PORT` | `3010` | Port Nginx serves the frontend on |
| `QUERY_TIMEOUT_MS` | `10000` | Maximum SQL query execution time in milliseconds |
| `QUERY_MAX_ROWS` | `1000` | Maximum number of rows returned per query |

## API Endpoints

All endpoints are served under `/api`:

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health check |
| `POST` | `/api/database/connect` | Connect to a MySQL database and initialize a session |
| `GET` | `/api/database/schema` | Retrieve the cached database schema |
| `GET` | `/api/database/schema/tree` | Retrieve the schema formatted as a tree |
| `GET` | `/api/database/erd` | Retrieve the generated ERD representation |
| `POST` | `/api/database/refresh-schema` | Re-introspect the connected database schema |
| `POST` | `/api/chat` | Submit a natural-language question and receive SQL + answer |

## Security & Guardrails

- **AST SQL Validation:** `SqlValidator` parses queries using `node-sql-parser` and blocks multi-statement queries as well as mutating or administrative keywords (`INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`, `CREATE`, `TRUNCATE`, `GRANT`, etc.).
- **Read-Only Database User:** The bundled MySQL seed script grants only `SELECT` and `SHOW VIEW` privileges to the `readonly` user on `demo.*`.
- **Execution Limits:** Queries are bounded by configurable timeout (`QUERY_TIMEOUT_MS`) and row limits (`QUERY_MAX_ROWS`).
