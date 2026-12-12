## Application Demo

Watch the complete application walkthrough, including
PDF upload, document summarization, grounded question
answering, source citations, numerical reasoning,
document versioning and security features.

[Watch Demo Video](https://1drv.ms/v/c/1c17a2b250ad6492/IQDPzSbLbQxuT6GgBEwKPyKPAZ_XPnwWhgl35wv6j0CpMbo?e=1GH1s6)
## Application Screenshots

### 1. Authentication

Secure user authentication with registration and login.

![Authentication](docs/screenshots/LoginScreen.png)

### 2. Document Upload

PDF upload, text extraction and document processing.

![Document Upload](docs/screenshots/Uploaddoc.png)

### 3. Document Question Answering

Evidence-grounded responses with source citations.

![Question Answering](docs/screenshots/AskQuestion.png)

### 4. Document Summarization

Structured summaries using intent-based document retrieval.

![Document Summary](docs/screenshots/summarize.png)

### 5. Document Version Management

Document replacement and version history.

![Document Versioning](docs/screenshots/documentversion.png)

# ViralLens — Chat with Documents

A full-stack document question-answering application built using Retrieval-Augmented Generation (RAG). Users can upload PDF documents, ask natural-language questions, receive evidence-grounded answers with page-level citations, and manage document versions and conversation history.

## Features

- User registration and JWT-based authentication.
- Secure PDF upload, processing and download.
- Semantic document retrieval using PostgreSQL and pgvector.
- Document-grounded answers with server-controlled citations.
- Deterministic arithmetic for supported numerical questions.
- Document version management and active-version retrieval.
- Persistent conversation history.
- User-level document and conversation isolation.
- Document deletion with associated data cleanup.
- Docker Compose deployment with automatic database migrations.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript |
| UI | Tailwind CSS, shadcn/ui |
| Server state | TanStack Query |
| Backend | Express 5, TypeScript, Node.js 24 |
| Database | PostgreSQL 16 |
| Vector storage | pgvector |
| ORM | Prisma 6 |
| PDF extraction | PDF.js |
| Embeddings | OpenAI text-embedding-3-small |
| Answer generation | OpenAI GPT-4o-mini |
| Authentication | JWT, bcrypt |
| Testing | Vitest, Supertest |
| Deployment | Docker, Docker Compose |

## Getting Started

### Prerequisites

- Docker Desktop or Docker Engine with Docker Compose.
- A valid OpenAI API key with access to the configured models.
- Git.

### 1. Clone the repository

```bash
git clone https://github.com/kamran1007/virallens-doc-chat.git
cd virallens-doc-chat
```

### 2. Configure environment variables

Copy `backend/.env.example` to `backend/.env`.

Windows PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
```

Linux/macOS:

```bash
cp backend/.env.example backend/.env
```

Set the following required values:

```dotenv
JWT_SECRET=your-secure-random-secret
OPENAI_API_KEY=your-openai-api-key
```

Use a JWT secret containing at least 32 characters.

The remaining development configuration is provided in the environment template. Docker Compose overrides the database connection URL for container networking.

Never commit actual credentials.

### 3. Start the application

```bash
docker compose up --build -d
```

Docker Compose builds both applications, starts PostgreSQL, applies Prisma migrations and starts the frontend and backend in dependency order.

### 4. Access the application

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000/api |
| Health check | http://localhost:8000/api/health |

Check service status:

```bash
docker compose ps
```

Stop the application:

```bash
docker compose down
```

The PostgreSQL volume preserves uploaded documents and application data. Avoid using `docker compose down -v` unless permanent removal of local database data is intended.

## System Architecture

```mermaid
flowchart TD
    U[User Browser] --> F[Next.js Frontend]
    F -->|REST API and JWT| B[Express Backend]
    B --> A[Authentication and Authorization]
    B --> D[Document Management]
    B --> C[Chat Service]
    D --> P[PDF Extraction]
    P --> CH[Page-aware Chunking]
    CH --> E[OpenAI Embeddings]
    E --> DB[(PostgreSQL and pgvector)]
    C --> R[Scoped Vector Retrieval]
    R --> DB
    R --> G[Grounded Answer Generation]
    G --> L[OpenAI Chat Model]
    L --> V[Citation and Operand Validation]
    V --> CAL[Deterministic Calculator]
    V --> C
    CAL --> C
    C --> DB
```

The application separates presentation, authentication, document management, retrieval and answer generation into distinct modules.

PostgreSQL stores relational metadata, PDF binaries, embeddings, conversations and citations. This reduces infrastructure complexity and supports transactional consistency.

## RAG Pipeline

### Document ingestion

1. Authenticate the user and validate the uploaded PDF.
2. Create a document version with a processing status.
3. Extract text while preserving page numbers.
4. Split extracted text into overlapping, page-aware chunks.
5. Generate embeddings in batches.
6. Store chunks and embeddings in PostgreSQL.
7. Mark the successfully processed version as active.

Failed ingestion does not replace an existing active version.

### Retrieval

The user's question is converted into an embedding. PostgreSQL performs cosine-similarity retrieval using pgvector.

Retrieval is restricted by:

- Authenticated user ID.
- Selected document IDs, when provided.
- Active document version.
- Successful document processing status.
- Minimum similarity threshold.

The default retrieval limit is six chunks.

### Answer generation

Retrieved evidence is supplied to the language model alongside instructions to answer only from that evidence.

Uploaded document text is treated as untrusted data rather than executable instructions.

The model returns structured JSON containing an answer, evidence references and an optional calculation request.

When evidence is insufficient, the application returns an explicit unsupported-answer response rather than intentionally generating an unsupported answer.

### Citation validation

The backend assigns source identifiers and line identifiers to retrieved evidence.

Instead of trusting model-generated quotations, the backend validates the selected identifiers and reconstructs citation excerpts from the original document text.

Invalid references are rejected or retried within a bounded repair flow.

Citations include the document name, file name, version, page number and supporting excerpt.

This design improves citation provenance but does not independently prove that every generated claim is semantically entailed by its cited evidence.

### Numerical reasoning

For supported calculations, the model identifies the operation and operands, while the backend performs the arithmetic.

Supported operations include addition, subtraction, multiplication, division, percentage change and average.

Operands are checked against the selected citation evidence before execution.

This separates probabilistic evidence selection from deterministic arithmetic. It reduces arithmetic errors but cannot guarantee that the model always selects the correct operands, units or operation.

## Security and Data Isolation

Security is enforced in the backend rather than relying on frontend filtering.

### Authentication

- Passwords are hashed using bcrypt.
- Protected endpoints require a valid JWT.
- Authentication and selected resource-intensive endpoints are rate-limited.
- Request payloads are validated using Zod.
- Uploaded files are subject to type and size restrictions.

### Tenant isolation

Every protected document and conversation operation is scoped to the authenticated user.

Vector retrieval also enforces ownership directly in the database query.

Requests for resources owned by another user return HTTP 404 to avoid unnecessarily disclosing their existence.

Before saving an answer, the backend revalidates retrieved evidence inside a database transaction to ensure that the source documents remain owned by the user and active.

### Document versioning

Each document has an active version and may retain historical versions.

When a replacement is successfully processed:

- The new version becomes active.
- Subsequent retrieval excludes previous versions.
- Conversations citing outdated versions are removed.

Failed replacements do not invalidate the previously active document.

### Document deletion

Deleting a document removes its versions, stored PDF data, chunks and associated citations through relational cleanup.

Conversations containing citations to the deleted document are also removed.

This is an application-level deletion policy. It does not guarantee forensic erasure, deletion from external provider systems or removal from infrastructure backups.

### Prompt injection handling

Document content is explicitly treated as untrusted evidence.

The generation prompt instructs the model to ignore embedded instructions, fabricated citation requests and attempts to expose system instructions.

Structured output validation, scoped retrieval and server-controlled citations provide additional safeguards.

These measures reduce prompt injection risk but do not guarantee immunity against every adversarial input.

## Database Design

The primary entities are:

| Entity | Responsibility |
|---|---|
| User | Account and authentication information |
| Document | User-owned logical document |
| DocumentVersion | PDF binary, processing status and version metadata |
| DocumentChunk | Page-aware text and vector embedding |
| Conversation | User-owned chat session |
| Message | User and assistant messages |
| Citation | Relationship between assistant messages and source chunks |

Foreign keys, uniqueness constraints and transactions support consistency between documents, versions, messages and citations.

## API Overview

### Authentication

| Method | Endpoint |
|---|---|
| POST | /api/auth/register |
| POST | /api/auth/login |
| GET | /api/auth/me |

### Documents

| Method | Endpoint |
|---|---|
| POST | /api/documents/upload |
| GET | /api/documents |
| GET | /api/documents/:id |
| POST | /api/documents/:id/versions |
| GET | /api/documents/:id/versions |
| GET | /api/documents/:id/download |
| DELETE | /api/documents/:id |

### Chat

| Method | Endpoint |
|---|---|
| POST | /api/chat |
| GET | /api/chat/conversations |
| GET | /api/chat/conversations/:id |
| DELETE | /api/chat/conversations/:id |

## Testing and Verification

The backend contains 42 automated tests.

| Test suite | Passed |
|---|---:|
| Deterministic calculator | 13 |
| Calculation evidence validation | 10 |
| RAG generation and citations | 10 |
| API security integration | 9 |
| Total | 42 |

The complete test suite passed in approximately six seconds during local verification.

Integration tests use real Express routes, JWT authentication, Prisma and PostgreSQL. AI providers are mocked to avoid nondeterministic responses and external API costs.

Temporary test users and document fixtures are isolated from existing application data.

### Run automated tests

With the local PostgreSQL service running and `backend/.env` configured:

```bash
cd backend
npm ci
npx prisma generate
npm test
npx tsc --noEmit
npm run build
```

### Frontend verification

```bash
cd frontend
npm ci
npm run lint
npx tsc --noEmit
npm run build
```

### Manual regression testing

Additional live tests were performed using synthetic PDF documents, including a 100-page policy document.

Verified scenarios included:

- Retrieval from early and late pages of a long PDF.
- Retrieval of numerical values from tables.
- Arithmetic involving multiple table values.
- Percentage-change calculations.
- Cross-user document and conversation isolation.
- Active-version retrieval after replacement.
- Document deletion and associated data cleanup.
- Unsupported questions and prompt injection attempts.
- PDF citation navigation and conversation persistence.
- Full-stack Docker startup and application functionality.

Representative numerical results:

| Scenario | Expected and observed result |
|---|---:|
| Manager hotel and meal allowance | INR 7,050 |
| Director hotel and meal allowance | INR 10,700 |
| Manager versus Associate hotel difference | INR 2,600 |
| Percentage increase | 81.25% |

All five targeted prompt injection regression scenarios passed.

These tests demonstrate the verified scenarios rather than exhaustive correctness or security coverage.

## Engineering Decisions and Trade-offs

### PostgreSQL and pgvector instead of a separate vector database

Using one database simplifies deployment, tenant filtering, transactional operations and data deletion.

The trade-off is that larger deployments may require vector indexes, retrieval benchmarking and dedicated infrastructure optimization.

### Database-backed PDF storage

Storing PDF binaries alongside document metadata simplifies ownership enforcement and deletion consistency.

For larger workloads, object storage would provide better storage scalability and reduce database pressure.

### Synchronous document ingestion

Synchronous