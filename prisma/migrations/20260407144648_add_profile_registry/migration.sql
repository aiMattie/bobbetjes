-- AlterEnum (safe: skip if already exists)
DO $$ BEGIN
  ALTER TYPE "ConversationChannel" ADD VALUE 'slack';
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- DropIndex (safe)
DROP INDEX IF EXISTS "telegram_project_topics_projectId_idx";

-- AlterTable: drop defaults if they exist
DO $$ BEGIN
  ALTER TABLE "conversation_messages" ALTER COLUMN "id" DROP DEFAULT;
EXCEPTION WHEN others THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "conversation_summaries" ALTER COLUMN "id" DROP DEFAULT;
EXCEPTION WHEN others THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "conversation_threads" ALTER COLUMN "id" DROP DEFAULT;
EXCEPTION WHEN others THEN null;
END $$;

-- AlterTable: add columns to projects if not present
DO $$ BEGIN
  ALTER TABLE "projects" ADD COLUMN "clonePath" TEXT;
EXCEPTION WHEN duplicate_column THEN null;
END $$;
DO $$ BEGIN
  ALTER TABLE "projects" ADD COLUMN "githubBranch" TEXT DEFAULT 'main';
EXCEPTION WHEN duplicate_column THEN null;
END $$;
DO $$ BEGIN
  ALTER TABLE "projects" ADD COLUMN "githubOwner" TEXT;
EXCEPTION WHEN duplicate_column THEN null;
END $$;
DO $$ BEGIN
  ALTER TABLE "projects" ADD COLUMN "githubRepo" TEXT;
EXCEPTION WHEN duplicate_column THEN null;
END $$;
DO $$ BEGIN
  ALTER TABLE "projects" ADD COLUMN "githubUrl" TEXT;
EXCEPTION WHEN duplicate_column THEN null;
END $$;
DO $$ BEGIN
  ALTER TABLE "projects" ADD COLUMN "prNumber" INTEGER;
EXCEPTION WHEN duplicate_column THEN null;
END $$;
DO $$ BEGIN
  ALTER TABLE "projects" ADD COLUMN "prStatus" TEXT DEFAULT 'open';
EXCEPTION WHEN duplicate_column THEN null;
END $$;
DO $$ BEGIN
  ALTER TABLE "projects" ADD COLUMN "prUrl" TEXT;
EXCEPTION WHEN duplicate_column THEN null;
END $$;
DO $$ BEGIN
  ALTER TABLE "projects" ADD COLUMN "sourceType" TEXT NOT NULL DEFAULT 'intake';
EXCEPTION WHEN duplicate_column THEN null;
END $$;

-- CreateTable bobbetje_memories
CREATE TABLE IF NOT EXISTS "bobbetje_memories" (
    "id" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "department" TEXT NOT NULL,
    "subType" TEXT,
    "projectCount" INTEGER NOT NULL DEFAULT 0,
    "expertise" JSONB NOT NULL DEFAULT '[]',
    "learnedPatterns" JSONB NOT NULL DEFAULT '[]',
    "level" INTEGER NOT NULL DEFAULT 1,
    "totalXP" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bobbetje_memories_pkey" PRIMARY KEY ("id")
);

-- CreateTable slack_channel_configs (will be dropped by next migration)
CREATE TABLE IF NOT EXISTS "slack_channel_configs" (
    "id" UUID NOT NULL,
    "slackChannelId" TEXT NOT NULL,
    "channelName" TEXT NOT NULL,
    "department" "DepartmentType" NOT NULL,
    "subType" TEXT,
    "bobbetjeName" TEXT NOT NULL DEFAULT 'Bobbetje',
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "slack_channel_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable slack_thread_mappings (FK will be dropped by next migration)
CREATE TABLE IF NOT EXISTS "slack_thread_mappings" (
    "id" UUID NOT NULL,
    "slackChannelId" TEXT NOT NULL,
    "slackThreadTs" TEXT NOT NULL,
    "conversationThreadId" UUID NOT NULL,
    "projectId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "slack_thread_mappings_pkey" PRIMARY KEY ("id")
);

-- CreateTable profile_status
CREATE TABLE IF NOT EXISTS "profile_status" (
    "profile_id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "active_request_id" TEXT,
    "last_used_at" TIMESTAMP(3),
    "rate_limited_until" TIMESTAMP(3),
    "requests_today" INTEGER NOT NULL DEFAULT 0,
    "tokens_today" INTEGER NOT NULL DEFAULT 0,
    "last_reset_date" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "profile_status_pkey" PRIMARY KEY ("profile_id")
);

-- CreateTable profile_usage
CREATE TABLE IF NOT EXISTS "profile_usage" (
    "id" UUID NOT NULL,
    "profile_id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "request_id" TEXT,
    "tokens_used" INTEGER NOT NULL DEFAULT 0,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),
    "duration_ms" INTEGER,
    "success" BOOLEAN NOT NULL DEFAULT false,
    "exit_code" INTEGER,
    "rate_limited" BOOLEAN NOT NULL DEFAULT false,
    "error" TEXT,

    CONSTRAINT "profile_usage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex (safe)
CREATE INDEX IF NOT EXISTS "bobbetje_memories_companyId_idx" ON "bobbetje_memories"("companyId");
CREATE UNIQUE INDEX IF NOT EXISTS "bobbetje_memories_companyId_department_subType_key" ON "bobbetje_memories"("companyId", "department", "subType");
CREATE UNIQUE INDEX IF NOT EXISTS "slack_channel_configs_slackChannelId_key" ON "slack_channel_configs"("slackChannelId");
CREATE INDEX IF NOT EXISTS "slack_thread_mappings_conversationThreadId_idx" ON "slack_thread_mappings"("conversationThreadId");
CREATE INDEX IF NOT EXISTS "slack_thread_mappings_projectId_idx" ON "slack_thread_mappings"("projectId");
CREATE UNIQUE INDEX IF NOT EXISTS "slack_thread_mappings_slackChannelId_slackThreadTs_key" ON "slack_thread_mappings"("slackChannelId", "slackThreadTs");
CREATE INDEX IF NOT EXISTS "profile_usage_profile_id_idx" ON "profile_usage"("profile_id");
CREATE INDEX IF NOT EXISTS "profile_usage_started_at_idx" ON "profile_usage"("started_at");

-- AddForeignKey (safe)
DO $$ BEGIN
  ALTER TABLE "bobbetje_memories" ADD CONSTRAINT "bobbetje_memories_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "slack_thread_mappings" ADD CONSTRAINT "slack_thread_mappings_slackChannelId_fkey" FOREIGN KEY ("slackChannelId") REFERENCES "slack_channel_configs"("slackChannelId") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;
