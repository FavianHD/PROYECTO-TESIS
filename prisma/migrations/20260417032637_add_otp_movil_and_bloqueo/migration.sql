-- CreateEnum
CREATE TYPE "OtpTipo" AS ENUM ('activacion', 'login');

-- AlterTable
ALTER TABLE "mobile_app_access" ADD COLUMN     "bloqueado_hasta" TIMESTAMP(3),
ADD COLUMN     "intentos_fallidos" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "otp_movil" (
    "id_otp" SERIAL NOT NULL,
    "dni" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "tipo" "OtpTipo" NOT NULL,
    "usado" BOOLEAN NOT NULL DEFAULT false,
    "intentos" INTEGER NOT NULL DEFAULT 0,
    "expira_en" TIMESTAMP(3) NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "otp_movil_pkey" PRIMARY KEY ("id_otp")
);

-- CreateIndex
CREATE INDEX "idx_otp_dni_tipo" ON "otp_movil"("dni", "tipo");
