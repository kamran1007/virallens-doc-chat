import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import request from "supertest";

vi.mock("../src/rag/embedding.js", () => ({
  generateEmbedding: vi.fn(async () => [1, ...Array(1535).fill(0)]),
  generateEmbeddings: vi.fn(async (texts: string[]) => texts.map(() => [1, ...Array(1535).fill(0)])),
}));
vi.mock("../src/rag/generation.js", () => ({
  generateAnswer: vi.fn(async (_question: string, chunks: any[]) => ({
    supported: chunks.length > 0,
    answer: chunks.length ? `${chunks[0].content} [1]` : "I couldn't find enough information in your uploaded documents to answer this question.",
    citations: chunks.slice(0, 1).map(c => ({ ...c, source: 1, excerpt: c.content })),
  })),
}));

import app from "../src/app.js";
import { prisma } from "../src/config/db.js";

const runId = randomUUID();
const emails = [`integration-a-${runId}@example.com`, `integration-b-${runId}@example.com`];
const password = "IntegrationTest123!";
let a: { id: string; token: string };
let b: { id: string; token: string };
let docA: string;
let docB: string;
let oldVersion: string;
let activeVersion: string;
let conversationA: string;
const auth = (user: { token: string }) => `Bearer ${user.token}`;

async function register(email: string) {
  const res = await request(app).post("/api/auth/register").send({ name: "Integration Test", email, password });
  expect(res.status).toBe(201);
  return { id: res.body.data.user.id as string, token: res.body.data.token as string };
}
async function seedDocument(userId: string, name: string) {
  return prisma.document.create({ data: { userId, name } });
}
async function seedVersion(documentId: string, version: number, content: string) {
  const bytes = Buffer.from("%PDF-1.4\nSynthetic integration fixture\n%%EOF");
  const row = await prisma.documentVersion.create({ data: {
    documentId, version, fileName: `fixture-v${version}.pdf`, mimeType: "application/pdf",
    fileSize: bytes.length, fileHash: randomUUID(), fileData: bytes, pageCount: 1, status: "READY",
  }});
  const vector = JSON.stringify([1, ...Array(1535).fill(0)]);
  await prisma.$executeRaw`INSERT INTO "DocumentChunk" ("id", "documentVersionId", "chunkIndex", "pageNumber", "content", "embedding", "createdAt") VALUES (${randomUUID()}, ${row.id}, 0, 1, ${content}, ${vector}::vector, NOW())`;
  return row.id;
}

