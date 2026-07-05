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
