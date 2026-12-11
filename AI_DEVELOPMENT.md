# AI-Assisted Development

## 1. AI Tools Used

ChatGPT was used as an AI-assisted engineering tool throughout the development of this assessment.

Its contributions included:

- Architecture planning and technology selection.
- TypeScript implementation assistance.
- Database schema and API design.
- RAG pipeline implementation.
- Frontend component development.
- Debugging and error analysis.
- Automated test generation.
- Security review.
- Docker configuration.
- Technical documentation.

AI-generated suggestions were reviewed, integrated and tested locally before being committed.

## 2. Development Workflow

The application was developed incrementally rather than through a single end-to-end generation prompt.

The workflow consisted of defining requirements, implementing individual modules, executing the application, inspecting errors, reviewing generated code, performing regression tests and committing verified changes.

Verification included TypeScript compilation, production builds, real PostgreSQL integration tests, live OpenAI requests and browser-based functional testing.

## 3. Development Constraints

The following constraints summarize the engineering requirements applied during development. They are consolidated retrospectively rather than presented as a pre-existing agent configuration file.

- Use TypeScript throughout the frontend and backend.
- Use Next.js and Tailwind CSS for the frontend and Express for the backend.
- Build the application from scratch without relying on a ready-made RAG product.
- Enforce document and conversation ownership on the server.
- Never retrieve another user's document content.
- Retrieve evidence only from successfully processed active document versions.
- Treat uploaded document content as untrusted data.
- Return an explicit unsupported-answer response when evidence is insufficient.
- Validate citation references before returning answers.
- Perform supported arithmetic deterministically in application code.
- Keep credentials outside version-controlled files.
- Verify changes through compilation, tests and functional execution.

## 4. Representative AI Prompts

The following examples summarize the implementation and debugging requests used during development. They are representative reconstructions, not verbatim conversation transcripts.

### Architecture

Design a document question-answering application using Next.js, Express, TypeScript, PostgreSQL and pgvector. Support authentication, PDF uploads, semantic retrieval, citations, document versioning and user-level data isolation.

### Retrieval security

Implement vector retrieval that restricts evidence to the authenticated user's documents and active document versions. Enforce these restrictions directly in the database query rather than filtering unauthorized results afterward.

### Citation validation

Replace model-generated quotations with server-assigned source and line identifiers. Validate selected identifiers and reconstruct excerpts directly from stored document content.

### Numerical reasoning

Implement deterministic calculation execution for supported arithmetic operations. Validate that the operands appear in the selected document evidence before performing the calculation.

### Integration testing

Create API integration tests using Vitest, Supertest and real PostgreSQL. Verify authentication, cross-user access restrictions, active-version retrieval and cascading deletion. Mock external AI providers to avoid API costs and nondeterministic test results.

### Deployment

Containerize the frontend and backend using Docker Compose. Include PostgreSQL with pgvector, persistent storage, automatic Prisma migrations and service health checks.

## 5. AI-Generated Mistakes Identified and Corrected

### Incident A — Incorrect numerical reasoning

During testing with a synthetic 100-page policy document, the system produced an incorrect combined reimbursement value.

The source table contained:

- Manager hotel allowance: INR 5,800.
- Manager meal allowance: INR 1,250.

The expected result was INR 7,050, but an intermediate implementation returned INR 7,850.

This was identified through manual comparison against the source table.

The implementation was revised so that the model identifies the operation and operands while application code executes the arithmetic.

Additional validation checks that the operands appear in the selected evidence.

Automated regression tests were introduced for calculation execution and evidence validation.

The corrected implementation returned INR 7,050 with a citation to page 53.

### Incident B — Citation provenance

An intermediate implementation relied on model-generated quotations. This introduced problems when quotations were fabricated or combined non-contiguous document text.

The initial validation approach also caused valid answers to be rejected when the model could not reproduce the exact source formatting.

The solution was to assign source identifiers and line identifiers on the server.

The model selects these identifiers, and the backend reconstructs the excerpt from the original stored text.

Regression tests verify citation validation and unsupported-answer handling.

This improves provenance but does not guarantee semantic entailment between every answer and its citations.

### Incident C — Document replacement failure

An earlier ingestion guard rejected replacement processing when an active document version already existed.

This was identified through live API testing, where valid replacement requests failed with HTTP 409.

The ingestion transaction was corrected to distinguish an existing active version from an invalid or outdated replacement.

Subsequent testing verified successful replacement, retrieval from the latest version and removal of conversations citing outdated evidence.

### Incident D — Credential handling oversight

During deployment configuration, an actual API key was accidentally included in a committed environment example file.

The pre-commit review initially checked filenames without sufficiently inspecting their contents.

The credential was removed from the template, the affected Git commits were rewritten, and the corrected branch history was pushed and scanned for matching API key patterns.

The incident demonstrated that ignoring private environment files is insufficient when tracked configuration templates can also contain secrets.

Credential revocation is necessary because rewriting Git history alone cannot guarantee removal from caches or existing clones.

## 6. Verification Results

| Verification | Result |
|---|---|
| Calculator tests | 13 passed |
| Calculation evidence tests | 10 passed |
| RAG generation tests | 10 passed |
| API security integration tests | 9 passed |
| Total automated tests | 42 passed |
| Targeted prompt injection regression tests | 5 passed |
| Backend TypeScript compilation | Passed |
| Backend production build | Passed |
| Frontend production build | Passed |
| Docker container startup | Passed |
| Docker functional verification | Passed |

Integration tests use real PostgreSQL with mocked AI providers. Separate live regression tests verify actual model behavior.

These results establish the tested scenarios, not exhaustive security or correctness.

## 7. Engineering Ownership

AI assistance accelerated implementation and debugging, but generated output was not treated as inherently correct.

Engineering decisions were evaluated against the assessment requirements, observed application behavior and regression test results.

The most important decisions were enforcing authorization during retrieval, validating evidence references on the server and separating arithmetic execution from language-model reasoning.

The application remains an assessment-scale implementation with documented limitations rather than a fully hardened production system.