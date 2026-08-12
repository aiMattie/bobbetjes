-- AlterTable
ALTER TABLE "projects" ADD COLUMN "slack_channel_id" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "projects_slack_channel_id_key" ON "projects"("slack_channel_id");
