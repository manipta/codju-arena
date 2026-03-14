import {
  Controller,
  Post,
  Body,
  Get,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto, LoginDto } from './dto/auth.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  async getProfile(@Request() req: any) {
    const user = req.user;

    return {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        xp: user.xp || 0,
        level: user.level || 1,
        battleWins: user.battleWins || 0,
        battleLosses: user.battleLosses || 0,
        winStreak: user.winStreak || 0,
        streakCount: user.streakCount || 0,
      },
    };
  }
}
