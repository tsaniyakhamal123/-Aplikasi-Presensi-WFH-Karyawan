import {
  Injectable,
  Dependencies,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, writeFile, unlink, access } from 'node:fs/promises';
import { join, resolve, extname, sep } from 'node:path';
import { Attendance } from './attendance.entity';
import { EmployeeClient } from '../employees/employee.client';

const UPLOAD_DIR = join(process.cwd(), 'apps', 'attendance-service', 'uploads');

function detectImageType(buffer) {
  if (buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  const pngHeader = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buffer.length > 8 && pngHeader.every((byte, i) => buffer[i] === byte)) {
    return 'png';
  }
  return null;
}

function isValidDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const d = new Date(text);
  return !isNaN(d) && d.toISOString().slice(0, 10) === text;
}

@Injectable()
@Dependencies(getRepositoryToken(Attendance), EmployeeClient)
export class AttendancesService {
  constructor(attendances, employeeClient) {
    this.attendances = attendances;
    this.employeeClient = employeeClient;
  }

  async create(employeeId, file, token) {
    if (!file) {
      throw new BadRequestException('Foto bukti wajib diupload (field "photo")');
    }

    const ext = detectImageType(file.buffer);
    if (!ext) {
      throw new BadRequestException('Foto harus berformat JPG atau PNG');
    }

    // Tanya employee-service lewat API: apakah akun ini masih aktif? (403 jika tidak)
    await this.employeeClient.getMe(token);
    // Satu karyawan hanya boleh presensi sekali per hari (tanggal WIB)
    const sudahPresensi = await this.attendances
      .createQueryBuilder('a')
      .where('a.employee_id = :employeeId', { employeeId })
      .andWhere("(a.check_in_at AT TIME ZONE 'Asia/Jakarta')::date = (NOW() AT TIME ZONE 'Asia/Jakarta')::date")
      .getCount();
    if (sudahPresensi > 0) {
      throw new ConflictException('Kamu sudah presensi hari ini');
    }

    await mkdir(UPLOAD_DIR, { recursive: true });
    const fileName = `${randomUUID()}.${ext}`;
    const filePath = join(UPLOAD_DIR, fileName);
    await writeFile(filePath, file.buffer);

    try {
      const saved = await this.attendances.save({
        employeeId,
        photoPath: fileName,
      });
      return {
        id: saved.id,
        employeeId: saved.employeeId,
        checkInAt: saved.checkInAt,
        photoPath: saved.photoPath,
      };
    } catch (err) {
      await unlink(filePath).catch(() => {});
      throw err;
    }
  }

  async getPhoto(id) {
    const row = await this.attendances.findOneBy({ id });
    if (!row) {
      throw new NotFoundException('Presensi tidak ditemukan');
    }

    const filePath = resolve(UPLOAD_DIR, row.photoPath);
    if (!filePath.startsWith(UPLOAD_DIR + sep)) {
      throw new NotFoundException('File foto tidak ditemukan');
    }
    try {
      await access(filePath);
    } catch {
      throw new NotFoundException('File foto tidak ditemukan');
    }

    const type = extname(filePath).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';
    return { stream: createReadStream(filePath), type };
  }

  async findByEmployee(employeeId, query, token) {
    // Data karyawan diambil dari employee-service (404 jika tidak ada)
    const employee = await this.employeeClient.getEmployee(employeeId, token);

    const rows = await this.findRows({ ...query, employeeId: String(employeeId) });

    return {
      employee: {
        id: employee.id,
        employeeCode: employee.employeeCode,
        fullName: employee.fullName,
        position: employee.position,
      },
      total: rows.length,
      attendances: rows.map((r) => ({
        id: r.id,
        checkInAt: r.checkInAt,
        photoPath: r.photoPath,
        photoUrl: r.photoUrl,
      })),
    };
  }

  async findAll(query, token) {
    const rows = await this.findRows(query);
    if (rows.length === 0) return [];

    // Nama karyawan dilengkapi lewat employee-service (bukan JOIN antar database)
    const employees = await this.employeeClient.listEmployees(token);
    const byId = new Map(employees.map((e) => [e.id, e]));

    return rows.map((row) => {
      const e = byId.get(row.employeeId);
      return {
        ...row,
        employeeCode: e ? e.employeeCode : null,
        fullName: e ? e.fullName : null,
      };
    });
  }

    async findMine(employeeId) {
    const rows = await this.attendances.find({
      where: { employeeId },
      order: { checkInAt: 'DESC' },
      take: 30,
    });
    return rows.map((r) => ({ id: r.id, checkInAt: r.checkInAt }));
  }

    // HRD menghapus presensi yang tidak valid, beserta file fotonya
  async remove(id) {
    const row = await this.attendances.findOneBy({ id });
    if (!row) {
      throw new NotFoundException('Presensi tidak ditemukan');
    }

    await this.attendances.delete({ id });

    const filePath = resolve(UPLOAD_DIR, row.photoPath);
    if (filePath.startsWith(UPLOAD_DIR + sep)) {
      await unlink(filePath).catch(() => {});
    }
    return { message: 'Presensi berhasil dihapus' };
  }

  async findRows(query) {
    const { employeeId, from, to } = query;
    const localDate = "(a.check_in_at AT TIME ZONE 'Asia/Jakarta')::date";

    const qb = this.attendances
      .createQueryBuilder('a')
      .select('a.id', 'id')
      .addSelect('a.employee_id', 'employeeId')
      .addSelect('a.check_in_at', 'checkInAt')
      .addSelect('a.photo_path', 'photoPath')
      .orderBy('a.check_in_at', 'DESC');

    if (employeeId !== undefined) {
      if (!/^\d+$/.test(employeeId)) {
        throw new BadRequestException('employeeId harus berupa angka');
      }
      qb.andWhere('a.employee_id = :employeeId', {
        employeeId: Number(employeeId),
      });
    }
    if (from !== undefined) {
      if (!isValidDate(from)) {
        throw new BadRequestException('from harus berformat YYYY-MM-DD');
      }
      qb.andWhere(`${localDate} >= :from`, { from });
    }
    if (to !== undefined) {
      if (!isValidDate(to)) {
        throw new BadRequestException('to harus berformat YYYY-MM-DD');
      }
      qb.andWhere(`${localDate} <= :to`, { to });
    }

    const rows = await qb.getRawMany();
    return rows.map((row) => ({ ...row, photoUrl: `/attendances/${row.id}/photo` }));
  }
}