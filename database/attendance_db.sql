-- Jalankan di database: attendance_db
CREATE TABLE attendances (
  id          SERIAL PRIMARY KEY,
  employee_id INTEGER      NOT NULL,   -- id karyawan di employee_db, sengaja TANPA foreign key
  check_in_at TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  photo_path  VARCHAR(255) NOT NULL    -- nama file foto di folder uploads attendance-service
);

CREATE INDEX idx_employee_date ON attendances (employee_id, check_in_at);