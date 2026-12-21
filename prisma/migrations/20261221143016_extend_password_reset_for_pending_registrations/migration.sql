-- AlterTable
ALTER TABLE "PasswordReset" ADD COLUMN     "pendingRegistrationId" TEXT,
ALTER COLUMN "userId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "PasswordReset_pendingRegistrationId_idx" ON "PasswordReset"("pendingRegistrationId");

-- AddForeignKey
ALTER TABLE "PasswordReset" ADD CONSTRAINT "PasswordReset_pendingRegistrationId_fkey" FOREIGN KEY ("pendingRegistrationId") REFERENCES "PendingRegistration"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Ensure each password reset belongs to exactly one account type
ALTER TABLE "PasswordReset"
ADD CONSTRAINT "PasswordReset_exactly_one_owner_check"
CHECK (
    ("userId" IS NOT NULL) <> ("pendingRegistrationId" IS NOT NULL)
);
