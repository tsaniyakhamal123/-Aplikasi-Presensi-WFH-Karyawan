# Aplikasi Presensi WFH dan Monitoring Karyawan

Aplikasi web untuk presensi karyawan yang bekerja dari rumah (WFH), lengkap dengan foto bukti, dan monitoring oleh HRD.
Dibuat untuk Fullstack Developer Skill Test (Dexa Group). Aplikasi ini dijalankan secara lokal.

## Hak Akses per Role

Ada dua role. Role dipilih saat login (tab **Employee** atau **HRD**) dan harus sesuai dengan role akun.

| Fitur | Employee | HRD |
|---|---|---|
| Login | Ya | Ya |
| Presensi WFH (tanggal dan waktu tercatat otomatis oleh server) | Ya | Tidak |
| Upload foto bukti presensi (JPG atau PNG, maksimal 2 MB) | Ya | Tidak |
| Melihat riwayat presensi sendiri dan status presensi hari ini (sudah atau belum) | Ya | Tidak |
| Melihat daftar presensi semua karyawan | Tidak | Ya |
| Filter presensi per karyawan (bisa dicari dengan mengetik nama atau kode) dan per rentang tanggal | Tidak | Ya |
| Ringkasan total presensi | Tidak | Ya |
| Melihat foto bukti presensi | Tidak | Ya |
| Menghapus presensi yang tidak valid | Tidak | Ya |
| Menambah data karyawan | Tidak | Ya |
| Mengubah data karyawan (termasuk reset password, mengaktifkan dan menonaktifkan akun) | Tidak | Ya |

Ringkasnya:
- **Employee** bisa login, melakukan presensi, mengunggah foto bukti, dan melihat riwayat presensinya sendiri. Jika hari itu belum presensi, muncul pengingat "Anda belum presensi WFH hari ini".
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

![Arsitektur Microservices](docs/arsitektur.png)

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
  database/                 # SQL pembuatan tabel (employee_db.sql dan attendance_db.sql)
  docs/                     # use case diagram dan arsitektur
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

Klik kanan `employee_db` > **Query Tool**, buka file [`database/employee_db.sql`](database/employee_db.sql) (ikon **Open File**, atau tempel isinya), lalu jalankan (F5).
File ini membuat tabel `employees` dan akun HRD awal.

### 3. Buat tabel `attendance_db`

Klik kanan `attendance_db` > **Query Tool**, buka file [`database/attendance_db.sql`](database/attendance_db.sql), lalu jalankan (F5).
File ini membuat tabel `attendances`.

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
3. Pilih foto bukti, lalu tekan **Kirim Presensi & Foto Bukti (Clock-In)**. Banner berubah menjadi "Anda sudah presensi WFH hari ini" dan presensi muncul di riwayat.
4. Keluar, login lagi sebagai HRD, buka **Monitoring Presensi**. Presensi tadi tampil beserta foto buktinya.
5. Jika foto tidak valid, HRD menekan **Hapus** pada baris presensi tersebut.
6. Karyawan membuka portalnya lagi: presensi itu hilang dari riwayat, banner kembali "Anda belum presensi WFH hari ini", dan karyawan bisa presensi ulang.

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
| GET | `/attendances/me` | 3002 | EMPLOYEE | Riwayat presensi milik sendiri (30 terakhir) |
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
- Satu karyawan hanya bisa presensi sekali per hari (tanggal WIB). Jika foto salah, HRD dapat menghapus presensi itu agar karyawan bisa presensi ulang.
- Riwayat di portal karyawan diambil dari server (bukan disimpan di browser), jadi presensi yang dihapus HRD langsung ikut hilang dan status "sudah atau belum presensi hari ini" selalu akurat.