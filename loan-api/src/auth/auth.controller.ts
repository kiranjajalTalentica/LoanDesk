import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { Public } from './decorators/public/public.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  login(
    @Body('mobile') mobile: string,
    @Body('otp') otp: string,
  ) {
    return this.authService.login(mobile, otp);
  }
}