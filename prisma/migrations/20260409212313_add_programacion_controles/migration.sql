-- CreateEnum
CREATE TYPE "ProgramacionFrecuencia" AS ENUM ('semanal', 'quincenal', 'mensual', 'otro');

-- CreateEnum
CREATE TYPE "ProgramacionEstado" AS ENUM ('activa', 'completada', 'cancelada');

-- CreateEnum
CREATE TYPE "ProgramacionCitaEstado" AS ENUM ('pendiente', 'confirmada', 'completada', 'cancelada');

-- CreateTable
CREATE TABLE "programacion_controles" (
    "id_programacion" SERIAL NOT NULL,
    "id_gestante" INTEGER NOT NULL,
    "tipo_control" TEXT NOT NULL,
    "profesional_responsable" TEXT NOT NULL,
    "fecha_inicio" DATE NOT NULL,
    "hora" TIME(0) NOT NULL,
    "frecuencia" "ProgramacionFrecuencia" NOT NULL,
    "cantidad_controles" INTEGER NOT NULL,
    "estado" "ProgramacionEstado" NOT NULL DEFAULT 'activa',
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "programacion_controles_pkey" PRIMARY KEY ("id_programacion")
);

-- CreateTable
CREATE TABLE "programacion_citas" (
    "id_programacion_cita" SERIAL NOT NULL,
    "id_programacion" INTEGER NOT NULL,
    "numero_control" INTEGER NOT NULL,
    "fecha_programada" DATE NOT NULL,
    "hora_programada" TIME(0) NOT NULL,
    "tipo_control" TEXT NOT NULL,
    "profesional" TEXT NOT NULL,
    "estado" "ProgramacionCitaEstado" NOT NULL DEFAULT 'pendiente',

    CONSTRAINT "programacion_citas_pkey" PRIMARY KEY ("id_programacion_cita")
);

-- CreateIndex
CREATE INDEX "idx_programacion_gestante" ON "programacion_controles"("id_gestante");

-- CreateIndex
CREATE INDEX "idx_programacion_estado" ON "programacion_controles"("estado");

-- CreateIndex
CREATE INDEX "idx_programacion_cita_fecha" ON "programacion_citas"("fecha_programada");

-- CreateIndex
CREATE UNIQUE INDEX "uq_programacion_numero_control" ON "programacion_citas"("id_programacion", "numero_control");

-- AddForeignKey
ALTER TABLE "programacion_controles" ADD CONSTRAINT "programacion_controles_id_gestante_fkey" FOREIGN KEY ("id_gestante") REFERENCES "gestantes"("id_gestante") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programacion_citas" ADD CONSTRAINT "programacion_citas_id_programacion_fkey" FOREIGN KEY ("id_programacion") REFERENCES "programacion_controles"("id_programacion") ON DELETE CASCADE ON UPDATE CASCADE;
