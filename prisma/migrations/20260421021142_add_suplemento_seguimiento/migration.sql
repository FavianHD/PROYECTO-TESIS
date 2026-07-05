-- CreateTable
CREATE TABLE "suplemento_seguimiento" (
    "id_seguimiento" SERIAL NOT NULL,
    "id_gestante" INTEGER NOT NULL,
    "data" JSONB NOT NULL,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "suplemento_seguimiento_pkey" PRIMARY KEY ("id_seguimiento")
);

-- CreateIndex
CREATE UNIQUE INDEX "suplemento_seguimiento_id_gestante_key" ON "suplemento_seguimiento"("id_gestante");

-- AddForeignKey
ALTER TABLE "suplemento_seguimiento" ADD CONSTRAINT "suplemento_seguimiento_id_gestante_fkey" FOREIGN KEY ("id_gestante") REFERENCES "gestantes"("id_gestante") ON DELETE CASCADE ON UPDATE CASCADE;
