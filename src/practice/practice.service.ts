import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  PracticeSession,
  PracticeSessionDocument,
} from './schemas/practice-session.schema';
import { QuestionsService } from '../questions/questions.service';
import { UsersService } from '../users/users.service';
import { randomUUID } from 'crypto';

@Injectable()
export class PracticeService {
  constructor(
    @InjectModel(PracticeSession.name)
    private practiceSessionModel: Model<PracticeSessionDocument>,
    private questionsService: QuestionsService,
    private usersService: UsersService,
  ) {}

  async createPracticeSession(
    userId: string,
    topic: string,
    difficulty?: string,
    count: number = 5,
  ) {
    const sessionId = randomUUID();

    // Get random questions
    const questions = this.questionsService.getRandom(topic, count);

    if (questions.length === 0) {
      throw new Error('No questions available for this topic');
    }

    // Create session
    const session = new this.practiceSessionModel({
      userId,
      sessionId,
      topic,
      difficulty,
      questionIds: questions.map((q) => q.id),
    });

    await session.save();

    // Return questions with correct answers for practice mode
    return {
      sessionId,
      questions: questions.map((q) => ({
        id: q.id,
        text: q.text,
        options: q.options,
        topic: q.topic,
        difficulty: q.difficulty,
        correctIndex: q.correctIndex, // Include correct answer for practice
      })),
    };
  }

  async submitPracticeSession(
    sessionId: string,
    answers: Array<{
      questionId: string;
      selectedIndex: number;
      timeSpent: number;
    }>,
    totalTime: number,
  ) {
    const session = await this.practiceSessionModel.findOne({ sessionId });
    if (!session) {
      throw new Error('Practice session not found');
    }

    if (session.completed) {
      throw new Error('Session already completed');
    }

    // Calculate results with speed-based scoring
    const results = [];
    let correctAnswers = 0;
    let totalScore = 0;

    for (const answer of answers) {
      const question = this.questionsService.getById(answer.questionId);
      if (question) {
        const isCorrect = answer.selectedIndex === question.correctIndex;
        if (isCorrect) {
          correctAnswers++;
          // Speed-based scoring: faster answers get more points
          const speedBonus = Math.max(0, 15 - answer.timeSpent) * 10;
          const questionScore = 100 + speedBonus;
          totalScore += questionScore;
        }

        results.push({
          questionId: answer.questionId,
          selectedIndex: answer.selectedIndex,
          timeSpent: answer.timeSpent,
          isCorrect,
        });
      }
    }

    const score = Math.round((correctAnswers / answers.length) * 100);
    const accuracy = (correctAnswers / answers.length) * 100;
    const averageTime = totalTime / answers.length;

    // Update session
    session.completed = true;
    session.score = score;
    session.correctAnswers = correctAnswers;
    session.totalTime = totalTime;
    session.answers = results;
    await session.save();

    // Award XP based on performance
    const baseXP = correctAnswers * 5;
    const speedBonus = averageTime < 10 ? 10 : averageTime < 15 ? 5 : 0;
    const accuracyBonus = accuracy > 80 ? 15 : accuracy > 60 ? 10 : 0;
    const xpEarned = baseXP + speedBonus + accuracyBonus;

    await this.usersService.addXP(session.userId.toString(), xpEarned, false);

    // Generate feedback
    let feedback = '';
    if (accuracy >= 90)
      feedback = "Excellent work! You're mastering this topic! 🌟";
    else if (accuracy >= 70)
      feedback = 'Great job! Keep practicing to improve speed. ⚡';
    else if (accuracy >= 50)
      feedback = 'Good effort! Review the topics you missed. 📚';
    else feedback = 'Keep practicing! Focus on understanding the concepts. 💪';

    return {
      score,
      correctAnswers,
      totalQuestions: answers.length,
      xpEarned,
      accuracy,
      averageTime,
      feedback,
    };
  }
}
