-- CreateEnum
CREATE TYPE "LineChannel" AS ENUM ('TELEGRAM', 'SMS', 'USSD', 'WHATSAPP');

-- CreateEnum
CREATE TYPE "SupplierKind" AS ENUM ('TOOLS', 'MATERIALS', 'BOTH');

-- AlterTable (idempotent: telegramChatId was historically applied out-of-band)
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "telegramChatId" TEXT;

-- CreateTable
CREATE TABLE "LineIdentity" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "channel" "LineChannel" NOT NULL,
    "address" TEXT NOT NULL,
    "displayName" TEXT,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "language" TEXT NOT NULL DEFAULT 'am',
    "optedOut" BOOLEAN NOT NULL DEFAULT false,
    "linkedAt" TIMESTAMP(3),
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LineIdentity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LineSession" (
    "id" TEXT NOT NULL,
    "identityKey" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'MENU',
    "data" TEXT NOT NULL DEFAULT '{}',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LineSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LineMessageLog" (
    "id" TEXT NOT NULL,
    "channel" "LineChannel" NOT NULL,
    "identityKey" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "redacted" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'QUEUED',
    "externalId" TEXT,
    "costEtbEstimate" DOUBLE PRECISION,
    "errorNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LineMessageLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LineOptOut" (
    "id" TEXT NOT NULL,
    "channel" "LineChannel" NOT NULL,
    "address" TEXT NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LineOptOut_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LineChannelConfig" (
    "id" TEXT NOT NULL,
    "channel" "LineChannel" NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LineChannelConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LineMenuText" (
    "id" TEXT NOT NULL,
    "menuKey" TEXT NOT NULL,
    "textAm" TEXT NOT NULL,
    "textEn" TEXT NOT NULL,
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LineMenuText_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Supplier" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "SupplierKind" NOT NULL DEFAULT 'BOTH',
    "city" TEXT NOT NULL DEFAULT 'Addis Ababa',
    "subCities" TEXT NOT NULL DEFAULT '[]',
    "phone" TEXT,
    "aboutNote" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "verifiedBadge" TEXT NOT NULL DEFAULT 'NONE',
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierMember" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'STAFF',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupplierMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CatalogItem" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "unit" TEXT NOT NULL DEFAULT 'DAY',
    "priceEtb" DOUBLE PRECISION,
    "priceUpdatedAt" TIMESTAMP(3),
    "available" BOOLEAN NOT NULL DEFAULT true,
    "qtyTotal" INTEGER,
    "qtyAvailable" INTEGER,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CatalogItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MaterialRequest" (
    "id" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "projectId" TEXT,
    "title" TEXT NOT NULL,
    "deliverySubCity" TEXT NOT NULL,
    "neededBy" TIMESTAMP(3),
    "note" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MaterialRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MaterialRequestItem" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "qty" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'PCS',
    "note" TEXT,

    CONSTRAINT "MaterialRequestItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierQuote" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SENT_BY_BUYER',
    "supplierNote" TEXT,
    "validUntil" TIMESTAMP(3),
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupplierQuote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuoteLine" (
    "id" TEXT NOT NULL,
    "quoteId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "qty" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'PCS',
    "unitPriceEtb" DOUBLE PRECISION,
    "note" TEXT,

    CONSTRAINT "QuoteLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierOrder" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "quoteId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PLACED',
    "note" TEXT,
    "placedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupplierOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderDelivery" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PREPARING',
    "note" TEXT,
    "etaDate" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrderDelivery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierPaymentRecord" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "amountEtb" DOUBLE PRECISION NOT NULL,
    "methodNote" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RECORDED_BY_BUYER',
    "recordedById" TEXT NOT NULL,
    "confirmedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupplierPaymentRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RentalBooking" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "renterId" TEXT NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "qty" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'REQUESTED',
    "depositNote" TEXT,
    "conditionOut" TEXT,
    "conditionIn" TEXT,
    "photosOut" TEXT,
    "photosIn" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RentalBooking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierReview" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "orderId" TEXT,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupplierReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromotionSlot" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "placement" TEXT NOT NULL DEFAULT 'SEARCH_TOP',
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "feeEtb" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "note" TEXT,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PromotionSlot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SafetyCourse" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "titleAm" TEXT NOT NULL,
    "summaryEn" TEXT NOT NULL,
    "summaryAm" TEXT NOT NULL,
    "level" TEXT NOT NULL DEFAULT 'BEGINNER',
    "minutes" INTEGER NOT NULL DEFAULT 20,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SafetyCourse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SafetyLesson" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "orderIdx" INTEGER NOT NULL,
    "titleEn" TEXT NOT NULL,
    "titleAm" TEXT NOT NULL,
    "bodyEn" TEXT NOT NULL,
    "bodyAm" TEXT NOT NULL,

    CONSTRAINT "SafetyLesson_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SafetyEnrollment" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "lastLessonIdx" INTEGER NOT NULL DEFAULT 0,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SafetyEnrollment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SafetyBriefingTemplate" (
    "id" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "titleAm" TEXT NOT NULL,
    "items" TEXT NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SafetyBriefingTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IncidentReport" (
    "id" TEXT NOT NULL,
    "projectId" TEXT,
    "siteNote" TEXT NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'MEDIUM',
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "injuredNote" TEXT,
    "witnessesNote" TEXT,
    "photos" TEXT,
    "reportedById" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "resolutionNote" TEXT,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IncidentReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InsurancePartner" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "servicesNote" TEXT NOT NULL,
    "areasNote" TEXT NOT NULL,
    "contactNote" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "agreementRef" TEXT,
    "notes" TEXT,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InsurancePartner_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InsuranceReferral" (
    "id" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "userId" TEXT,
    "kind" TEXT NOT NULL DEFAULT 'WORKER',
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "note" TEXT,
    "consentAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InsuranceReferral_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InsightConsent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "purpose" TEXT NOT NULL DEFAULT 'ANON_STATS',
    "granted" BOOLEAN NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "InsightConsent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InsightSnapshot" (
    "id" TEXT NOT NULL,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "scopeHash" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "metrics" TEXT NOT NULL,
    "k" INTEGER NOT NULL,
    "suppressedCells" INTEGER NOT NULL DEFAULT 0,
    "contributingWorkers" INTEGER NOT NULL,
    "generatedBy" TEXT NOT NULL DEFAULT 'AUTO',
    "published" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InsightSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LineIdentity_userId_idx" ON "LineIdentity"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "LineIdentity_channel_address_key" ON "LineIdentity"("channel", "address");

-- CreateIndex
CREATE UNIQUE INDEX "LineSession_identityKey_key" ON "LineSession"("identityKey");

-- CreateIndex
CREATE INDEX "LineSession_expiresAt_idx" ON "LineSession"("expiresAt");

-- CreateIndex
CREATE INDEX "LineMessageLog_channel_createdAt_idx" ON "LineMessageLog"("channel", "createdAt");

-- CreateIndex
CREATE INDEX "LineMessageLog_identityKey_idx" ON "LineMessageLog"("identityKey");

-- CreateIndex
CREATE UNIQUE INDEX "LineOptOut_channel_address_key" ON "LineOptOut"("channel", "address");

-- CreateIndex
CREATE UNIQUE INDEX "LineChannelConfig_channel_key" ON "LineChannelConfig"("channel");

-- CreateIndex
CREATE UNIQUE INDEX "LineMenuText_menuKey_key" ON "LineMenuText"("menuKey");

-- CreateIndex
CREATE INDEX "Supplier_ownerId_idx" ON "Supplier"("ownerId");

-- CreateIndex
CREATE INDEX "Supplier_status_idx" ON "Supplier"("status");

-- CreateIndex
CREATE INDEX "SupplierMember_userId_idx" ON "SupplierMember"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierMember_supplierId_userId_key" ON "SupplierMember"("supplierId", "userId");

-- CreateIndex
CREATE INDEX "CatalogItem_supplierId_kind_idx" ON "CatalogItem"("supplierId", "kind");

-- CreateIndex
CREATE INDEX "CatalogItem_available_idx" ON "CatalogItem"("available");

-- CreateIndex
CREATE INDEX "MaterialRequest_requesterId_status_idx" ON "MaterialRequest"("requesterId", "status");

-- CreateIndex
CREATE INDEX "MaterialRequest_projectId_idx" ON "MaterialRequest"("projectId");

-- CreateIndex
CREATE INDEX "MaterialRequestItem_requestId_idx" ON "MaterialRequestItem"("requestId");

-- CreateIndex
CREATE INDEX "SupplierQuote_supplierId_status_idx" ON "SupplierQuote"("supplierId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierQuote_requestId_supplierId_key" ON "SupplierQuote"("requestId", "supplierId");

-- CreateIndex
CREATE INDEX "QuoteLine_quoteId_idx" ON "QuoteLine"("quoteId");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierOrder_quoteId_key" ON "SupplierOrder"("quoteId");

-- CreateIndex
CREATE INDEX "SupplierOrder_supplierId_status_idx" ON "SupplierOrder"("supplierId", "status");

-- CreateIndex
CREATE INDEX "SupplierOrder_buyerId_idx" ON "SupplierOrder"("buyerId");

-- CreateIndex
CREATE INDEX "OrderDelivery_orderId_idx" ON "OrderDelivery"("orderId");

-- CreateIndex
CREATE INDEX "SupplierPaymentRecord_orderId_idx" ON "SupplierPaymentRecord"("orderId");

-- CreateIndex
CREATE INDEX "RentalBooking_supplierId_status_idx" ON "RentalBooking"("supplierId", "status");

-- CreateIndex
CREATE INDEX "RentalBooking_renterId_status_idx" ON "RentalBooking"("renterId", "status");

-- CreateIndex
CREATE INDEX "SupplierReview_supplierId_idx" ON "SupplierReview"("supplierId");

-- CreateIndex
CREATE INDEX "PromotionSlot_supplierId_idx" ON "PromotionSlot"("supplierId");

-- CreateIndex
CREATE UNIQUE INDEX "SafetyCourse_slug_key" ON "SafetyCourse"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "SafetyLesson_courseId_orderIdx_key" ON "SafetyLesson"("courseId", "orderIdx");

-- CreateIndex
CREATE INDEX "SafetyEnrollment_userId_idx" ON "SafetyEnrollment"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SafetyEnrollment_courseId_userId_key" ON "SafetyEnrollment"("courseId", "userId");

-- CreateIndex
CREATE INDEX "IncidentReport_status_severity_idx" ON "IncidentReport"("status", "severity");

-- CreateIndex
CREATE INDEX "IncidentReport_projectId_idx" ON "IncidentReport"("projectId");

-- CreateIndex
CREATE INDEX "InsurancePartner_active_idx" ON "InsurancePartner"("active");

-- CreateIndex
CREATE INDEX "InsuranceReferral_partnerId_status_idx" ON "InsuranceReferral"("partnerId", "status");

-- CreateIndex
CREATE INDEX "InsightConsent_userId_idx" ON "InsightConsent"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "InsightConsent_userId_purpose_key" ON "InsightConsent"("userId", "purpose");

-- CreateIndex
CREATE INDEX "InsightSnapshot_published_idx" ON "InsightSnapshot"("published");

-- CreateIndex
CREATE UNIQUE INDEX "InsightSnapshot_periodStart_periodEnd_scopeHash_key" ON "InsightSnapshot"("periodStart", "periodEnd", "scopeHash");

-- AddForeignKey
ALTER TABLE "LineIdentity" ADD CONSTRAINT "LineIdentity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Supplier" ADD CONSTRAINT "Supplier_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierMember" ADD CONSTRAINT "SupplierMember_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierMember" ADD CONSTRAINT "SupplierMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CatalogItem" ADD CONSTRAINT "CatalogItem_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaterialRequest" ADD CONSTRAINT "MaterialRequest_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaterialRequest" ADD CONSTRAINT "MaterialRequest_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaterialRequestItem" ADD CONSTRAINT "MaterialRequestItem_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "MaterialRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierQuote" ADD CONSTRAINT "SupplierQuote_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "MaterialRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierQuote" ADD CONSTRAINT "SupplierQuote_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuoteLine" ADD CONSTRAINT "QuoteLine_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "SupplierQuote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierOrder" ADD CONSTRAINT "SupplierOrder_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "MaterialRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierOrder" ADD CONSTRAINT "SupplierOrder_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "SupplierQuote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierOrder" ADD CONSTRAINT "SupplierOrder_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierOrder" ADD CONSTRAINT "SupplierOrder_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderDelivery" ADD CONSTRAINT "OrderDelivery_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "SupplierOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierPaymentRecord" ADD CONSTRAINT "SupplierPaymentRecord_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "SupplierOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RentalBooking" ADD CONSTRAINT "RentalBooking_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RentalBooking" ADD CONSTRAINT "RentalBooking_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "CatalogItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RentalBooking" ADD CONSTRAINT "RentalBooking_renterId_fkey" FOREIGN KEY ("renterId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierReview" ADD CONSTRAINT "SupplierReview_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierReview" ADD CONSTRAINT "SupplierReview_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromotionSlot" ADD CONSTRAINT "PromotionSlot_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SafetyLesson" ADD CONSTRAINT "SafetyLesson_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "SafetyCourse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SafetyEnrollment" ADD CONSTRAINT "SafetyEnrollment_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "SafetyCourse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SafetyEnrollment" ADD CONSTRAINT "SafetyEnrollment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IncidentReport" ADD CONSTRAINT "IncidentReport_reportedById_fkey" FOREIGN KEY ("reportedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IncidentReport" ADD CONSTRAINT "IncidentReport_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InsuranceReferral" ADD CONSTRAINT "InsuranceReferral_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "InsurancePartner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InsuranceReferral" ADD CONSTRAINT "InsuranceReferral_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InsightConsent" ADD CONSTRAINT "InsightConsent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
