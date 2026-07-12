-- CreateTable
CREATE TABLE "approvers" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "doaLevel" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "approvers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "approval_rules" (
    "level" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "maxAmountCents" INTEGER,

    CONSTRAINT "approval_rules_pkey" PRIMARY KEY ("level")
);

-- CreateIndex
CREATE UNIQUE INDEX "approvers_email_key" ON "approvers"("email");
