import {
  Injectable,
  Dependencies,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Employee, EmployeeRole } from './employee.entity';

const ROLES = Object.values(EmployeeRole);

function handleDbError(err) {
  const code = (err.driverError || err).code;
  if (code === '23505') {
    throw new ConflictException('Email atau kode karyawan sudah terdaftar');
  }
  if (code === '22001') {
    throw new BadRequestException('Ada data yang terlalu panjang');
  }
  throw err;
}

function present(e) {
  return {
    id: e.id,
    employeeCode: e.employeeCode,
    fullName: e.fullName,
    email: e.email,
    position: e.position,
    phone: e.phone,
    role: e.role,
    isActive: e.isActive,
  };
}

@Injectable()
@Dependencies(getRepositoryToken(Employee))
export class EmployeesService {
  constructor(employees) {
    this.employees = employees;
  }

  async findAll() {
    const list = await this.employees.find({ order: { id: 'ASC' } });
    return list.map(present);
  }

  async findOne(id) {
    const employee = await this.employees.findOneBy({ id });
    if (!employee) {
      throw new NotFoundException('Karyawan tidak ditemukan');
    }
    return present(employee);
  }

  async create(dto, creatorId) {
    const { employeeCode, fullName, email, password, position, phone } = dto;
    const role = dto.role || EmployeeRole.EMPLOYEE;

    const required = { employeeCode, fullName, email, password };
    for (const [name, value] of Object.entries(required)) {
      if (typeof value !== 'string' || !value.trim()) {
        throw new BadRequestException(`${name} wajib diisi`);
      }
    }
    if (password.length < 6) {
      throw new BadRequestException('password minimal 6 karakter');
    }
    if (!ROLES.includes(role)) {
      throw new BadRequestException('role harus EMPLOYEE atau HRD');
    }

    try {
      const saved = await this.employees.save({
        employeeCode: employeeCode.trim(),
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        passwordHash: await bcrypt.hash(password, 10),
        position,
        phone,
        role,
        createdBy: creatorId,
      });
      return present(saved);
    } catch (err) {
      handleDbError(err);
    }
  }

  async update(id, dto, requesterId) {
    const current = await this.employees.findOneBy({ id });
    if (!current) {
      throw new NotFoundException('Karyawan tidak ditemukan');
    }

    const data = {};

    for (const key of ['employeeCode', 'fullName', 'email']) {
      if (dto[key] === undefined) continue;
      if (typeof dto[key] !== 'string' || !dto[key].trim()) {
        throw new BadRequestException(`${key} tidak boleh kosong`);
      }
      data[key] =
        key === 'email' ? dto[key].trim().toLowerCase() : dto[key].trim();
    }

    for (const key of ['position', 'phone']) {
      if (dto[key] === undefined) continue;
      if (dto[key] !== null && typeof dto[key] !== 'string') {
        throw new BadRequestException(`${key} harus berupa teks`);
      }
      data[key] = dto[key];
    }

    if (dto.role !== undefined) {
      if (!ROLES.includes(dto.role)) {
        throw new BadRequestException('role harus EMPLOYEE atau HRD');
      }
      data.role = dto.role;
    }

    if (dto.isActive !== undefined) {
      if (typeof dto.isActive !== 'boolean') {
        throw new BadRequestException('isActive harus true atau false');
      }
      data.isActive = dto.isActive;
    }

    if (dto.password !== undefined) {
      if (typeof dto.password !== 'string' || dto.password.length < 6) {
        throw new BadRequestException('password minimal 6 karakter');
      }
      data.passwordHash = await bcrypt.hash(dto.password, 10);
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException('Tidak ada data yang diubah');
    }

    if (
      id === requesterId &&
      ((data.role && data.role !== current.role) || data.isActive === false)
    ) {
      throw new BadRequestException(
        'Tidak bisa mengubah role atau menonaktifkan akun sendiri',
      );
    }

    try {
      await this.employees.update({ id }, data);
    } catch (err) {
      handleDbError(err);
    }

    return present(await this.employees.findOneBy({ id }));
  }
}