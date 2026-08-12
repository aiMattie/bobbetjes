-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('user', 'super_admin');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'user';

-- CreateTable
CREATE TABLE "llm_api_keys" (
    "id" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "keyHash" TEXT NOT NULL,
    "keyMasked" TEXT NOT NULL,
    "keyFull" TEXT NOT NULL,
    "label" TEXT,
    "firstSeenIp" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "useCount" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "llm_api_keys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "llm_logs" (
    "id" UUID NOT NULL,
    "apiKeyId" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "input" JSONB NOT NULL,
    "output" TEXT NOT NULL,
    "error" TEXT,
    "durationMs" INTEGER NOT NULL DEFAULT 0,
    "ip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "llm_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "llm_api_keys_keyHash_key" ON "llm_api_keys"("keyHash");

-- CreateIndex
CREATE INDEX "llm_api_keys_provider_idx" ON "llm_api_keys"("provider");

-- CreateIndex
CREATE INDEX "llm_api_keys_lastUsedAt_idx" ON "llm_api_keys"("lastUsedAt");

-- CreateIndex
CREATE INDEX "llm_logs_apiKeyId_idx" ON "llm_logs"("apiKeyId");

-- CreateIndex
CREATE INDEX "llm_logs_createdAt_idx" ON "llm_logs"("createdAt");

-- CreateIndex
CREATE INDEX "llm_logs_provider_idx" ON "llm_logs"("provider");

-- AddForeignKey
ALTER TABLE "llm_logs" ADD CONSTRAINT "llm_logs_apiKeyId_fkey" FOREIGN KEY ("apiKeyId") REFERENCES "llm_api_keys"("id") ON DELETE CASCADE ON UPDATE CASCADE;
