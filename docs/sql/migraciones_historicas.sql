-- ========================================
-- MIGRATION: 20260408190712_init
-- ========================================
-- CreateTable
CREATE TABLE "Doctor" (
    "id" TEXT NOT NULL,
    "nombres" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "dni" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "telefono" TEXT,
    "fechaNacimiento" TEXT,
    "area" TEXT,
    "numeroColegatura" TEXT,
    "direccion" TEXT,
    "fotoPerfil" TEXT,
    "especialidad" TEXT,
    "rol" TEXT NOT NULL DEFAULT 'Medico',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Doctor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Paciente" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "dni" TEXT NOT NULL,
    "age" INTEGER NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "profileImage" TEXT,
    "pregnancyStatus" TEXT NOT NULL DEFAULT 'No Gestante',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Paciente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CitaDiaria" (
    "id" TEXT NOT NULL,
    "fecha" TEXT NOT NULL,
    "hora" TEXT NOT NULL,
    "servicio" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'Pendiente',
    "profesional" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "pacienteId" TEXT NOT NULL,
    "doctorId" TEXT,

    CONSTRAINT "CitaDiaria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Gestante" (
    "id" TEXT NOT NULL,
    "dni" TEXT NOT NULL,
    "nombres" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "edad" INTEGER NOT NULL,
    "semanasGestacion" INTEGER NOT NULL,
    "nivelRiesgo" TEXT NOT NULL DEFAULT 'Bajo',
    "estadoControles" TEXT NOT NULL DEFAULT 'Al dia',
    "proximaCita" TEXT,
    "telefono" TEXT,
    "email" TEXT,
    "direccion" TEXT,
    "fechaRegistro" TEXT NOT NULL,
    "fpp" TEXT,
    "fotoPerfil" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Gestante_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Control" (
    "id" TEXT NOT NULL,
    "fecha" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "trimestre" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'Programado',
    "descripcion" TEXT NOT NULL,
    "resultados" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "gestanteId" TEXT NOT NULL,

    CONSTRAINT "Control_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FactorRiesgo" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" TEXT NOT NULL DEFAULT 'info',
    "gestanteId" TEXT NOT NULL,

    CONSTRAINT "FactorRiesgo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Observacion" (
    "id" TEXT NOT NULL,
    "fecha" TEXT NOT NULL,
    "contenido" TEXT NOT NULL,
    "autor" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "gestanteId" TEXT NOT NULL,

    CONSTRAINT "Observacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Diagnostico" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "gestanteId" TEXT NOT NULL,

    CONSTRAINT "Diagnostico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HistorialMedico" (
    "id" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "doctor" TEXT NOT NULL,
    "specialty" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "diagnosis" TEXT NOT NULL,
    "procedures" TEXT,
    "indications" TEXT,
    "prescriptions" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pacienteId" TEXT NOT NULL,

    CONSTRAINT "HistorialMedico_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Doctor_dni_key" ON "Doctor"("dni");

-- CreateIndex
CREATE UNIQUE INDEX "Doctor_email_key" ON "Doctor"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Paciente_dni_key" ON "Paciente"("dni");

-- CreateIndex
CREATE UNIQUE INDEX "Gestante_dni_key" ON "Gestante"("dni");

-- AddForeignKey
ALTER TABLE "CitaDiaria" ADD CONSTRAINT "CitaDiaria_pacienteId_fkey" FOREIGN KEY ("pacienteId") REFERENCES "Paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CitaDiaria" ADD CONSTRAINT "CitaDiaria_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Control" ADD CONSTRAINT "Control_gestanteId_fkey" FOREIGN KEY ("gestanteId") REFERENCES "Gestante"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FactorRiesgo" ADD CONSTRAINT "FactorRiesgo_gestanteId_fkey" FOREIGN KEY ("gestanteId") REFERENCES "Gestante"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Observacion" ADD CONSTRAINT "Observacion_gestanteId_fkey" FOREIGN KEY ("gestanteId") REFERENCES "Gestante"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Diagnostico" ADD CONSTRAINT "Diagnostico_gestanteId_fkey" FOREIGN KEY ("gestanteId") REFERENCES "Gestante"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HistorialMedico" ADD CONSTRAINT "HistorialMedico_pacienteId_fkey" FOREIGN KEY ("pacienteId") REFERENCES "Paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- ========================================
-- MIGRATION: 20260408192731_add_mensajes
-- ========================================
-- CreateTable
CREATE TABLE "Conversation" (
    "id" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "participantName" TEXT NOT NULL,
    "participantRole" TEXT NOT NULL DEFAULT 'Paciente',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Conversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "senderName" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "recipientName" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "type" TEXT NOT NULL DEFAULT 'text',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "conversationId" TEXT NOT NULL,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Conversation_participantId_key" ON "Conversation"("participantId");

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ========================================
-- MIGRATION: 20260408193349_full_healthcare_schema
-- ========================================
-- CreateEnum
CREATE TYPE "UsuarioEstado" AS ENUM ('activo', 'inactivo');

-- CreateEnum
CREATE TYPE "GestanteEstado" AS ENUM ('activa', 'inactiva');

-- CreateEnum
CREATE TYPE "EstadoEmbarazo" AS ENUM ('en_curso', 'culminado', 'aborto');

-- CreateEnum
CREATE TYPE "CitaEstado" AS ENUM ('programada', 'atendida', 'cancelada', 'reprogramada');

-- CreateEnum
CREATE TYPE "CitaOrigen" AS ENUM ('sistema', 'app_movil');

-- CreateEnum
CREATE TYPE "FactorCategoria" AS ENUM ('obstetrico', 'social', 'medico', 'otro');

-- CreateEnum
CREATE TYPE "TipoDocumentoClinico" AS ENUM ('ecografia', 'laboratorio', 'receta', 'informe', 'otro');

-- CreateEnum
CREATE TYPE "NotificacionEstado" AS ENUM ('enviada', 'pendiente', 'fallida');

-- CreateEnum
CREATE TYPE "RecordatorioTipo" AS ENUM ('control_prenatal', 'cita', 'suplemento', 'otro');

-- CreateEnum
CREATE TYPE "RecordatorioEstado" AS ENUM ('pendiente', 'enviado', 'cancelado');

-- CreateEnum
CREATE TYPE "ArticuloEstado" AS ENUM ('publicado', 'borrador');

-- CreateTable
CREATE TABLE "roles" (
    "id_rol" SERIAL NOT NULL,
    "nombre_rol" TEXT NOT NULL,
    "descripcion" TEXT,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id_rol")
);

-- CreateTable
CREATE TABLE "usuarios" (
    "id_usuario" SERIAL NOT NULL,
    "nombres" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "dni" TEXT NOT NULL,
    "correo" TEXT NOT NULL,
    "telefono" TEXT,
    "contrasena" TEXT NOT NULL,
    "id_rol" INTEGER NOT NULL,
    "estado" "UsuarioEstado" NOT NULL DEFAULT 'activo',
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id_usuario")
);

-- CreateTable
CREATE TABLE "gestantes" (
    "id_gestante" SERIAL NOT NULL,
    "dni" TEXT NOT NULL,
    "nombres" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "fecha_nacimiento" DATE NOT NULL,
    "telefono" TEXT,
    "caserio" TEXT,
    "estado" "GestanteEstado" NOT NULL DEFAULT 'activa',
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gestantes_pkey" PRIMARY KEY ("id_gestante")
);

-- CreateTable
CREATE TABLE "embarazos" (
    "id_embarazo" SERIAL NOT NULL,
    "id_gestante" INTEGER NOT NULL,
    "fecha_ultima_menstruacion" DATE NOT NULL,
    "fecha_probable_parto" DATE,
    "semanas_gestacion" INTEGER,
    "numero_embarazo" INTEGER NOT NULL DEFAULT 1,
    "estado_embarazo" "EstadoEmbarazo" NOT NULL DEFAULT 'en_curso',
    "id_usuario" INTEGER NOT NULL,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "embarazos_pkey" PRIMARY KEY ("id_embarazo")
);

-- CreateTable
CREATE TABLE "antecedentes_medicos" (
    "id_antecedente" SERIAL NOT NULL,
    "id_gestante" INTEGER NOT NULL,
    "enfermedades_previas" TEXT,
    "cirugias" TEXT,
    "alergias" TEXT,
    "observaciones" TEXT,

    CONSTRAINT "antecedentes_medicos_pkey" PRIMARY KEY ("id_antecedente")
);

-- CreateTable
CREATE TABLE "factores_riesgo" (
    "id_factor" SERIAL NOT NULL,
    "nombre_factor" TEXT NOT NULL,
    "descripcion" TEXT,
    "categoria" "FactorCategoria" NOT NULL DEFAULT 'obstetrico',

    CONSTRAINT "factores_riesgo_pkey" PRIMARY KEY ("id_factor")
);

-- CreateTable
CREATE TABLE "gestante_riesgos" (
    "id_riesgo" SERIAL NOT NULL,
    "id_gestante" INTEGER NOT NULL,
    "id_embarazo" INTEGER NOT NULL,
    "id_factor" INTEGER NOT NULL,
    "observacion" TEXT,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gestante_riesgos_pkey" PRIMARY KEY ("id_riesgo")
);

-- CreateTable
CREATE TABLE "controles_prenatales" (
    "id_control" SERIAL NOT NULL,
    "id_embarazo" INTEGER NOT NULL,
    "fecha_control" DATE NOT NULL,
    "semanas_gestacion" INTEGER,
    "peso" DECIMAL(5,2),
    "presion_arterial" TEXT,
    "altura_uterina" DECIMAL(4,1),
    "latidos_fetales" INTEGER,
    "observaciones" TEXT,
    "id_usuario" INTEGER NOT NULL,

    CONSTRAINT "controles_prenatales_pkey" PRIMARY KEY ("id_control")
);

-- CreateTable
CREATE TABLE "servicios" (
    "id_servicio" SERIAL NOT NULL,
    "nombre_servicio" TEXT NOT NULL,
    "descripcion" TEXT,
    "estado" TEXT NOT NULL DEFAULT 'activo',

    CONSTRAINT "servicios_pkey" PRIMARY KEY ("id_servicio")
);

-- CreateTable
CREATE TABLE "citas" (
    "id_cita" SERIAL NOT NULL,
    "id_gestante" INTEGER NOT NULL,
    "id_servicio" INTEGER NOT NULL,
    "fecha_cita" DATE NOT NULL,
    "hora_cita" TIME(0) NOT NULL,
    "estado_cita" "CitaEstado" NOT NULL DEFAULT 'programada',
    "origen" "CitaOrigen" NOT NULL DEFAULT 'sistema',
    "id_usuario" INTEGER,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "citas_pkey" PRIMARY KEY ("id_cita")
);

-- CreateTable
CREATE TABLE "asistencia_citas" (
    "id_asistencia" SERIAL NOT NULL,
    "id_cita" INTEGER NOT NULL,
    "asistio" BOOLEAN NOT NULL DEFAULT false,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "observacion" TEXT,

    CONSTRAINT "asistencia_citas_pkey" PRIMARY KEY ("id_asistencia")
);

-- CreateTable
CREATE TABLE "suplementos" (
    "id_suplemento" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,

    CONSTRAINT "suplementos_pkey" PRIMARY KEY ("id_suplemento")
);

-- CreateTable
CREATE TABLE "plan_suplementos" (
    "id_plan" SERIAL NOT NULL,
    "id_gestante" INTEGER NOT NULL,
    "id_suplemento" INTEGER NOT NULL,
    "dosis" TEXT NOT NULL,
    "frecuencia" TEXT NOT NULL,
    "fecha_inicio" DATE NOT NULL,
    "fecha_fin" DATE,

    CONSTRAINT "plan_suplementos_pkey" PRIMARY KEY ("id_plan")
);

-- CreateTable
CREATE TABLE "suplementacion_entrega" (
    "id_entrega" SERIAL NOT NULL,
    "id_plan" INTEGER NOT NULL,
    "id_gestante" INTEGER NOT NULL,
    "mes_correspondiente" TEXT NOT NULL,
    "fecha_entrega" DATE,
    "recibio" BOOLEAN NOT NULL DEFAULT false,
    "observacion" TEXT,
    "id_usuario" INTEGER,

    CONSTRAINT "suplementacion_entrega_pkey" PRIMARY KEY ("id_entrega")
);

-- CreateTable
CREATE TABLE "examenes_prenatales" (
    "id_examen" SERIAL NOT NULL,
    "id_embarazo" INTEGER NOT NULL,
    "tipo_examen" TEXT NOT NULL,
    "fecha_examen" DATE NOT NULL,
    "resultado" TEXT,
    "observaciones" TEXT,

    CONSTRAINT "examenes_prenatales_pkey" PRIMARY KEY ("id_examen")
);

-- CreateTable
CREATE TABLE "ecografias" (
    "id_ecografia" SERIAL NOT NULL,
    "id_embarazo" INTEGER NOT NULL,
    "fecha_ecografia" DATE NOT NULL,
    "semanas_gestacion" INTEGER,
    "resultado" TEXT,
    "observaciones" TEXT,

    CONSTRAINT "ecografias_pkey" PRIMARY KEY ("id_ecografia")
);

-- CreateTable
CREATE TABLE "archivos_clinicos" (
    "id_archivo" SERIAL NOT NULL,
    "id_gestante" INTEGER NOT NULL,
    "id_embarazo" INTEGER,
    "tipo_documento" "TipoDocumentoClinico" NOT NULL,
    "nombre_archivo" TEXT NOT NULL,
    "ruta_archivo" TEXT NOT NULL,
    "fecha_subida" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "id_usuario" INTEGER,

    CONSTRAINT "archivos_clinicos_pkey" PRIMARY KEY ("id_archivo")
);

-- CreateTable
CREATE TABLE "notificaciones" (
    "id_notificacion" SERIAL NOT NULL,
    "id_gestante" INTEGER NOT NULL,
    "titulo" TEXT NOT NULL,
    "mensaje" TEXT NOT NULL,
    "fecha_envio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "estado" "NotificacionEstado" NOT NULL DEFAULT 'pendiente',

    CONSTRAINT "notificaciones_pkey" PRIMARY KEY ("id_notificacion")
);

-- CreateTable
CREATE TABLE "recordatorios" (
    "id_recordatorio" SERIAL NOT NULL,
    "id_gestante" INTEGER NOT NULL,
    "tipo_recordatorio" "RecordatorioTipo" NOT NULL,
    "fecha_recordatorio" TIMESTAMP(3) NOT NULL,
    "estado" "RecordatorioEstado" NOT NULL DEFAULT 'pendiente',

    CONSTRAINT "recordatorios_pkey" PRIMARY KEY ("id_recordatorio")
);

-- CreateTable
CREATE TABLE "articulos_salud" (
    "id_articulo" SERIAL NOT NULL,
    "titulo" TEXT NOT NULL,
    "contenido" TEXT NOT NULL,
    "semana_embarazo" INTEGER,
    "fecha_publicacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "estado" "ArticuloEstado" NOT NULL DEFAULT 'borrador',

    CONSTRAINT "articulos_salud_pkey" PRIMARY KEY ("id_articulo")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_nombre_rol_key" ON "roles"("nombre_rol");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_dni_key" ON "usuarios"("dni");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_correo_key" ON "usuarios"("correo");

-- CreateIndex
CREATE INDEX "idx_usuario_dni" ON "usuarios"("dni");

-- CreateIndex
CREATE INDEX "idx_usuario_correo" ON "usuarios"("correo");

-- CreateIndex
CREATE UNIQUE INDEX "gestantes_dni_key" ON "gestantes"("dni");

-- CreateIndex
CREATE INDEX "idx_gestante_dni" ON "gestantes"("dni");

-- CreateIndex
CREATE UNIQUE INDEX "factores_riesgo_nombre_factor_key" ON "factores_riesgo"("nombre_factor");

-- CreateIndex
CREATE UNIQUE INDEX "uq_gestante_embarazo_factor" ON "gestante_riesgos"("id_gestante", "id_embarazo", "id_factor");

-- CreateIndex
CREATE INDEX "idx_control_embarazo" ON "controles_prenatales"("id_embarazo");

-- CreateIndex
CREATE UNIQUE INDEX "servicios_nombre_servicio_key" ON "servicios"("nombre_servicio");

-- CreateIndex
CREATE INDEX "idx_cita_fecha" ON "citas"("fecha_cita");

-- CreateIndex
CREATE INDEX "idx_cita_estado" ON "citas"("estado_cita");

-- CreateIndex
CREATE INDEX "idx_cita_servicio" ON "citas"("id_servicio");

-- CreateIndex
CREATE UNIQUE INDEX "asistencia_citas_id_cita_key" ON "asistencia_citas"("id_cita");

-- CreateIndex
CREATE UNIQUE INDEX "suplementos_nombre_key" ON "suplementos"("nombre");

-- CreateIndex
CREATE INDEX "idx_entrega_mes" ON "suplementacion_entrega"("mes_correspondiente");

-- CreateIndex
CREATE INDEX "idx_entrega_gestante" ON "suplementacion_entrega"("id_gestante");

-- CreateIndex
CREATE UNIQUE INDEX "uq_entrega_plan_mes" ON "suplementacion_entrega"("id_plan", "mes_correspondiente");

-- CreateIndex
CREATE INDEX "idx_examen_embarazo" ON "examenes_prenatales"("id_embarazo");

-- CreateIndex
CREATE INDEX "idx_ecografia_embarazo" ON "ecografias"("id_embarazo");

-- CreateIndex
CREATE INDEX "idx_notif_estado" ON "notificaciones"("estado");

-- CreateIndex
CREATE INDEX "idx_record_fecha" ON "recordatorios"("fecha_recordatorio");

-- AddForeignKey
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_id_rol_fkey" FOREIGN KEY ("id_rol") REFERENCES "roles"("id_rol") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "embarazos" ADD CONSTRAINT "embarazos_id_gestante_fkey" FOREIGN KEY ("id_gestante") REFERENCES "gestantes"("id_gestante") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "embarazos" ADD CONSTRAINT "embarazos_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuarios"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "antecedentes_medicos" ADD CONSTRAINT "antecedentes_medicos_id_gestante_fkey" FOREIGN KEY ("id_gestante") REFERENCES "gestantes"("id_gestante") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gestante_riesgos" ADD CONSTRAINT "gestante_riesgos_id_gestante_fkey" FOREIGN KEY ("id_gestante") REFERENCES "gestantes"("id_gestante") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gestante_riesgos" ADD CONSTRAINT "gestante_riesgos_id_embarazo_fkey" FOREIGN KEY ("id_embarazo") REFERENCES "embarazos"("id_embarazo") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gestante_riesgos" ADD CONSTRAINT "gestante_riesgos_id_factor_fkey" FOREIGN KEY ("id_factor") REFERENCES "factores_riesgo"("id_factor") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "controles_prenatales" ADD CONSTRAINT "controles_prenatales_id_embarazo_fkey" FOREIGN KEY ("id_embarazo") REFERENCES "embarazos"("id_embarazo") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "controles_prenatales" ADD CONSTRAINT "controles_prenatales_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuarios"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "citas" ADD CONSTRAINT "citas_id_gestante_fkey" FOREIGN KEY ("id_gestante") REFERENCES "gestantes"("id_gestante") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "citas" ADD CONSTRAINT "citas_id_servicio_fkey" FOREIGN KEY ("id_servicio") REFERENCES "servicios"("id_servicio") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "citas" ADD CONSTRAINT "citas_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuarios"("id_usuario") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asistencia_citas" ADD CONSTRAINT "asistencia_citas_id_cita_fkey" FOREIGN KEY ("id_cita") REFERENCES "citas"("id_cita") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plan_suplementos" ADD CONSTRAINT "plan_suplementos_id_gestante_fkey" FOREIGN KEY ("id_gestante") REFERENCES "gestantes"("id_gestante") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plan_suplementos" ADD CONSTRAINT "plan_suplementos_id_suplemento_fkey" FOREIGN KEY ("id_suplemento") REFERENCES "suplementos"("id_suplemento") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suplementacion_entrega" ADD CONSTRAINT "suplementacion_entrega_id_plan_fkey" FOREIGN KEY ("id_plan") REFERENCES "plan_suplementos"("id_plan") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suplementacion_entrega" ADD CONSTRAINT "suplementacion_entrega_id_gestante_fkey" FOREIGN KEY ("id_gestante") REFERENCES "gestantes"("id_gestante") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suplementacion_entrega" ADD CONSTRAINT "suplementacion_entrega_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuarios"("id_usuario") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examenes_prenatales" ADD CONSTRAINT "examenes_prenatales_id_embarazo_fkey" FOREIGN KEY ("id_embarazo") REFERENCES "embarazos"("id_embarazo") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ecografias" ADD CONSTRAINT "ecografias_id_embarazo_fkey" FOREIGN KEY ("id_embarazo") REFERENCES "embarazos"("id_embarazo") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "archivos_clinicos" ADD CONSTRAINT "archivos_clinicos_id_gestante_fkey" FOREIGN KEY ("id_gestante") REFERENCES "gestantes"("id_gestante") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "archivos_clinicos" ADD CONSTRAINT "archivos_clinicos_id_embarazo_fkey" FOREIGN KEY ("id_embarazo") REFERENCES "embarazos"("id_embarazo") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "archivos_clinicos" ADD CONSTRAINT "archivos_clinicos_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuarios"("id_usuario") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificaciones" ADD CONSTRAINT "notificaciones_id_gestante_fkey" FOREIGN KEY ("id_gestante") REFERENCES "gestantes"("id_gestante") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recordatorios" ADD CONSTRAINT "recordatorios_id_gestante_fkey" FOREIGN KEY ("id_gestante") REFERENCES "gestantes"("id_gestante") ON DELETE RESTRICT ON UPDATE CASCADE;


-- ========================================
-- MIGRATION: 20260408194800_drop_legacy_models
-- ========================================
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


-- ========================================
-- MIGRATION: 20260408200257_add_auditoria
-- ========================================
-- CreateTable
CREATE TABLE "auditoria_sistema" (
    "id" SERIAL NOT NULL,
    "modulo" TEXT NOT NULL,
    "accion" TEXT NOT NULL,
    "entidad" TEXT NOT NULL,
    "entidadId" TEXT,
    "actorId" TEXT,
    "actorNombre" TEXT,
    "actorRol" TEXT,
    "detalle" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auditoria_sistema_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_auditoria_fecha" ON "auditoria_sistema"("createdAt");


-- ========================================
-- MIGRATION: 20260409212313_add_programacion_controles
-- ========================================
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


-- ========================================
-- MIGRATION: 20260409214900_add_mobile_access
-- ========================================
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


-- ========================================
-- MIGRATION: 20260412014811_add_user_profile_photo
-- ========================================
-- AlterTable
ALTER TABLE "usuarios" ADD COLUMN     "foto_perfil" TEXT;


-- ========================================
-- MIGRATION: 20260413031000_add_contacto
-- ========================================
CREATE TABLE "contacto" (
  "id" SERIAL PRIMARY KEY,
  "nombre_establecimiento" TEXT NOT NULL,
  "telefono" TEXT NOT NULL,
  "activo" BOOLEAN NOT NULL DEFAULT false,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Garantiza que solo exista un registro activo a la vez.
CREATE UNIQUE INDEX "uq_contacto_single_active"
ON "contacto" ("activo")
WHERE "activo" IS TRUE;

CREATE INDEX "idx_contacto_updated_at" ON "contacto" ("updated_at" DESC);


-- ========================================
-- MIGRATION: 20260414000000_alter_citas_hora_cita_varchar
-- ========================================
-- AlterTable: Change hora_cita from TIME to VARCHAR(30)
ALTER TABLE "citas" ALTER COLUMN "hora_cita" TYPE VARCHAR(30) USING "hora_cita"::TEXT;


-- ========================================
-- MIGRATION: 20260414001000_normalize_citas_hora_cita_to_turno
-- ========================================
-- Normalize legacy HH:mm values in citas.hora_cita to turno labels
UPDATE "citas"
SET "hora_cita" = CASE
  WHEN trim("hora_cita") ~ '^[0-9]{1,2}:[0-9]{2}(:[0-9]{2})?$' THEN
    CASE
      WHEN split_part(trim("hora_cita"), ':', 1)::int < 12 THEN 'Mañana'
      WHEN split_part(trim("hora_cita"), ':', 1)::int < 18 THEN 'Tarde'
      ELSE 'Noche'
    END
  WHEN lower(trim("hora_cita")) IN ('manana', 'mañana', 'morning', 'am') THEN 'Mañana'
  WHEN lower(trim("hora_cita")) IN ('tarde', 'afternoon', 'pm') THEN 'Tarde'
  WHEN lower(trim("hora_cita")) IN ('noche', 'night') THEN 'Noche'
  ELSE "hora_cita"
END
WHERE "hora_cita" IS NOT NULL;


-- ========================================
-- MIGRATION: 20260414045932_add_contacto_sos
-- ========================================
-- DropIndex
DROP INDEX "idx_contacto_updated_at";

-- AlterTable
ALTER TABLE "contacto" ALTER COLUMN "updated_at" DROP DEFAULT;


-- ========================================
-- MIGRATION: 20260415010000_add_fecha_cancelacion_citas
-- ========================================
-- Add cancellation timestamp to citas
ALTER TABLE "citas"
ADD COLUMN "fecha_cancelacion" TIMESTAMP(3);


-- ========================================
-- MIGRATION: 20260417032637_add_otp_movil_and_bloqueo
-- ========================================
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


-- ========================================
-- MIGRATION: 20260421021142_add_suplemento_seguimiento
-- ========================================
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


-- ========================================
-- MIGRATION: 20260424023501_add_control_prenatal_seguimiento
-- ========================================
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


-- ========================================
-- MIGRATION: 20260605050736_add_estado_recibida
-- ========================================
-- AlterEnum
ALTER TYPE "NotificacionEstado" ADD VALUE 'recibida';


