# Aplikasi Absensi WFH dan Monitoring Karyawan

Aplikasi web untuk presensi karyawan yang bekerja dari rumah (WFH), lengkap dengan foto bukti, dan monitoring oleh HRD.
Dibuat untuk Fullstack Developer Skill Test (Dexa Group). Aplikasi ini dijalankan secara lokal.

## Hak Akses per Role

Ada dua role. Role dipilih saat login (tab **Employee** atau **HRD**) dan harus sesuai dengan role akun.

| Fitur | Employee | HRD |
|---|---|---|
| Login | Ya | Ya |
| Presensi WFH (tanggal dan waktu tercatat otomatis oleh server) | Ya | Tidak |
| Upload foto bukti presensi (JPG atau PNG, maksimal 2 MB) | Ya | Tidak |
| Melihat daftar presensi semua karyawan | Tidak | Ya |
| Filter presensi per karyawan (bisa dicari dengan mengetik nama atau kode) dan per rentang tanggal | Tidak | Ya |
| Ringkasan total presensi | Tidak | Ya |
| Melihat foto bukti presensi | Tidak | Ya |
| Menghapus presensi yang tidak valid | Tidak | Ya |
| Menambah data karyawan | Tidak | Ya |
| Mengubah data karyawan (termasuk reset password, mengaktifkan dan menonaktifkan akun) | Tidak | Ya |

Ringkasnya:
- **Employee** hanya bisa login, melakukan presensi, dan mengunggah foto bukti.
- **HRD** mengelola data master karyawan dan memonitor presensi. HRD tidak bisa melakukan presensi.
- Employee yang membuka halaman HRD diarahkan kembali ke portalnya, dan permintaan API-nya ditolak (403).
- Akun yang dinonaktifkan tidak bisa login maupun presensi.

## Use Case

![Use Case Diagram](docs/use-case.png)

## Teknologi

| Bagian | Teknologi |
|---|---|
| Backend | NestJS (JavaScript), TypeORM, JWT, bcrypt, Multer |
| Database | PostgreSQL |
| Frontend | React.js (Vite), React Router |

## Arsitektur (microservices)

```
Frontend (React, :5173)
   |-- employee-service   (:3001) --> employee_db    (tabel employees)
   |-- attendance-service (:3002) --> attendance_db  (tabel attendances)
                                |
                                +-- HTTP --> employee-service
```

- Tiap service punya database sendiri. Tidak ada foreign key atau JOIN antar database.
- `attendance-service` meminta data karyawan ke `employee-service` lewat API (`GET /auth/me`, `GET /employees`, `GET /employees/:id`) dengan meneruskan token pengguna.
- Kedua service memakai `JWT_SECRET` yang sama, sehingga token dari login berlaku di keduanya.
- Jika `employee-service` mati, endpoint presensi yang butuh data karyawan mengembalikan `503`. Melihat foto bukti tetap berjalan.

## Struktur Repository

```
repo/
  backend/
    apps/
      employee-service/     # login dan data master karyawan (port 3001)
      attendance-service/   # presensi dan foto bukti (port 3002)
  frontend/                 # React.js (port 5173)
  database/                 # file SQL (isinya sama dengan yang ada di README ini)
  docs/                     # use case diagram
```

## Prasyarat

- Node.js 18 atau lebih baru
- PostgreSQL 14 atau lebih baru dan pgAdmin

## Cara Menjalankan

### 1. Buat database di pgAdmin

Buka pgAdmin, lalu klik kanan database `postgres` > **Query Tool**. Jalankan perintah ini **satu per satu** (jangan sekaligus):

```sql
CREATE DATABASE employee_db;
```

```sql
CREATE DATABASE attendance_db;
```

Klik kanan **Databases** > **Refresh** sampai kedua database muncul.

### 2. Buat tabel `employee_db`

Klik kanan `employee_db` > **Query Tool**, tempel lalu jalankan (F5):

```sql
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
```

### 3. Buat tabel `attendance_db`

Klik kanan `attendance_db` > **Query Tool**, tempel lalu jalankan (F5):

