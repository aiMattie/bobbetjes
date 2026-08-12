-- CreateTable
CREATE TABLE "user_oauth_tokens" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "accessTokenEnc" TEXT NOT NULL,
    "refreshTokenEnc" TEXT NOT NULL,
    "iv" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_oauth_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_oauth_tokens_userId_idx" ON "user_oauth_tokens"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "user_oauth_tokens_userId_provider_key" ON "user_oauth_tokens"("userId", "provider");

-- AddForeignKey
ALTER TABLE "user_oauth_tokens" ADD CONSTRAINT "user_oauth_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
