import {
  describe,
  expect,
  it,
} from "vitest";

import {
  extractEvidenceNumbers,
  validateCalculationOperands,
  buildCalculationAnswer,
} from "../src/rag/calculation-evidence.js";

describe("Calculation evidence validation", () => {
  it("extracts numbers from table rows", () => {
    expect(
      extractEvidenceNumbers(
        "Manager 5800 1250"
      )
    ).toEqual([5800, 1250]);
  });

  it("supports formatted numerical values", () => {
    expect(
      extractEvidenceNumbers(
        "Allowance: INR 5,800.50"
      )
    ).toEqual([5800.5]);
  });

  it("supports negative numerical values", () => {
    expect(
      extractEvidenceNumbers(
        "Temperature: -15 degrees"
      )
    ).toEqual([-15]);
  });

  it("accepts operands present in evidence", () => {
    expect(
      validateCalculationOperands(
        {
          operation: "ADD",
          operands: [5800, 1250],
        },
        ["Manager 5800 1250"]
      )
    ).toBe(true);
  });

  it("rejects invented operands", () => {
    expect(
      validateCalculationOperands(
        {
          operation: "ADD",
          operands: [5800, 999],
        },
        ["Manager 5800 1250"]
      )
    ).toBe(false);
  });

  it("rejects operands without evidence", () => {
    expect(
      validateCalculationOperands(
        {
          operation: "ADD",
          operands: [10, 20],
        },
        []
      )
    ).toBe(false);
  });

  it("does not accept partial numerical matches", () => {
    expect(
      validateCalculationOperands(
        {
          operation: "ADD",
          operands: [580, 125],
        },
        ["Manager 5800 1250"]
      )
    ).toBe(false);
  });

  it("constructs the correct Manager total", () => {
    expect(
      buildCalculationAnswer(
        {
          operation: "ADD",
          operands: [5800, 1250],
        },
        "INR"
      )
    ).toBe(
      "The calculated result is 7,050 INR (5,800 + 1,250)."
    );
  });

  it("constructs percentage results", () => {
    expect(
      buildCalculationAnswer(
        {
          operation: "PERCENTAGE_CHANGE",
          operands: [3200, 5800],
        },
        ""
      )
    ).toContain("81.25%");
  });

  it("constructs answers for unrelated values", () => {
    expect(
      buildCalculationAnswer(
        {
          operation: "ADD",
          operands: [43, 79],
        },
        "days"
      )
    ).toContain("122 days");
  });
});