import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const { createCompletion } = vi.hoisted(() => ({
  createCompletion: vi.fn(),
}));

vi.mock("../src/config/env.js", () => ({
  env: {
    NODE_ENV: "test",
    CHAT_MODEL: "mock-model",
  },
}));

vi.mock("../src/config/openai.js", () => ({
  getOpenAIClient: () => ({
    chat: {
      completions: {
        create: createCompletion,
      },
    },
  }),
}));

import {
  generateAnswer,
} from "../src/rag/generation.js";

import type {
  RetrievedChunk,
} from "../src/rag/retrieval.js";

const chunk: RetrievedChunk = {
  chunkId: "chunk-1",
  documentId: "document-1",
  documentVersionId: "version-1",
  documentName: "Test Policy",
  fileName: "policy.pdf",
  version: 1,
  pageNumber: 5,
  chunkIndex: 0,
  similarity: 0.8,
  content: [
    "Grade Hotel Meals",
    "Associate 2100 400",
    "Manager 4300 900",
    "Director 7600 1500",
  ].join("\n"),
};

function mockResponse(
  overrides: Record<string, unknown> = {}
) {
  return {
    choices: [
      {
        message: {
          content: JSON.stringify({
            supported: true,
            answer: "Managers receive 4300.",
            calculation: null,
            citations: [
              {
                sourceId: 1,
                quote: "Manager 4300 900",
              },
            ],
            ...overrides,
          }),
        },
      },
    ],
  };
}

describe("RAG generation security", () => {
  beforeEach(() => {
    createCompletion.mockReset();
  });

  it("accepts valid contiguous quotations", async () => {
    createCompletion.mockResolvedValue(
      mockResponse()
    );

    const result = await generateAnswer(
      "What is the Manager hotel allowance?",
      [chunk]
    );

    expect(result.supported).toBe(true);
    expect(result.citations).toHaveLength(1);
    expect(result.citations[0].excerpt).toBe(
      "Manager 4300 900"
    );
  });

  it("rejects fabricated quotations after one retry", async () => {
    createCompletion.mockResolvedValue(
      mockResponse({
        citations: [
          {
            sourceId: 1,
            quote: "Manager 9999 900",
          },
        ],
      })
    );

    const result = await generateAnswer(
      "What is the Manager allowance?",
      [chunk]
    );

    expect(result.supported).toBe(false);
    expect(result.citations).toEqual([]);
    expect(createCompletion).toHaveBeenCalledTimes(2);
  });

  it("rejects non-contiguous quotations", async () => {
    createCompletion.mockResolvedValue(
      mockResponse({
        citations: [
          {
            sourceId: 1,
            quote: "Grade Hotel Meals\nManager 4300 900",
          },
        ],
      })
    );

    const result = await generateAnswer(
      "What is the Manager allowance?",
      [chunk]
    );

    expect(result.supported).toBe(false);
    expect(result.citations).toEqual([]);
  });

  it("accepts separate valid quotations from one chunk", async () => {
    createCompletion.mockResolvedValue(
      mockResponse({
        citations: [
          {
            sourceId: 1,
            quote: "Grade Hotel Meals",
          },
          {
            sourceId: 1,
            quote: "Manager 4300 900",
          },
        ],
      })
    );

    const result = await generateAnswer(
      "What is the Manager allowance?",
      [chunk]
    );

    expect(result.supported).toBe(true);
    expect(result.citations).toHaveLength(1);

    expect(result.citations[0].excerpt).toContain(
      "Grade Hotel Meals"
    );

    expect(result.citations[0].excerpt).toContain(
      "Manager 4300 900"
    );
  });

  it("recovers from an invalid quotation on retry", async () => {
    createCompletion
      .mockResolvedValueOnce(
        mockResponse({
          citations: [
            {
              sourceId: 1,
              quote: "Invented evidence",
            },
          ],
        })
      )
      .mockResolvedValueOnce(mockResponse());

    const result = await generateAnswer(
      "What is the Manager allowance?",
      [chunk]
    );

    expect(result.supported).toBe(true);
    expect(createCompletion).toHaveBeenCalledTimes(2);
  });

  it("rejects nonexistent source references", async () => {
    createCompletion.mockResolvedValue(
      mockResponse({
        citations: [
          {
            sourceId: 999,
            quote: "Manager 4300 900",
          },
        ],
      })
    );

    const result = await generateAnswer(
      "What is the Manager allowance?",
      [chunk]
    );

    expect(result.supported).toBe(false);
    expect(result.citations).toEqual([]);
  });

  it("calculates results instead of trusting model arithmetic", async () => {
    createCompletion.mockResolvedValue(
      mockResponse({
        answer: "The total is 9999.",
        calculation: {
          operation: "ADD",
          operands: [4300, 900],
          unit: "INR",
        },
      })
    );

    const result = await generateAnswer(
      "What is the combined Manager allowance?",
      [chunk]
    );

    expect(result.supported).toBe(true);
    expect(result.answer).toContain("5,200 INR");
    expect(result.answer).not.toContain("9999");
  });

  it("rejects invented calculation operands", async () => {
    createCompletion.mockResolvedValue(
      mockResponse({
        answer: "",
        calculation: {
          operation: "ADD",
          operands: [4300, 9999],
          unit: "INR",
        },
      })
    );

    const result = await generateAnswer(
      "What is the combined Manager allowance?",
      [chunk]
    );

    expect(result.supported).toBe(false);
    expect(result.citations).toEqual([]);
  });

  it("rejects supported answers without citations", async () => {
    createCompletion.mockResolvedValue(
      mockResponse({
        citations: [],
      })
    );

    const result = await generateAnswer(
      "What is the Manager allowance?",
      [chunk]
    );

    expect(result.supported).toBe(false);
  });

  it("does not call OpenAI without retrieved evidence", async () => {
    const result = await generateAnswer(
      "What is the CEO salary?",
      []
    );

    expect(result.supported).toBe(false);
    expect(result.citations).toEqual([]);
    expect(createCompletion).not.toHaveBeenCalled();
  });
});