import {
  Injectable,
  Dependencies,
  BadRequestException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Employee, EmployeeRole } from '../employees/employee.entity';

@Injectable()
@Dependencies(getRepositoryToken(Employee), JwtService)
export class AuthService {
  constructor(employees, jwt) {
    this.employees = employees;
    this.jwt = jwt;
  }

  async login(email, password, role) {
    if (!Object.values(EmployeeRole).includes(role)) {
      throw new BadRequestException('role harus EMPLOYEE atau HRD');
    }
    if (typeof email !== 'string' || typeof password !== 'string') {
      throw new UnauthorizedException('Email, password, atau role salah');
    }

    const user = await this.employees.findOne({
      where: { email: email.trim().toLowerCase(), role, isActive: true },
      select: { id: true, fullName: true, role: true, passwordHash: true },
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('Email, password, atau role salah');
    }

    return {
      accessToken: await this.jwt.signAsync({ sub: user.id, role: user.role }),
      user: { id: user.id, fullName: user.fullName, role: user.role },
    };
  }

  async me(id) {
    const user = await this.employees.findOneBy({ id });
    if (!user || !user.isActive) {
      throw new ForbiddenException('Akun tidak aktif');
    }
    return {
      id: user.id,
      fullName: user.fullName,
      role: user.role,
      isActive: user.isActive,
    };
  }
}