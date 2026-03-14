import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  DailyChallenge,
  DailyChallengeDocument,
} from './schemas/daily-challenge.schema';
import { QuestionsService } from '../questions/questions.service';
import { UsersService } from '../users/users.service';
import { randomUUID } from 'crypto';

@Injectable()
export class DailyChallengeService {
  constructor(
    @InjectModel(DailyChallenge.name)
    private dailyChallengeModel: Model<DailyChallengeDocument>,
    private questionsService: QuestionsService,
    private usersService: UsersService,
  ) {}

  async getTodaysChallenge(userId: string) {
    const today = new Date().toISOString().split('T')[0];

    let challenge = await this.dailyChallengeModel.findOne({ date: today });

    // Create today's challenge if it doesn't exist
    if (!challenge) {
      challenge = await this.createDailyChallenge(today);
    }

    // Check if user has completed it
    const userCompletion = challenge.completions.find(
      (c) => c.userId.toString() === userId,
    );

    // Get questions for the challenge
    const questions = challenge.questionIds
      .map((id) => {
        const question = this.questionsService.getById(id);
        return question
          ? {
              id: question.id,
              text: question.text,
              options: question.options,
              correctIndex: question.correctIndex, // Include correct answer for daily challenge
            }
          : null;
      })
      .filter(Boolean);

    return {
      challengeId: challenge.challengeId,
      date: challenge.date,
      topic: challenge.topic,
      difficulty: challenge.difficulty,
      description: challenge.description,
      isCompleted: !!userCompletion,
      reward: challenge.reward,
      questions: userCompletion ? [] : questions, // Don't send questions if already completed
    };
  }

  async submitDailyChallenge(
    challengeId: string,
    userId: string,
    answers: Array<{
      questionId: string;
      selectedIndex: number;
      timeSpent: number;
    }>,
  ) {
    const challenge = await this.dailyChallengeModel.findOne({ challengeId });
    if (!challenge) {
      throw new Error('Daily challenge not found');
    }

    // Check if user already completed
    const existingCompletion = challenge.completions.find(
      (c) => c.userId.toString() === userId,
    );
    if (existingCompletion) {
      throw new Error('Challenge already completed today');
    }

    // Calculate results with detailed scoring
    let correctAnswers = 0;
    let totalScore = 0;

    for (const answer of answers) {
      const question = this.questionsService.getById(answer.questionId);
      if (question && answer.selectedIndex === question.correctIndex) {
        correctAnswers++;
        // Speed-based scoring for daily challenges
        const speedBonus = Math.max(0, 20 - answer.timeSpent) * 5;
        totalScore += 100 + speedBonus;
      }
    }

    const score = Math.round((correctAnswers / answers.length) * 100);
    const baseXP = challenge.reward.xp;
    const performanceBonus =
      score > 90 ? 25 : score > 70 ? 15 : score > 50 ? 10 : 0;
    const xpEarned = baseXP + performanceBonus;

    // Add completion
    challenge.completions.push({
      userId: userId as any,
      completedAt: new Date(),
      score,
    });
    await challenge.save();

    // Award XP and update streak
    await this.usersService.addXP(userId, xpEarned, false);
    const streakResult = await this.usersService.updateStreak(
      userId,
      'daily_challenge',
    );

    // Determine rank
    let rank = 'F';
    if (score >= 95) rank = 'S';
    else if (score >= 85) rank = 'A';
    else if (score >= 75) rank = 'B';
    else if (score >= 65) rank = 'C';
    else if (score >= 50) rank = 'D';

    return {
      score,
      correctAnswers,
      totalQuestions: answers.length,
      xpEarned,
      rank,
      isNewPersonalBest: score > 90, // Mock logic
      streakUpdated: streakResult.streakUpdated,
      newStreakCount: streakResult.streakCount,
    };
  }

  private async createDailyChallenge(date: string) {
    const topics = ['general', 'science', 'math', 'history', 'tech'];
    const difficulties = ['easy', 'medium', 'hard'];

    const topic = topics[Math.floor(Math.random() * topics.length)];
    const difficulty =
      difficulties[Math.floor(Math.random() * difficulties.length)];

    // Get 5 random questions for the challenge
    const questions = this.questionsService.getRandom(topic, 5);

    const challenge = new this.dailyChallengeModel({
      challengeId: randomUUID(),
      date,
      topic,
      difficulty,
      description: `Today's ${topic.charAt(0).toUpperCase() + topic.slice(1)} Challenge`,
      questionIds: questions.map((q) => q.id),
      reward: {
        xp: 50,
        badge: 'Daily Warrior',
      },
      completions: [],
    });

    return challenge.save();
  }
}
