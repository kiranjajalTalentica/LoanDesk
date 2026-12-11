import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(private readonly jwtService: JwtService) {}

  async login(mobile: string, otp: string) {
    if (otp !== '123456') {
      throw new UnauthorizedException('Invalid OTP');
    }

    const users: Record<string, {
      id: string;
      name: string;
      role: string;
      }> = {
      '9876543210': {
          id: 'user-ops-001',
          name: 'Operations User',
          role: 'OPS',
      },
      '9876543211': {
          id: 'user-credit-001',
          name: 'Credit User',
          role: 'CREDIT',
      },
    };

    const user = users[mobile];

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const payload = {
      sub: user.id,
      role: user.role,
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
      },
    };
  }
}