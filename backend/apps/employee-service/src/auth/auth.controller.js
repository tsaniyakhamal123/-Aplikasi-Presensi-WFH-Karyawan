import { Controller, Get, Post, Body, Req, Bind, Dependencies, HttpCode, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';

@Controller('auth')
@Dependencies(AuthService)
export class AuthController {
  constructor(authService) {
    this.authService = authService;
  }

  @Post('login')
  @HttpCode(200)
  @Bind(Body())
  login(body = {}) {
    return this.authService.login(body.email, body.password, body.role);
  }
  @Get('me')
  @UseGuards(AuthGuard)
  @Bind(Req())
  me(req) {
    return this.authService.me(req.user.sub);
  }
}