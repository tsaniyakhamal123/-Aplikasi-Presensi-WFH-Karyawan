-- Jalankan di database: employee_db
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE employees (
  id            SERIAL PRIMARY KEY,
  employee_code VARCHAR(20)  NOT NULL UNIQUE,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  position      VARCHAR(100),
  phone         VARCHAR(20),
  role          VARCHAR(10)  NOT NULL DEFAULT 'EMPLOYEE'
                CHECK (role IN ('EMPLOYEE', 'HRD')),
  is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
  created_by    INTEGER      REFERENCES employees(id),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Mengisi updated_at otomatis setiap data karyawan diubah
CREATE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_employees_updated_at
  BEFORE UPDATE ON employees
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Akun HRD pertama: hrd@example.com / hrd12345
INSERT INTO employees (employee_code, full_name, email, password_hash, position, role)
VALUES ('HRD001', 'Admin HRD', 'hrd@example.com',
        crypt('hrd12345', gen_salt('bf', 10)), 'HRD', 'HRD');