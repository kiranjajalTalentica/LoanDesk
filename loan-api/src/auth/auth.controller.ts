import { Body, Controller, Post, Get } from '@nestjs/common';
import { AuthService } from './auth.service';
import { Public } from './decorators/public/public.decorator';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user/current-user.decorator';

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

  @Get('me')
  getProfile(@CurrentUser() user: AuthenticatedUser) {
    return user
  }
}