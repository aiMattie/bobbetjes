-- CreateTable
CREATE TABLE "telegram_project_topics" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "topicId" INTEGER NOT NULL,
    "topicName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "telegram_project_topics_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "telegram_project_topics_projectId_key" ON "telegram_project_topics"("projectId");

-- CreateIndex
CREATE INDEX "telegram_project_topics_projectId_idx" ON "telegram_project_topics"("projectId");

-- AddForeignKey
ALTER TABLE "telegram_project_topics" ADD CONSTRAINT "telegram_project_topics_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