describe("API security integration (real PostgreSQL)", () => {
  beforeAll(async () => {
    // Refuse remote databases. Fixtures are unique and cleanup is scoped.
    const url = new URL(process.env.DATABASE_URL ?? "");
    if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw new Error("Use a local integration database");
    a = await register(emails[0]);
    b = await register(emails[1]);
    docA = (await seedDocument(a.id, "Integration A")).id;
    docB = (await seedDocument(b.id, "Integration B")).id;
    oldVersion = await seedVersion(docA, 1, "OLD_A 24 days");
    activeVersion = await seedVersion(docA, 2, "ACTIVE_A 30 days");
    const versionB = await seedVersion(docB, 1, "PRIVATE_B 42 days");
    await prisma.document.update({ where: { id: docA }, data: { activeVersionId: activeVersion } });
    await prisma.document.update({ where: { id: docB }, data: { activeVersionId: versionB } });
    conversationA = (await prisma.conversation.create({ data: { userId: a.id, title: "Integration conversation" } })).id;
  }, 60000);

  afterAll(async () => {
    try {
      const url = new URL(process.env.DATABASE_URL ?? "");
      if (['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
        await prisma.user.deleteMany({ where: { email: { in: emails } } });
      }
    } finally { await prisma.$disconnect(); }
  }, 30000);

  it("rejects unauthenticated and invalid-token requests", async () => {
    expect((await request(app).get("/api/documents")).status).toBe(401);
    expect((await request(app).get("/api/documents").set("Authorization", "Bearer invalid")).status).toBe(401);
    expect((await request(app).post("/api/chat").send({ question: "test" })).status).toBe(401);
  });
  it("authenticates a registered user", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: emails[0], password });
    expect(res.status).toBe(200);
    expect(res.body.data.user.id).toBe(a.id);
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });
  it("lists only owned documents", async () => {
    const res = await request(app).get("/api/documents").set("Authorization", auth(b));
    expect(res.status).toBe(200);
    expect(res.body.data.map((d: any) => d.id)).toEqual([docB]);
  });
  it("rejects cross-user document reads, downloads and version lists", async () => {
    for (const suffix of ["", "/download", "/versions"]) {
      expect((await request(app).get(`/api/documents/${docA}${suffix}`).set("Authorization", auth(b))).status).toBe(404);
    }
    expect((await request(app).get(`/api/documents/${docA}`).set("Authorization", auth(a))).status).toBe(200);
  });
  it("rejects cross-user replacement and deletion", async () => {
    const replacement = await request(app).post(`/api/documents/${docA}/versions`).set("Authorization", auth(b)).attach("file", Buffer.from("%PDF-1.4\nfixture\n%%EOF"), { filename: "replacement.pdf", contentType: "application/pdf" });
    expect(replacement.status).toBe(404);
    expect((await request(app).delete(`/api/documents/${docA}`).set("Authorization", auth(b))).status).toBe(404);
    expect((await prisma.document.findUniqueOrThrow({ where: { id: docA } })).activeVersionId).toBe(activeVersion);
  });
  it("rejects explicitly selected foreign documents", async () => {
    expect((await request(app).post("/api/chat").set("Authorization", auth(b)).send({ question: "Policy?", documentIds: [docA] })).status).toBe(404);
  });
  it("rejects foreign conversation access, continuation and deletion", async () => {
    const path = `/api/chat/conversations/${conversationA}`;
    expect((await request(app).get(path).set("Authorization", auth(b))).status).toBe(404);
    expect((await request(app).delete(path).set("Authorization", auth(b))).status).toBe(404);
    expect((await request(app).post("/api/chat").set("Authorization", auth(b)).send({ question: "Policy?", conversationId: conversationA })).status).toBe(404);
    const list = await request(app).get("/api/chat/conversations").set("Authorization", auth(b));
    expect(list.status).toBe(200);
    expect(list.body.data.map((c: any) => c.id)).not.toContain(conversationA);
  });
  it("retrieves only the active version and only owned evidence", async () => {
    for (const [user, doc, marker] of [[a, docA, "ACTIVE_A"], [b, docB, "PRIVATE_B"]] as const) {
      const res = await request(app).post("/api/chat").set("Authorization", auth(user)).send({ question: "Policy?" });
      expect(res.status).toBe(200);
      expect(res.body.data.supported).toBe(true);
      expect(res.body.data.answer).toContain(marker);
      expect(res.body.data.answer).not.toContain("OLD_A");
      expect(res.body.data.citations).toHaveLength(1);
      expect(res.body.data.citations[0].documentId).toBe(doc);
      if (user === a) expect(res.body.data.citations[0].documentVersionId).toBe(activeVersion);
      const history = await request(app).get(`/api/chat/conversations/${res.body.data.conversationId}`).set("Authorization", auth(user));
      expect(history.status).toBe(200);
      expect(history.body.data.messages).toHaveLength(2);
    }
  }, 30000);
  it("deletes owned documents, versions, chunks and cited conversations", async () => {
    const chat = await request(app).post("/api/chat").set("Authorization", auth(a)).send({ question: "Policy?", documentIds: [docA] });
    expect(chat.status).toBe(200);
    const conversationId = chat.body.data.conversationId;
    const deleted = await request(app).delete(`/api/documents/${docA}`).set("Authorization", auth(a));
    expect(deleted.status).toBe(200);
    expect(await prisma.document.count({ where: { id: docA } })).toBe(0);
    expect(await prisma.documentVersion.count({ where: { documentId: docA } })).toBe(0);
    expect(await prisma.documentChunk.count({ where: { documentVersionId: { in: [oldVersion, activeVersion] } } })).toBe(0);
    expect(await prisma.conversation.count({ where: { id: conversationId } })).toBe(0);
    expect(await prisma.document.count({ where: { id: docB } })).toBe(1);
  }, 30000);
});
