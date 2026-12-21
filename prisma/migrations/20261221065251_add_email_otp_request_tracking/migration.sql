-- CreateTable
CREATE TABLE "EmailOTPRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmailOTPRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EmailOTPRequest_userId_createdAt_idx" ON "EmailOTPRequest"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "EmailOTPRequest" ADD CONSTRAINT "EmailOTPRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
