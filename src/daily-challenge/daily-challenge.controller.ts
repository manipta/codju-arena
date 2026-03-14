import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { DailyChallengeService } from './daily-challenge.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('daily-challenge')
export class DailyChallengeController {
  constructor(private dailyChallengeService: DailyChallengeService) {}

  @UseGuards(JwtAuthGuard)
  @Get('today')
  async getTodaysChallenge(@Request() req: any) {
    const userId = req.user._id.toString();
    return this.dailyChallengeService.getTodaysChallenge(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('submit')
  async submitDailyChallenge(
    @Request() req: any,
    @Body()
    body: {
      challengeId: string;
      answers: Array<{
        questionId: string;
        selectedIndex: number;
        timeSpent: number;
      }>;
    },
  ) {
    const userId = req.user._id.toString();
    return this.dailyChallengeService.submitDailyChallenge(
      body.challengeId,
      userId,
      body.answers,
    );
  }
}