```sql
CREATE TABLE attendances (
  id          SERIAL PRIMARY KEY,
  employee_id INTEGER      NOT NULL,   -- id karyawan di employee_db, sengaja TANPA foreign key
  check_in_at TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  photo_path  VARCHAR(255) NOT NULL
);

CREATE INDEX idx_employee_date ON attendances (employee_id, check_in_at);
```

Cek hasilnya: `SELECT * FROM employees;` di `employee_db` harus menampilkan 1 baris (HRD), dan `attendance_db` kosong.

### 4. Konfigurasi environment

Buat file `.env` di masing-masing service (ada juga contohnya di `.env.example` pada folder yang sama). Ganti `isi_password_postgres_kamu` dengan password PostgreSQL kamu.

`backend/apps/employee-service/.env`
```
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=isi_password_postgres_kamu
DB_NAME=employee_db
JWT_SECRET=ganti_dengan_string_acak_panjang
```

`backend/apps/attendance-service/.env`
```
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=isi_password_postgres_kamu
DB_NAME=attendance_db
JWT_SECRET=ganti_dengan_string_acak_panjang
EMPLOYEE_SERVICE_URL=http://localhost:3001
```

`JWT_SECRET` harus **sama persis** di kedua file.

### 5. Jalankan backend (dua terminal)

```bash
cd backend
npm install

npm run start:employee      # terminal 1, port 3001
npm run start:attendance    # terminal 2, port 3002
```

### 6. Jalankan frontend (terminal ketiga)

```bash
cd frontend
npm install
npm run dev
```

Buka http://localhost:5173

Alamat backend di frontend bisa diubah lewat file `frontend/.env` (lihat `frontend/.env.example`). Jika tidak dibuat, nilai bawaannya `http://localhost:3001` dan `http://localhost:3002`.

## Akun Awal

| Role | Email | Password |
|---|---|---|
| HRD | hrd@example.com | hrd12345 |

Akun karyawan dibuat oleh HRD lewat menu **Master Karyawan** (tombol **+ Tambah Karyawan**). Setelah itu karyawan bisa login lewat tab **Employee**.

## Alur Pemakaian

1. Login sebagai HRD (tab **HRD**), buka **Master Karyawan**, lalu tambahkan satu karyawan.
2. Keluar, lalu login sebagai karyawan itu (tab **Employee**).
3. Pilih foto bukti, lalu tekan **Kirim Absensi & Foto Bukti**.
4. Keluar, login lagi sebagai HRD, buka **Monitoring Absensi**. Presensi tadi tampil beserta foto buktinya.

## Ringkasan API

Token dikirim lewat header `Authorization: Bearer <accessToken>`.

| Method | Endpoint | Service | Role | Fungsi |
|---|---|---|---|---|
| POST | `/auth/login` | 3001 | publik | Login, mendapat token |
| GET | `/auth/me` | 3001 | login | Data pemilik token (dipakai antar service) |
| POST | `/employees` | 3001 | HRD | Tambah karyawan |
| GET | `/employees` | 3001 | HRD | Daftar karyawan |
| GET | `/employees/:id` | 3001 | HRD | Detail karyawan |
| PATCH | `/employees/:id` | 3001 | HRD | Ubah data karyawan |
| POST | `/attendances` | 3002 | EMPLOYEE | Presensi dengan upload foto (field `photo`) |
| GET | `/attendances` | 3002 | HRD | Semua presensi (filter `employeeId`, `from`, `to`) |
| GET | `/attendances/employee/:employeeId` | 3002 | HRD | Presensi satu karyawan |
| GET | `/attendances/:id/photo` | 3002 | HRD | Foto bukti presensi |
| DELETE | `/attendances/:id` | 3002 | HRD | Hapus presensi yang tidak valid (beserta fotonya) |

## Catatan Desain

- Password disimpan sebagai hash bcrypt.
- Foto divalidasi lewat isi file (JPG atau PNG), bukan hanya ekstensi, dan dibatasi 2 MB.
- Tanggal dan waktu presensi diambil dari server, bukan dari perangkat karyawan.
- Karyawan dinonaktifkan (bukan dihapus) agar riwayat presensinya tetap terjaga.
- Akses dibatasi berdasarkan role di server (guard pada setiap endpoint), bukan hanya disembunyikan di tampilan.