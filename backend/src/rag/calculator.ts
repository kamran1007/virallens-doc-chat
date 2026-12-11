import { z } from "zod";

export const calculationSchema = z.object({
  operation: z.enum([
    "ADD",
    "SUBTRACT",
    "MULTIPLY",
    "DIVIDE",
    "PERCENTAGE_CHANGE",
    "AVERAGE",
  ]),

  operands: z
    .array(z.number().finite())
    .min(2)
    .max(20),
});

export type Calculation = z.infer<
  typeof calculationSchema
>;

export function executeCalculation(
  calculation: Calculation
): number {
  const { operation, operands } =
    calculationSchema.parse(calculation);

  const [first, second] = operands;

  let result: number;

  switch (operation) {
    case "ADD":
      result = operands.reduce(
        (sum, value) => sum + value,
        0
      );
      break;

    case "SUBTRACT":
      requireTwoOperands(operands);
      result = first - second;
      break;

    case "MULTIPLY":
      result = operands.reduce(
        (product, value) => product * value,
        1
      );
      break;

    case "DIVIDE":
      requireTwoOperands(operands);

      if (second === 0) {
        throw new Error("Division by zero");
      }

      result = first / second;
      break;

    case "PERCENTAGE_CHANGE":
      requireTwoOperands(operands);

      if (first === 0) {
        throw new Error(
          "Percentage change from zero is undefined"
        );
      }

      result =
        ((second - first) / first) * 100;

      break;

    case "AVERAGE":
      result =
        operands.reduce(
          (sum, value) => sum + value,
          0
        ) / operands.length;

      break;
  }

  if (!Number.isFinite(result)) {
    throw new Error("Invalid calculation result");
  }

  return result;
}

function requireTwoOperands(
  operands: number[]
): void {
  if (operands.length !== 2) {
    throw new Error(
      "This operation requires exactly two operands"
    );
  }
}