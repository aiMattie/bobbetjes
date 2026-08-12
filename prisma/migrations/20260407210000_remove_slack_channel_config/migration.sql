-- DropForeignKey (remove relation to slack_channel_configs)
ALTER TABLE IF EXISTS "slack_thread_mappings" DROP CONSTRAINT IF EXISTS "slack_thread_mappings_slackChannelId_fkey";

-- DropTable (only the config table — slack_thread_mappings is still used)
DROP TABLE IF EXISTS "slack_channel_configs";
