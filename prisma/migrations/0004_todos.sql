CREATE TABLE "Todo" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "notes" TEXT,
  "plannedDate" TEXT NOT NULL,
  "completedAt" DATETIME,
  "subgoalId" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "Todo_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Todo_subgoalId_fkey" FOREIGN KEY ("subgoalId") REFERENCES "Subgoal"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Todo_subgoalId_key" ON "Todo"("subgoalId");
CREATE INDEX "Todo_userId_plannedDate_idx" ON "Todo"("userId", "plannedDate");
