import { Injectable, Dependencies, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
//buat cek token
@Injectable()
@Dependencies(JwtService)
export class AuthGuard {
  constructor(jwt) {
    this.jwt = jwt;
  }

  async canActivate(context) {
    const request = context.switchToHttp().getRequest();
    const [type, token] = (request.headers.authorization || '').split(' ');

    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException('Token tidak ditemukan');
    }

    try {
      request.user = await this.jwt.verifyAsync(token);
      request.token = token;
    } catch {
      throw new UnauthorizedException('Token tidak valid atau kedaluwarsa');
    }
    return true;
  }
}