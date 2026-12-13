import { EntitySchema } from 'typeorm';

export const Attendance = new EntitySchema({
  name: 'Attendance',
  tableName: 'attendances',
  columns: {
    id: {
      type: Number,
      primary: true,
      generated: true,
    },
    employeeId: {
      name: 'employee_id',
      type: Number,
    },
    checkInAt: {
      name: 'check_in_at',
      type: 'timestamptz',
      createDate: true,
    },
    photoPath: {
      name: 'photo_path',
      type: String,
      length: 255,
    },
  },
});