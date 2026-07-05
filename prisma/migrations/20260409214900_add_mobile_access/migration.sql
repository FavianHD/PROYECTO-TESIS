-- CreateEnum
CREATE TYPE "MobileAccessEstado" AS ENUM ('pendiente', 'activo', 'revocado');

-- CreateTable
CREATE TABLE "mobile_app_access" (
    "id_acceso" SERIAL NOT NULL,
    "id_gestante" INTEGER NOT NULL,
    "activation_code" TEXT NOT NULL,
    "activation_expires_at" TIMESTAMP(3) NOT NULL,
    "activation_sent_at" TIMESTAMP(3),
    "app_token" TEXT,
    "activated_at" TIMESTAMP(3),
    "last_access_at" TIMESTAMP(3),
    "device_id" TEXT,
    "estado" "MobileAccessEstado" NOT NULL DEFAULT 'pendiente',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mobile_app_access_pkey" PRIMARY KEY ("id_acceso")
);

-- CreateIndex
CREATE UNIQUE INDEX "mobile_app_access_id_gestante_key" ON "mobile_app_access"("id_gestante");

-- CreateIndex
CREATE UNIQUE INDEX "mobile_app_access_app_token_key" ON "mobile_app_access"("app_token");

-- CreateIndex
CREATE INDEX "idx_mobile_access_estado" ON "mobile_app_access"("estado");

-- AddForeignKey
ALTER TABLE "mobile_app_access" ADD CONSTRAINT "mobile_app_access_id_gestante_fkey" FOREIGN KEY ("id_gestante") REFERENCES "gestantes"("id_gestante") ON DELETE CASCADE ON UPDATE CASCADE;
