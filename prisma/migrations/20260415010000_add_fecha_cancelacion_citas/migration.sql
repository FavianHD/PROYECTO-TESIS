-- Add cancellation timestamp to citas
ALTER TABLE "citas"
ADD COLUMN "fecha_cancelacion" TIMESTAMP(3);
