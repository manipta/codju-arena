import {
  Controller,
  Get,
  Query,
  UseGuards,
  Request,
  Post,
  Body,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @UseGuards(JwtAuthGuard)
  @Get('leaderboard')
  async getLeaderboard(
    @Query('period') period: 'weekly' | 'monthly' | 'allTime' = 'weekly',
    @Query('limit') limit: string = '50',
    @Request() req: any,
  ) {
    const limitNum = Math.min(parseInt(limit) || 50, 100);
    const userId = req.user._id.toString();

    return this.usersService.getLeaderboard(period, limitNum, userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  async getUserProfile(@Request() req: any) {
    const user = req.user;

    // Calculate current level
    const levels = [
      { id: 1, name: 'Foundation', minXP: 0, maxXP: 699, color: '#8A8FA8' },
      { id: 2, name: 'Elementary', minXP: 700, maxXP: 1499, color: '#5DCAA5' },
      {
        id: 3,
        name: 'Intermediate',
        minXP: 1500,
        maxXP: 1999,
        color: '#378ADD',
      },
      { id: 4, name: 'Advanced', minXP: 2000, maxXP: 4999, color: '#EF9F27' },
      { id: 5, name: 'Expert', minXP: 5000, maxXP: 9999, color: '#D85A30' },
      { id: 6, name: 'Master', minXP: 10000, maxXP: null, color: '#8B5CF6' },
    ];

    const currentLevel =
      levels.find(
        (level) =>
          user.xp >= level.minXP &&
          (level.maxXP === null || user.xp <= level.maxXP),
      ) || levels[0];

    const nextLevel = levels.find((level) => level.id === currentLevel.id + 1);

    return {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        xp: user.xp,
        level: user.level,
        battleWins: user.battleWins,
        battleLosses: user.battleLosses,
        winStreak: user.winStreak,
        streakCount: user.streakCount,
        lastActiveDate: user.lastActiveDate,
      },
      currentLevel: {
        id: currentLevel.id,
        name: currentLevel.name,
        color: currentLevel.color,
        description: `Level ${currentLevel.id} - ${currentLevel.name}`,
      },
      nextLevel: nextLevel
        ? {
            name: nextLevel.name,
            xpRequired: nextLevel.minXP - user.xp,
          }
        : null,
      levelProgress: {
        current: user.xp - currentLevel.minXP,
        total: currentLevel.maxXP
          ? currentLevel.maxXP - currentLevel.minXP
          : 1000,
        percentage: currentLevel.maxXP
          ? Math.min(
              100,
              ((user.xp - currentLevel.minXP) /
                (currentLevel.maxXP - currentLevel.minXP)) *
                100,
            )
          : 100,
      },
    };
  }

  @UseGuards(JwtAuthGuard)
  @Get('stats')
  async getUserStats(@Request() req: any) {
    const userId = req.user._id.toString();
    return this.usersService.getUserStats(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('update-streak')
  async updateStreak(
    @Request() req: any,
    @Body() body: { activityType: 'battle' | 'practice' | 'daily_challenge' },
  ) {
    const userId = req.user._id.toString();
    return this.usersService.updateStreak(userId, body.activityType);
  }
}
