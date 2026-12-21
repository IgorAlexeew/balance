-- AlterTable
ALTER TABLE "Session" ADD COLUMN "mailExpiresAt" DATETIME;
ALTER TABLE "Session" ADD COLUMN "mailStateHash" TEXT;
ALTER TABLE "Session" ADD COLUMN "mailVerifier" TEXT;

-- CreateTable
CREATE TABLE "Mailbox" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "authType" TEXT NOT NULL,
    "credentials" TEXT NOT NULL,
    "snapshot" TEXT NOT NULL,
    "lastScannedAt" DATETIME NOT NULL,
    "lastError" TEXT,
    "nextScanAt" DATETIME,
    "scanUntil" DATETIME,
    "aiEnabled" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Mailbox_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MailInsight" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "mailboxId" TEXT NOT NULL,
    "messageKey" TEXT NOT NULL,
    "runAfter" DATETIME,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "result" TEXT,
    CONSTRAINT "MailInsight_mailboxId_fkey" FOREIGN KEY ("mailboxId") REFERENCES "Mailbox" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Mailbox_nextScanAt_idx" ON "Mailbox"("nextScanAt");

-- CreateIndex
CREATE UNIQUE INDEX "Mailbox_userId_provider_email_key" ON "Mailbox"("userId", "provider", "email");

-- CreateIndex
CREATE INDEX "MailInsight_runAfter_idx" ON "MailInsight"("runAfter");

-- CreateIndex
CREATE UNIQUE INDEX "MailInsight_mailboxId_messageKey_key" ON "MailInsight"("mailboxId", "messageKey");
