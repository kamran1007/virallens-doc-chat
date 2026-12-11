import {
  describe,
  expect,
  it,
} from "vitest";

import {
  executeCalculation,
} from "../src/rag/calculator.js";

describe("Deterministic RAG calculator", () => {
  it("calculates Manager reimbursement correctly", () => {
    expect(
      executeCalculation({
        operation: "ADD",
        operands: [5800, 1250],
      })
    ).toBe(7050);
  });

  it("calculates Director reimbursement correctly", () => {
    expect(
      executeCalculation({
        operation: "ADD",
        operands: [8900, 1800],
      })
    ).toBe(10700);
  });

  it("calculates hotel reimbursement difference", () => {
    expect(
      executeCalculation({
        operation: "SUBTRACT",
        operands: [5800, 3200],
      })
    ).toBe(2600);
  });

  it("calculates percentage increase", () => {
    expect(
      executeCalculation({
        operation: "PERCENTAGE_CHANGE",
        operands: [3200, 5800],
      })
    ).toBeCloseTo(81.25);
  });

  it("supports unrelated numerical values", () => {
    expect(
      executeCalculation({
        operation: "ADD",
        operands: [137, 286, 419],
      })
    ).toBe(842);
  });

  it("supports multiplication", () => {
    expect(
      executeCalculation({
        operation: "MULTIPLY",
        operands: [125, 8],
      })
    ).toBe(1000);
  });

  it("supports division", () => {
    expect(
      executeCalculation({
        operation: "DIVIDE",
        operands: [100, 4],
      })
    ).toBe(25);
  });

  it("supports averages", () => {
    expect(
      executeCalculation({
        operation: "AVERAGE",
        operands: [10, 20, 30],
      })
    ).toBe(20);
  });

  it("rejects division by zero", () => {
    expect(() =>
      executeCalculation({
        operation: "DIVIDE",
        operands: [100, 0],
      })
    ).toThrow("Division by zero");
  });

  it("rejects percentage change from zero", () => {
    expect(() =>
      executeCalculation({
        operation: "PERCENTAGE_CHANGE",
        operands: [0, 100],
      })
    ).toThrow();
  });

  it("rejects invalid operand counts", () => {
    expect(() =>
      executeCalculation({
        operation: "SUBTRACT",
        operands: [10, 20, 30],
      })
    ).toThrow();
  });

  it("rejects non-finite operands", () => {
    expect(() =>
      executeCalculation({
        operation: "ADD",
        operands: [Infinity, 100],
      })
    ).toThrow();
  });

  it("rejects non-finite calculation results", () => {
    expect(() =>
      executeCalculation({
        operation: "MULTIPLY",
        operands: [
          Number.MAX_VALUE,
          Number.MAX_VALUE,
        ],
      })
    ).toThrow();
  });
});