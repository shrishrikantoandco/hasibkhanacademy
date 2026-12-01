import { Prisma, PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaUrl: string | undefined;
};

function createPrismaClient() {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

function isStaleClient(client: PrismaClient | undefined): boolean {
  if (!client) return false;
  return Object.keys(Prisma.ModelName).some((model) => {
    const delegate = model.charAt(0).toLowerCase() + model.slice(1);
    return !(delegate in client);
  });
}

const currentUrl = process.env.DATABASE_URL;
const existingClient = globalForPrisma.prisma;
const envChanged = Boolean(existingClient && globalForPrisma.prismaUrl !== currentUrl);

if (process.env.NODE_ENV !== "production" && (isStaleClient(existingClient) || envChanged)) {
  void existingClient?.$disconnect().catch(() => {});
  globalForPrisma.prisma = undefined;
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaUrl = currentUrl;
}
