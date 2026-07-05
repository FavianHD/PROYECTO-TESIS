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
