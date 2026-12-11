import { PrismaClient } from "@prisma/client";
import "./env.js";

export const prisma = new PrismaClient({
  log: ["warn", "error"],
});

export async function connectDatabase(): Promise<void> {
  await prisma.$connect();

  console.log("PostgreSQL connected successfully");
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}