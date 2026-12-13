import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Req,
  Bind,
  Dependencies,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { EmployeesService } from './employees.service';

@Controller('employees')
@UseGuards(AuthGuard, RolesGuard)
@Roles('HRD')
@Dependencies(EmployeesService)
export class EmployeesController {
  constructor(employeesService) {
    this.employeesService = employeesService;
  }

  @Get()
  findAll() {
    return this.employeesService.findAll();
  }

  @Get(':id')
  @Bind(Param('id', ParseIntPipe))
  findOne(id) {
    return this.employeesService.findOne(id);
  }

  @Post()
  @Bind(Body(), Req())
  create(body = {}, req) {
    return this.employeesService.create(body, req.user.sub);
  }

  @Patch(':id')
  @Bind(Param('id', ParseIntPipe), Body(), Req())
  update(id, body = {}, req) {
    return this.employeesService.update(id, body, req.user.sub);
  }
}