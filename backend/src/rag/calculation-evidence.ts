import {
  executeCalculation,
  type Calculation,
} from "./calculator.js";

export function extractEvidenceNumbers(
  evidence: string
): number[] {
  const matches = evidence.match(
    /[-+]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/g
  );

  if (!matches) {
    return [];
  }

  return matches
    .map((value) =>
      Number(value.replace(/,/g, ""))
    )
    .filter(Number.isFinite);
}

export function validateCalculationOperands(
  calculation: Calculation,
  evidenceQuotes: string[]
): boolean {
  const evidenceNumbers = evidenceQuotes.flatMap(
    extractEvidenceNumbers
  );

  return calculation.operands.every(
    (operand) => evidenceNumbers.includes(operand)
  );
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 6,
  }).format(value);
}

export function buildCalculationAnswer(
  calculation: Calculation,
  unit: string
): string {
  const result = executeCalculation(calculation);

  const operands =
    calculation.operands.map(formatNumber);

  const [first, second] = operands;

  const formattedResult = formatNumber(result);

  const resultUnit =
    calculation.operation === "PERCENTAGE_CHANGE"
      ? "%"
      : unit.trim();

  const displayResult =
    resultUnit === "%"
      ? `${formattedResult}%`
      : resultUnit
        ? `${formattedResult} ${resultUnit}`
        : formattedResult;

  let expression: string;

  switch (calculation.operation) {
    case "ADD":
      expression = operands.join(" + ");
      break;

    case "SUBTRACT":
      expression = `${first} - ${second}`;
      break;

    case "MULTIPLY":
      expression = operands.join(" × ");
      break;

    case "DIVIDE":
      expression = `${first} ÷ ${second}`;
      break;

    case "PERCENTAGE_CHANGE":
      expression =
        `((${second} - ${first}) ÷ ${first}) × 100`;
      break;

    case "AVERAGE":
      expression =
        `(${operands.join(" + ")}) ÷ ${operands.length}`;
      break;
  }

  return `The calculated result is ${displayResult} (${expression}).`;
}