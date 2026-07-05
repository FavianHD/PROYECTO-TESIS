-- AlterTable: Change hora_cita from TIME to VARCHAR(30)
ALTER TABLE "citas" ALTER COLUMN "hora_cita" TYPE VARCHAR(30) USING "hora_cita"::TEXT;
