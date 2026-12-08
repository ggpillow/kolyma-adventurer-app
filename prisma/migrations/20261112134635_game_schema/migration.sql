/*
  Warnings:

  - You are about to drop the `User` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('LOBBY', 'PLAYING', 'FINISHED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "GamePhase" AS ENUM ('ADVENTURE', 'HEROES', 'PURSUERS');

-- CreateEnum
CREATE TYPE "ParticipantRole" AS ENUM ('CREATOR', 'PLAYER');

-- CreateEnum
CREATE TYPE "TileColor" AS ENUM ('GREEN', 'YELLOW', 'ORANGE', 'RED');

-- CreateEnum
CREATE TYPE "EnemyType" AS ENUM ('WEAK', 'DANGEROUS');

-- CreateEnum
CREATE TYPE "CardKind" AS ENUM ('RESOURCE', 'WATER', 'ITEM', 'TREASURE');

-- CreateEnum
CREATE TYPE "EffectType" AS ENUM ('POSITIVE', 'NEGATIVE');

-- CreateEnum
CREATE TYPE "EncounterKind" AS ENUM ('ENEMY', 'ANCIENT');

-- CreateEnum
CREATE TYPE "EncounterStatus" AS ENUM ('ACTIVE', 'VICTORY', 'DEFEAT', 'FLED');

-- DropTable
DROP TABLE "User";

-- CreateTable
CREATE TABLE "Effect" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "type" "EffectType" NOT NULL,

    CONSTRAINT "Effect_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Resource" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isJoker" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Resource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Item" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "durability" INTEGER NOT NULL DEFAULT 1,
    "isBackpack" BOOLEAN NOT NULL DEFAULT false,
    "freeToUse" BOOLEAN NOT NULL DEFAULT false,
    "needsWater" BOOLEAN NOT NULL DEFAULT false,
    "effectId" TEXT,

    CONSTRAINT "Item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Treasure" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "singleUse" BOOLEAN NOT NULL DEFAULT true,
    "effectId" TEXT,

    CONSTRAINT "Treasure_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Recipe" (
    "id" TEXT NOT NULL,
    "resultItemId" TEXT NOT NULL,
    "energyCost" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "Recipe_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecipeIngredient" (
    "id" TEXT NOT NULL,
    "recipeId" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "RecipeIngredient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Enemy" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "EnemyType" NOT NULL,
    "healthPerPlayer" INTEGER NOT NULL DEFAULT 1,
    "isNameless" BOOLEAN NOT NULL DEFAULT false,
    "reward" TEXT,
    "description" TEXT,
    "adventureId" TEXT,

    CONSTRAINT "Enemy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventCard" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "targetAll" BOOLEAN NOT NULL DEFAULT false,
    "adventureId" TEXT,
    "effectId" TEXT,

    CONSTRAINT "EventCard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Adventure" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "difficulty" INTEGER NOT NULL DEFAULT 1,
    "minPlayers" INTEGER NOT NULL DEFAULT 2,
    "maxPlayers" INTEGER NOT NULL DEFAULT 5,
    "campsiteCount" INTEGER NOT NULL DEFAULT 3,
    "schemeImageUrl" TEXT,
    "schemeNotes" TEXT,

    CONSTRAINT "Adventure_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Paragraph" (
    "id" TEXT NOT NULL,
    "adventureId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "storySymbol" TEXT,
    "title" TEXT,
    "text" TEXT NOT NULL,

    CONSTRAINT "Paragraph_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Choice" (
    "id" TEXT NOT NULL,
    "paragraphId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "nextNumber" INTEGER,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Choice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ending" (
    "id" TEXT NOT NULL,
    "adventureId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "isVictory" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Ending_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Epigraph" (
    "id" TEXT NOT NULL,
    "adventureId" TEXT,
    "text" TEXT NOT NULL,
    "author" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Epigraph_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AncientCard" (
    "id" TEXT NOT NULL,
    "adventureId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "health" INTEGER,
    "description" TEXT NOT NULL,

    CONSTRAINT "AncientCard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Character" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT,
    "bio" TEXT,
    "maxHealth" INTEGER NOT NULL DEFAULT 10,
    "maxEnergy" INTEGER NOT NULL DEFAULT 10,
    "carryingCapacity" INTEGER NOT NULL DEFAULT 5,
    "skills" TEXT,
    "startingItemId" TEXT,

    CONSTRAINT "Character_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CharacterThought" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "phase" "GamePhase",
    "minRound" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "CharacterThought_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "adventureId" TEXT NOT NULL,
    "status" "SessionStatus" NOT NULL DEFAULT 'LOBBY',
    "round" INTEGER NOT NULL DEFAULT 1,
    "phase" "GamePhase" NOT NULL DEFAULT 'ADVENTURE',
    "leaderSeat" INTEGER NOT NULL DEFAULT 0,
    "currentParagraphNo" INTEGER,
    "campsitesCollected" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Participant" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "seat" INTEGER NOT NULL,
    "role" "ParticipantRole" NOT NULL DEFAULT 'PLAYER',
    "token" TEXT NOT NULL,
    "connected" BOOLEAN NOT NULL DEFAULT false,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Participant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CharacterState" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "health" INTEGER NOT NULL,
    "energy" INTEGER NOT NULL,
    "traumas" INTEGER NOT NULL DEFAULT 0,
    "eliminated" BOOLEAN NOT NULL DEFAULT false,
    "eliminationReason" TEXT,
    "hasBackpack" BOOLEAN NOT NULL DEFAULT false,
    "actionsLeft" INTEGER NOT NULL DEFAULT 2,
    "exchangeUsed" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "CharacterState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InventoryCard" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "kind" "CardKind" NOT NULL,
    "resourceId" TEXT,
    "itemId" TEXT,
    "treasureId" TEXT,
    "durabilityLeft" INTEGER,
    "consumed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InventoryCard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vote" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "paragraphNo" INTEGER NOT NULL,
    "choiceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Vote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Decision" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "round" INTEGER NOT NULL,
    "paragraphNo" INTEGER NOT NULL,
    "choiceId" TEXT NOT NULL,
    "decidedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Decision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TimelineEntry" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "round" INTEGER NOT NULL,
    "phase" "GamePhase" NOT NULL,
    "paragraphNo" INTEGER,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TimelineEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Encounter" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "kind" "EncounterKind" NOT NULL,
    "status" "EncounterStatus" NOT NULL DEFAULT 'ACTIVE',
    "healthRemaining" INTEGER NOT NULL,
    "round" INTEGER NOT NULL,
    "enemyId" TEXT,
    "ancientId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Encounter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EncounterAttack" (
    "id" TEXT NOT NULL,
    "encounterId" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "characterStateId" TEXT,
    "white" INTEGER NOT NULL,
    "black" INTEGER NOT NULL,
    "damageToEnemy" INTEGER NOT NULL DEFAULT 0,
    "damageToCharacter" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EncounterAttack_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PursuerToken" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "label" TEXT,
    "locationNote" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PursuerToken_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Effect_type_idx" ON "Effect"("type");

-- CreateIndex
CREATE UNIQUE INDEX "Resource_name_key" ON "Resource"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Item_name_key" ON "Item"("name");

-- CreateIndex
CREATE INDEX "Item_isBackpack_idx" ON "Item"("isBackpack");

-- CreateIndex
CREATE UNIQUE INDEX "Treasure_name_key" ON "Treasure"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Recipe_resultItemId_key" ON "Recipe"("resultItemId");

-- CreateIndex
CREATE UNIQUE INDEX "RecipeIngredient_recipeId_resourceId_key" ON "RecipeIngredient"("recipeId", "resourceId");

-- CreateIndex
CREATE INDEX "Enemy_type_idx" ON "Enemy"("type");

-- CreateIndex
CREATE INDEX "EventCard_adventureId_idx" ON "EventCard"("adventureId");

-- CreateIndex
CREATE UNIQUE INDEX "Adventure_slug_key" ON "Adventure"("slug");

-- CreateIndex
CREATE INDEX "Paragraph_adventureId_idx" ON "Paragraph"("adventureId");

-- CreateIndex
CREATE UNIQUE INDEX "Paragraph_adventureId_number_key" ON "Paragraph"("adventureId", "number");

-- CreateIndex
CREATE INDEX "Choice_paragraphId_idx" ON "Choice"("paragraphId");

-- CreateIndex
CREATE UNIQUE INDEX "Ending_adventureId_number_key" ON "Ending"("adventureId", "number");

-- CreateIndex
CREATE INDEX "Epigraph_adventureId_idx" ON "Epigraph"("adventureId");

-- CreateIndex
CREATE INDEX "AncientCard_adventureId_idx" ON "AncientCard"("adventureId");

-- CreateIndex
CREATE UNIQUE INDEX "Character_name_key" ON "Character"("name");

-- CreateIndex
CREATE INDEX "CharacterThought_characterId_idx" ON "CharacterThought"("characterId");

-- CreateIndex
CREATE UNIQUE INDEX "Session_code_key" ON "Session"("code");

-- CreateIndex
CREATE INDEX "Session_status_idx" ON "Session"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Participant_token_key" ON "Participant"("token");

-- CreateIndex
CREATE INDEX "Participant_sessionId_idx" ON "Participant"("sessionId");

-- CreateIndex
CREATE UNIQUE INDEX "Participant_sessionId_seat_key" ON "Participant"("sessionId", "seat");

-- CreateIndex
CREATE INDEX "CharacterState_sessionId_idx" ON "CharacterState"("sessionId");

-- CreateIndex
CREATE INDEX "CharacterState_participantId_idx" ON "CharacterState"("participantId");

-- CreateIndex
CREATE UNIQUE INDEX "CharacterState_sessionId_characterId_key" ON "CharacterState"("sessionId", "characterId");

-- CreateIndex
CREATE INDEX "InventoryCard_participantId_idx" ON "InventoryCard"("participantId");

-- CreateIndex
CREATE INDEX "InventoryCard_sessionId_idx" ON "InventoryCard"("sessionId");

-- CreateIndex
CREATE INDEX "Vote_sessionId_paragraphNo_idx" ON "Vote"("sessionId", "paragraphNo");

-- CreateIndex
CREATE UNIQUE INDEX "Vote_sessionId_paragraphNo_participantId_key" ON "Vote"("sessionId", "paragraphNo", "participantId");

-- CreateIndex
CREATE INDEX "Decision_sessionId_idx" ON "Decision"("sessionId");

-- CreateIndex
CREATE UNIQUE INDEX "Decision_sessionId_round_paragraphNo_key" ON "Decision"("sessionId", "round", "paragraphNo");

-- CreateIndex
CREATE INDEX "TimelineEntry_sessionId_idx" ON "TimelineEntry"("sessionId");

-- CreateIndex
CREATE INDEX "Encounter_sessionId_status_idx" ON "Encounter"("sessionId", "status");

-- CreateIndex
CREATE INDEX "EncounterAttack_encounterId_idx" ON "EncounterAttack"("encounterId");

-- CreateIndex
CREATE INDEX "PursuerToken_sessionId_idx" ON "PursuerToken"("sessionId");

-- AddForeignKey
ALTER TABLE "Item" ADD CONSTRAINT "Item_effectId_fkey" FOREIGN KEY ("effectId") REFERENCES "Effect"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Treasure" ADD CONSTRAINT "Treasure_effectId_fkey" FOREIGN KEY ("effectId") REFERENCES "Effect"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recipe" ADD CONSTRAINT "Recipe_resultItemId_fkey" FOREIGN KEY ("resultItemId") REFERENCES "Item"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecipeIngredient" ADD CONSTRAINT "RecipeIngredient_recipeId_fkey" FOREIGN KEY ("recipeId") REFERENCES "Recipe"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecipeIngredient" ADD CONSTRAINT "RecipeIngredient_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "Resource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Enemy" ADD CONSTRAINT "Enemy_adventureId_fkey" FOREIGN KEY ("adventureId") REFERENCES "Adventure"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventCard" ADD CONSTRAINT "EventCard_adventureId_fkey" FOREIGN KEY ("adventureId") REFERENCES "Adventure"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventCard" ADD CONSTRAINT "EventCard_effectId_fkey" FOREIGN KEY ("effectId") REFERENCES "Effect"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Paragraph" ADD CONSTRAINT "Paragraph_adventureId_fkey" FOREIGN KEY ("adventureId") REFERENCES "Adventure"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Choice" ADD CONSTRAINT "Choice_paragraphId_fkey" FOREIGN KEY ("paragraphId") REFERENCES "Paragraph"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ending" ADD CONSTRAINT "Ending_adventureId_fkey" FOREIGN KEY ("adventureId") REFERENCES "Adventure"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Epigraph" ADD CONSTRAINT "Epigraph_adventureId_fkey" FOREIGN KEY ("adventureId") REFERENCES "Adventure"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AncientCard" ADD CONSTRAINT "AncientCard_adventureId_fkey" FOREIGN KEY ("adventureId") REFERENCES "Adventure"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Character" ADD CONSTRAINT "Character_startingItemId_fkey" FOREIGN KEY ("startingItemId") REFERENCES "Item"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CharacterThought" ADD CONSTRAINT "CharacterThought_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_adventureId_fkey" FOREIGN KEY ("adventureId") REFERENCES "Adventure"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Participant" ADD CONSTRAINT "Participant_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CharacterState" ADD CONSTRAINT "CharacterState_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CharacterState" ADD CONSTRAINT "CharacterState_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "Participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CharacterState" ADD CONSTRAINT "CharacterState_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryCard" ADD CONSTRAINT "InventoryCard_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryCard" ADD CONSTRAINT "InventoryCard_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "Participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryCard" ADD CONSTRAINT "InventoryCard_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "Resource"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryCard" ADD CONSTRAINT "InventoryCard_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryCard" ADD CONSTRAINT "InventoryCard_treasureId_fkey" FOREIGN KEY ("treasureId") REFERENCES "Treasure"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vote" ADD CONSTRAINT "Vote_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vote" ADD CONSTRAINT "Vote_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "Participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vote" ADD CONSTRAINT "Vote_choiceId_fkey" FOREIGN KEY ("choiceId") REFERENCES "Choice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Decision" ADD CONSTRAINT "Decision_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Decision" ADD CONSTRAINT "Decision_choiceId_fkey" FOREIGN KEY ("choiceId") REFERENCES "Choice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Decision" ADD CONSTRAINT "Decision_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "Participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimelineEntry" ADD CONSTRAINT "TimelineEntry_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Encounter" ADD CONSTRAINT "Encounter_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Encounter" ADD CONSTRAINT "Encounter_enemyId_fkey" FOREIGN KEY ("enemyId") REFERENCES "Enemy"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Encounter" ADD CONSTRAINT "Encounter_ancientId_fkey" FOREIGN KEY ("ancientId") REFERENCES "AncientCard"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EncounterAttack" ADD CONSTRAINT "EncounterAttack_encounterId_fkey" FOREIGN KEY ("encounterId") REFERENCES "Encounter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EncounterAttack" ADD CONSTRAINT "EncounterAttack_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "Participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EncounterAttack" ADD CONSTRAINT "EncounterAttack_characterStateId_fkey" FOREIGN KEY ("characterStateId") REFERENCES "CharacterState"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PursuerToken" ADD CONSTRAINT "PursuerToken_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE CASCADE ON UPDATE CASCADE;
