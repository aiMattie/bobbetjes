-- CreateEnum
CREATE TYPE "ConversationChannel" AS ENUM ('intake', 'orchestrator', 'pm', 'design', 'marketing', 'development', 'qa', 'feedback');

-- CreateEnum
CREATE TYPE "ConversationThreadStatus" AS ENUM ('active', 'completed', 'error');

-- CreateEnum
CREATE TYPE "ConversationMessageRole" AS ENUM ('system', 'user', 'assistant', 'bobbetje', 'orchestrator', 'klant');

-- CreateEnum
CREATE TYPE "ConversationMessageType" AS ENUM ('chat', 'llm_call', 'decision', 'clarification', 'handoff', 'task_start', 'task_complete', 'error', 'announcement');

-- CreateTable
CREATE TABLE "conversation_threads" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "projectId" UUID,
    "parentThreadId" UUID,
    "channel" "ConversationChannel" NOT NULL,
    "title" TEXT NOT NULL,
    "status" "ConversationThreadStatus" NOT NULL DEFAULT 'active',
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "conversation_threads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversation_messages" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "threadId" UUID NOT NULL,
    "parentMessageId" UUID,
    "sequence" INTEGER NOT NULL,
    "role" "ConversationMessageRole" NOT NULL,
    "sender" TEXT NOT NULL,
    "type" "ConversationMessageType" NOT NULL,
    "content" TEXT NOT NULL,
    "llmRequest" JSONB,
    "llmResponse" TEXT,
    "llmProvider" TEXT,
    "llmModel" TEXT,
    "tokensInput" INTEGER NOT NULL DEFAULT 0,
    "tokensOutput" INTEGER NOT NULL DEFAULT 0,
    "cost" DECIMAL(10,6) NOT NULL DEFAULT 0,
    "durationMs" INTEGER NOT NULL DEFAULT 0,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conversation_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversation_summaries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "threadId" UUID NOT NULL,
    "totalMessages" INTEGER NOT NULL DEFAULT 0,
    "totalTokensInput" INTEGER NOT NULL DEFAULT 0,
    "totalTokensOutput" INTEGER NOT NULL DEFAULT 0,
    "totalCost" DECIMAL(10,6) NOT NULL DEFAULT 0,
    "totalDurationMs" INTEGER NOT NULL DEFAULT 0,
    "departmentBreakdown" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "conversation_summaries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "conversation_threads_projectId_idx" ON "conversation_threads"("projectId");

-- CreateIndex
CREATE INDEX "conversation_threads_parentThreadId_idx" ON "conversation_threads"("parentThreadId");

-- CreateIndex
CREATE INDEX "conversation_threads_channel_idx" ON "conversation_threads"("channel");

-- CreateIndex
CREATE INDEX "conversation_threads_status_idx" ON "conversation_threads"("status");

-- CreateIndex
CREATE INDEX "conversation_messages_threadId_idx" ON "conversation_messages"("threadId");

-- CreateIndex
CREATE INDEX "conversation_messages_type_idx" ON "conversation_messages"("type");

-- CreateIndex
CREATE INDEX "conversation_messages_createdAt_idx" ON "conversation_messages"("createdAt");

-- CreateIndex
CREATE INDEX "conversation_messages_threadId_sequence_idx" ON "conversation_messages"("threadId", "sequence");

-- CreateIndex
CREATE UNIQUE INDEX "conversation_summaries_threadId_key" ON "conversation_summaries"("threadId");

-- AddForeignKey
ALTER TABLE "conversation_threads" ADD CONSTRAINT "conversation_threads_parentThreadId_fkey" FOREIGN KEY ("parentThreadId") REFERENCES "conversation_threads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_messages" ADD CONSTRAINT "conversation_messages_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "conversation_threads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_messages" ADD CONSTRAINT "conversation_messages_parentMessageId_fkey" FOREIGN KEY ("parentMessageId") REFERENCES "conversation_messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_summaries" ADD CONSTRAINT "conversation_summaries_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "conversation_threads"("id") ON DELETE CASCADE ON UPDATE CASCADE;
