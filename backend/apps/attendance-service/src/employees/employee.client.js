import {
  Injectable, Dependencies, UnauthorizedException, ForbiddenException,
  NotFoundException, BadGatewayException, ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
@Dependencies(ConfigService)
export class EmployeeClient {
  constructor(config) {
    this.baseUrl = (config.get('EMPLOYEE_SERVICE_URL') || 'http://localhost:3001').replace(/\/$/, '');
  }

  async request(path, token) {
    let res;
    try {
      res = await fetch(`${this.baseUrl}${path}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      throw new ServiceUnavailableException('Employee service tidak dapat dihubungi');
    }
    if (res.ok) return res.json();

    let message;
    try { message = (await res.json()).message; } catch { message = undefined; }

    if (res.status === 401) throw new UnauthorizedException(message || 'Tidak terautentikasi');
    if (res.status === 403) throw new ForbiddenException(message || 'Akses ditolak');
    if (res.status === 404) throw new NotFoundException(message || 'Data tidak ditemukan');
    throw new BadGatewayException('Employee service mengembalikan error');
  }

  getMe(token) { return this.request('/auth/me', token); }
  getEmployee(id, token) { return this.request(`/employees/${id}`, token); }
  listEmployees(token) { return this.request('/employees', token); }
}