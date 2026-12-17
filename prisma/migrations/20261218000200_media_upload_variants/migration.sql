-- Media upload storage (hero background packs) — additive, no data loss.
CREATE TABLE "MediaVariant" (
    "id" TEXT NOT NULL,
    "packId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'hero',
    "variant" TEXT NOT NULL,
    "format" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "bytes" BYTEA NOT NULL,
    "size" INTEGER NOT NULL,
    "sourceName" TEXT,
    "uploadedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MediaVariant_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MediaVariant_packId_idx" ON "MediaVariant"("packId");
