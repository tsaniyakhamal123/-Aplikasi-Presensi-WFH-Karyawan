import {
  Controller,
  Get,
  Post,
  Delete,
  Query,
  Param,
  Req,
  UploadedFile,
  UseInterceptors,
  Bind,
  Dependencies,
  UseGuards,
  ParseIntPipe,
  StreamableFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { AttendancesService } from './attendances.service';

const MAX_PHOTO_SIZE = 2 * 1024 * 1024; // 2 MB

@Controller('attendances')
@UseGuards(AuthGuard, RolesGuard)
@Dependencies(AttendancesService)
export class AttendancesController {
  constructor(attendancesService) {
    this.attendancesService = attendancesService;
  }

  @Post()
  @Roles('EMPLOYEE')
  @UseInterceptors(
    FileInterceptor('photo', { limits: { fileSize: MAX_PHOTO_SIZE, files: 1 } }),
  )
  @Bind(UploadedFile(), Req())
  create(file, req) {
    return this.attendancesService.create(req.user.sub, file, req.token);
  }

  @Get('employee/:employeeId')
  @Roles('HRD')
  @Bind(Param('employeeId', ParseIntPipe), Query(), Req())
  findByEmployee(employeeId, query = {}, req) {
    return this.attendancesService.findByEmployee(employeeId, query, req.token);
  }

  @Get(':id/photo')
  @Roles('HRD')
  @Bind(Param('id', ParseIntPipe))
  async photo(id) {
    const { stream, type } = await this.attendancesService.getPhoto(id);
    return new StreamableFile(stream, { type, disposition: 'inline' });
  }

  @Get()
  @Roles('HRD')
  @Bind(Query(), Req())
  findAll(query = {}, req) {
    return this.attendancesService.findAll(query, req.token);
  }

  @Delete(':id')
  @Roles('HRD')
  @Bind(Param('id', ParseIntPipe))
  remove(id) {
    return this.attendancesService.remove(id);
  }

  @Get('me')
  @Roles('EMPLOYEE')
  @Bind(Req())
  findMine(req) {
    return this.attendancesService.findMine(req.user.sub);
  }
}