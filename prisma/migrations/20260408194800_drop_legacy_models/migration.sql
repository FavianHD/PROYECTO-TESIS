/*
  Warnings:

  - You are about to drop the `CitaDiaria` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Control` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Diagnostico` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Doctor` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `FactorRiesgo` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Gestante` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `HistorialMedico` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Observacion` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Paciente` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "CitaDiaria" DROP CONSTRAINT "CitaDiaria_doctorId_fkey";

-- DropForeignKey
ALTER TABLE "CitaDiaria" DROP CONSTRAINT "CitaDiaria_pacienteId_fkey";

-- DropForeignKey
ALTER TABLE "Control" DROP CONSTRAINT "Control_gestanteId_fkey";

-- DropForeignKey
ALTER TABLE "Diagnostico" DROP CONSTRAINT "Diagnostico_gestanteId_fkey";

-- DropForeignKey
ALTER TABLE "FactorRiesgo" DROP CONSTRAINT "FactorRiesgo_gestanteId_fkey";

-- DropForeignKey
ALTER TABLE "HistorialMedico" DROP CONSTRAINT "HistorialMedico_pacienteId_fkey";

-- DropForeignKey
ALTER TABLE "Observacion" DROP CONSTRAINT "Observacion_gestanteId_fkey";

-- DropTable
DROP TABLE "CitaDiaria";

-- DropTable
DROP TABLE "Control";

-- DropTable
DROP TABLE "Diagnostico";

-- DropTable
DROP TABLE "Doctor";

-- DropTable
DROP TABLE "FactorRiesgo";

-- DropTable
DROP TABLE "Gestante";

-- DropTable
DROP TABLE "HistorialMedico";

-- DropTable
DROP TABLE "Observacion";

-- DropTable
DROP TABLE "Paciente";
