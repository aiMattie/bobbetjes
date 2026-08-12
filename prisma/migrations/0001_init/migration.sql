-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "DepartmentType" AS ENUM ('sales', 'product_owner', 'scrum_master', 'design', 'developer', 'qa', 'devops', 'marketing', 'hr', 'legal', 'finance', 'support', 'data_analytics', 'project_management', 'rd');

-- CreateEnum
CREATE TYPE "DepartmentStatus" AS ENUM ('inactive', 'activating', 'active', 'busy', 'blocked', 'celebrating');

-- CreateEnum
CREATE TYPE "MoodType" AS ENUM ('happy', 'focused', 'neutral', 'stressed', 'confused', 'celebrating');

-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('intake', 'planning', 'in_progress', 'review', 'deploying', 'delivered', 'support', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('backlog', 'todo', 'in_progress', 'review', 'done');

-- CreateEnum
CREATE TYPE "MessageRole" AS ENUM ('user', 'assistant', 'system', 'agent');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "avatarUrl" TEXT,
    "apiKeys" JSONB NOT NULL DEFAULT '{}',
    "preferredLlm" TEXT,
    "subscription" TEXT NOT NULL DEFAULT 'free',
    "totalProjects" INTEGER NOT NULL DEFAULT 0,
    "totalRevenue" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "achievements" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "companies" (
    "id" UUID NOT NULL,
    "ownerId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 1,
    "experience" INTEGER NOT NULL DEFAULT 0,
    "budget" DECIMAL(12,2) NOT NULL DEFAULT 10000,
    "reputation" DOUBLE PRECISION NOT NULL DEFAULT 50.0,
    "buildingLayout" JSONB NOT NULL DEFAULT '{}',
    "buildingLevel" INTEGER NOT NULL DEFAULT 1,
    "upgrades" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "departments" (
    "id" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "type" "DepartmentType" NOT NULL,
    "status" "DepartmentStatus" NOT NULL DEFAULT 'inactive',
    "positionX" INTEGER NOT NULL DEFAULT 0,
    "positionY" INTEGER NOT NULL DEFAULT 0,
    "floor" INTEGER NOT NULL DEFAULT 0,
    "agentConfig" JSONB NOT NULL DEFAULT '{}',
    "activatedAt" TIMESTAMP(3),

    CONSTRAINT "departments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bobbetjes" (
    "id" UUID NOT NULL,
    "departmentId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "spriteConfig" JSONB NOT NULL DEFAULT '{}',
    "mood" "MoodType" NOT NULL DEFAULT 'neutral',
    "experience" INTEGER NOT NULL DEFAULT 0,
    "level" INTEGER NOT NULL DEFAULT 1,
    "productivity" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "specialization" TEXT,
    "llmProvider" TEXT,
    "personality" JSONB NOT NULL DEFAULT '{}',
    "tasksCompleted" INTEGER NOT NULL DEFAULT 0,
    "bugsFound" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bobbetjes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "projects" (
    "id" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "requirements" JSONB NOT NULL DEFAULT '[]',
    "status" "ProjectStatus" NOT NULL DEFAULT 'intake',
    "currentSprint" INTEGER NOT NULL DEFAULT 0,
    "totalSprints" INTEGER NOT NULL DEFAULT 1,
    "budgetAllocated" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "budgetSpent" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "clientRating" DOUBLE PRECISION,
    "bugsTotal" INTEGER NOT NULL DEFAULT 0,
    "bugsResolved" INTEGER NOT NULL DEFAULT 0,
    "deliverables" JSONB NOT NULL DEFAULT '[]',
    "startedAt" TIMESTAMP(3),
    "deadline" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tasks" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "bobbetjeId" UUID,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "TaskStatus" NOT NULL DEFAULT 'backlog',
    "sprint" INTEGER NOT NULL DEFAULT 0,
    "storyPoints" INTEGER NOT NULL DEFAULT 1,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "userStory" TEXT,
    "acceptanceCriteria" JSONB NOT NULL DEFAULT '[]',
    "output" JSONB,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "messages" (
    "id" UUID NOT NULL,
    "projectId" UUID,
    "departmentId" UUID,
    "bobbetjeId" UUID,
    "role" "MessageRole" NOT NULL,
    "content" TEXT NOT NULL,
    "messageType" TEXT,
    "llmProvider" TEXT,
    "tokensUsed" INTEGER NOT NULL DEFAULT 0,
    "cost" DECIMAL(10,6) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "api_usages" (
    "id" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "projectId" UUID,
    "departmentId" UUID,
    "llmProvider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "tokensInput" INTEGER NOT NULL DEFAULT 0,
    "tokensOutput" INTEGER NOT NULL DEFAULT 0,
    "cost" DECIMAL(10,6) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "api_usages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "companies_ownerId_idx" ON "companies"("ownerId");

-- CreateIndex
CREATE INDEX "departments_companyId_idx" ON "departments"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "departments_companyId_type_key" ON "departments"("companyId", "type");

-- CreateIndex
CREATE INDEX "bobbetjes_departmentId_idx" ON "bobbetjes"("departmentId");

-- CreateIndex
CREATE INDEX "projects_companyId_idx" ON "projects"("companyId");

-- CreateIndex
CREATE INDEX "projects_status_idx" ON "projects"("status");

-- CreateIndex
CREATE INDEX "tasks_projectId_idx" ON "tasks"("projectId");

-- CreateIndex
CREATE INDEX "tasks_bobbetjeId_idx" ON "tasks"("bobbetjeId");

-- CreateIndex
CREATE INDEX "tasks_status_idx" ON "tasks"("status");

-- CreateIndex
CREATE INDEX "messages_projectId_idx" ON "messages"("projectId");

-- CreateIndex
CREATE INDEX "messages_departmentId_idx" ON "messages"("departmentId");

-- CreateIndex
CREATE INDEX "messages_bobbetjeId_idx" ON "messages"("bobbetjeId");

-- CreateIndex
CREATE INDEX "messages_createdAt_idx" ON "messages"("createdAt");

-- CreateIndex
CREATE INDEX "api_usages_companyId_idx" ON "api_usages"("companyId");

-- CreateIndex
CREATE INDEX "api_usages_createdAt_idx" ON "api_usages"("createdAt");

-- CreateIndex
CREATE INDEX "api_usages_llmProvider_idx" ON "api_usages"("llmProvider");

-- AddForeignKey
ALTER TABLE "companies" ADD CONSTRAINT "companies_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "departments" ADD CONSTRAINT "departments_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bobbetjes" ADD CONSTRAINT "bobbetjes_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "departments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_bobbetjeId_fkey" FOREIGN KEY ("bobbetjeId") REFERENCES "bobbetjes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "departments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_bobbetjeId_fkey" FOREIGN KEY ("bobbetjeId") REFERENCES "bobbetjes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_usages" ADD CONSTRAINT "api_usages_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
