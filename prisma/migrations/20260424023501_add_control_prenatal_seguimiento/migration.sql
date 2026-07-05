-- CreateTable
CREATE TABLE "control_prenatal_seguimiento" (
    "id_seguimiento" SERIAL NOT NULL,
    "id_gestante" INTEGER NOT NULL,
    "data" JSONB NOT NULL,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "control_prenatal_seguimiento_pkey" PRIMARY KEY ("id_seguimiento")
);

-- CreateIndex
CREATE UNIQUE INDEX "control_prenatal_seguimiento_id_gestante_key" ON "control_prenatal_seguimiento"("id_gestante");

-- AddForeignKey
ALTER TABLE "control_prenatal_seguimiento" ADD CONSTRAINT "control_prenatal_seguimiento_id_gestante_fkey" FOREIGN KEY ("id_gestante") REFERENCES "gestantes"("id_gestante") ON DELETE CASCADE ON UPDATE CASCADE;
