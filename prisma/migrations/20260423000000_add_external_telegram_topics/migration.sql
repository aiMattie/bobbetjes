-- Topics owned by external callers (not bobbetjes Projects), used by /api/external/messages/send.
CREATE TABLE "external_telegram_topics" (
    "id"         UUID         NOT NULL DEFAULT gen_random_uuid(),
    "caller"     TEXT         NOT NULL,
    "topicName"  TEXT         NOT NULL,
    "topicId"    INTEGER      NOT NULL,
    "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "external_telegram_topics_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "external_telegram_topics_caller_topicName_key"
    ON "external_telegram_topics"("caller", "topicName");
