-- Stop storing plaintext LLM API keys. Clear any pre-existing values and
-- relax the NOT NULL constraint so new inserts can write empty/null.
UPDATE "llm_api_keys" SET "keyFull" = '';
ALTER TABLE "llm_api_keys" ALTER COLUMN "keyFull" DROP NOT NULL;
UPDATE "llm_api_keys" SET "keyFull" = NULL;
