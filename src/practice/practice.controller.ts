import {
  Controller,
  Get,
  Post,
  Query,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { PracticeService } from './practice.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('practice')
export class PracticeController {
  constructor(private practiceService: PracticeService) {}

  @UseGuards(JwtAuthGuard)
  @Get('questions')
  async getPracticeQuestions(
    @Request() req: any,
    @Query('topic') topic: string,
    @Query('difficulty') difficulty?: string,
    @Query('count') count: string = '5',
  ) {
    const userId = req.user._id.toString();
    const questionCount = Math.min(parseInt(count) || 5, 10);

    return this.practiceService.createPracticeSession(
      userId,
      topic,
      difficulty,
      questionCount,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Post('submit')
  async submitPracticeSession(
    @Body()
    body: {
      sessionId: string;
      answers: Array<{
        questionId: string;
        selectedIndex: number;
        timeSpent: number;
      }>;
      totalTime: number;
    },
  ) {
    return this.practiceService.submitPracticeSession(
      body.sessionId,
      body.answers,
      body.totalTime,
    );
  }
}
