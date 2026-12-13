import { EntitySchema } from 'typeorm';

export const EmployeeRole = {
  EMPLOYEE: 'EMPLOYEE',
  HRD: 'HRD',
};

export const Employee = new EntitySchema({
  name: 'Employee',
  tableName: 'employees',
  columns: {
    id: {
      type: Number,
      primary: true,
      generated: true,
    },
    employeeCode: {
      name: 'employee_code',
      type: String,
      length: 20,
      unique: true,
    },
    fullName: {
      name: 'full_name',
      type: String,
      length: 100,
    },
    email: {
      type: String,
      length: 100,
      unique: true,
    },
    passwordHash: {
      name: 'password_hash',
      type: String,
      length: 255,
      select: false,
    },
    position: {
      type: String,
      length: 100,
      nullable: true,
    },
    phone: {
      type: String,
      length: 20,
      nullable: true,
    },
    role: {
      type: 'enum',
      enum: Object.values(EmployeeRole),
      default: EmployeeRole.EMPLOYEE,
    },
    isActive: {
      name: 'is_active',
      type: Boolean,
      default: true,
    },
    createdBy: {
      name: 'created_by',
      type: Number,
      nullable: true,
    },
    createdAt: {
      name: 'created_at',
      type: 'timestamptz',
      createDate: true,
    },
    updatedAt: {
      name: 'updated_at',
      type: 'timestamptz',
      updateDate: true,
    },
  },
  relations: {
    creator: {
      type: 'many-to-one',
      target: 'Employee',
      joinColumn: { name: 'created_by' },
      nullable: true,
    },
  },
});