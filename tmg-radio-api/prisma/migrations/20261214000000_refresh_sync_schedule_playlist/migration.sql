-- Refresh tokens revogáveis/rotacionados
CREATE TABLE "refresh_tokens" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "replacedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "refresh_tokens_tokenHash_key" ON "refresh_tokens"("tokenHash");
CREATE INDEX "refresh_tokens_userId_idx" ON "refresh_tokens"("userId");
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Estado da sincronização com o AzuraCast
CREATE TABLE "sync_state" (
    "id" TEXT NOT NULL,
    "lastRunAt" TIMESTAMP(3),
    "lastSuccessAt" TIMESTAMP(3),
    "lastError" TEXT,
    "details" JSONB,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "sync_state_pkey" PRIMARY KEY ("id")
);

-- Grade pode apontar para uma playlist (conteúdo que entra no ar no horário)
ALTER TABLE "schedules" ADD COLUMN "playlistId" TEXT;
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_playlistId_fkey"
    FOREIGN KEY ("playlistId") REFERENCES "playlists"("id") ON DELETE SET NULL ON UPDATE CASCADE;
