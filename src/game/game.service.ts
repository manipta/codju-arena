import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  BattleAnswer,
  BattleAnswerDocument,
} from './schemas/battle-answer.schema';
import { BattleRoom, BattleRoomDocument } from './schemas/battle-room.schema';
import { QuestionsService } from '../questions/questions.service';

@Injectable()
export class GameService {
  constructor(
    @InjectModel(BattleAnswer.name)
    private answerModel: Model<BattleAnswerDocument>,
    @InjectModel(BattleRoom.name)
    private roomModel: Model<BattleRoomDocument>,
    private questionsService: QuestionsService,
  ) {}

  async recordAnswer(
    roomCode: string,
    playerId: string,
    answerIndex: number,
    serverTimestamp: number, // Date.now() on server — never trust client
  ) {
    const room = await this.roomModel.findOne({ roomCode });
    const questionStartedAt = new Date(room.questionStartedAt).getTime();
    const timeMs = serverTimestamp - questionStartedAt;

    // Get correct answer from JSON — not from client
    const questionId = room.questionIds[room.currentQuestionIndex];
    const question = this.questionsService.getById(questionId);
    const isCorrect = question.correctIndex === answerIndex;

    // Speed bonus
    let points = 0;
    if (isCorrect) {
      if (timeMs <= 5000) points = 15;
      else if (timeMs <= 10000) points = 10;
      else points = 5;
    }

    // Save answer to MongoDB
    await new this.answerModel({
      roomId: room._id.toString(),
      playerId,
      questionIndex: room.currentQuestionIndex,
      answerIndex,
      answeredAt: new Date(serverTimestamp),
      timeMs,
      pointsEarned: points,
      isCorrect,
    }).save();

    // Update room scores + HP using $inc / $set
    const isPlayer1 = room.player1Id === playerId;
    const scoreField = isPlayer1 ? 'player1Score' : 'player2Score';
    const hpField = isPlayer1 ? 'player1Hp' : 'player2Hp';

    if (isCorrect) {
      await this.roomModel.updateOne(
        { roomCode },
        { $inc: { [scoreField]: points } },
      );
    } else {
      await this.roomModel.updateOne({ roomCode }, { $inc: { [hpField]: -1 } });
    }

    // Check if both players answered
    const answers = await this.answerModel.find({
      roomId: room._id.toString(),
      questionIndex: room.currentQuestionIndex,
    });

    const updatedRoom = await this.roomModel.findOne({ roomCode });

    return {
      bothAnswered: answers.length >= 2,
      isCorrect,
      points,
      correctIndex: question.correctIndex,
      room: updatedRoom,
    };
  }

  async handleTimeout(roomCode: string) {
    const room = await this.roomModel.findOne({ roomCode });
    const answers = await this.answerModel.find({
      roomId: room._id.toString(),
      questionIndex: room.currentQuestionIndex,
    });
    const answeredPlayerIds = answers.map((a) => a.playerId);

    for (const playerId of [room.player1Id, room.player2Id]) {
      if (playerId && !answeredPlayerIds.includes(playerId)) {
        await new this.answerModel({
          roomId: room._id.toString(),
          playerId,
          questionIndex: room.currentQuestionIndex,
          answerIndex: null,
          answeredAt: new Date(),
          timeMs: 15000,
          pointsEarned: 0,
          isCorrect: false,
        }).save();
        const hpField = playerId === room.player1Id ? 'player1Hp' : 'player2Hp';
        await this.roomModel.updateOne(
          { roomCode },
          { $inc: { [hpField]: -1 } },
        );
      }
    }
    return this.roomModel.findOne({ roomCode });
  }

  computeXP(won: boolean, winStreak: number, opponentHigherLevel: boolean) {
    if (!won) return 15;
    let xp = 50;
    if (winStreak >= 5) xp = 150;
    else if (winStreak >= 3) xp = 100;
    if (opponentHigherLevel) xp += 20;
    return xp;
  }
}
