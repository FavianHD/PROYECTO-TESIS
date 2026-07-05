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
