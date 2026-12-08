-- CreateTable
CREATE TABLE "DiscoveredRecipe" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "recipeKey" TEXT NOT NULL,
    "discoveredBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiscoveredRecipe_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DiscoveredRecipe_sessionId_idx" ON "DiscoveredRecipe"("sessionId");

-- CreateIndex
CREATE UNIQUE INDEX "DiscoveredRecipe_sessionId_recipeKey_key" ON "DiscoveredRecipe"("sessionId", "recipeKey");
