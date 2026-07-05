-- DropIndex
DROP INDEX "idx_contacto_updated_at";

-- AlterTable
ALTER TABLE "contacto" ALTER COLUMN "updated_at" DROP DEFAULT;
