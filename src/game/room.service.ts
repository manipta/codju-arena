import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BattleRoom, BattleRoomDocument } from './schemas/battle-room.schema';
import { QuestionsService } from '../questions/questions.service';

@Injectable()
export class RoomService {
  constructor(
    @InjectModel(BattleRoom.name)
    private roomModel: Model<BattleRoomDocument>,
    private questionsService: QuestionsService,
  ) {}

  generateCode(): string {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  }

  async createRoom(player1Id: string, topic: string): Promise<BattleRoom> {
    const questions = this.questionsService.getRandom(topic, 5);
    const room = new this.roomModel({
      roomCode: this.generateCode(),
      player1Id,
      topic,
      questionIds: questions.map((q) => q.id),
      status: 'waiting',
    });
    return room.save();
  }

  async joinRoom(roomCode: string, player2Id: string): Promise<BattleRoom> {
    const room = await this.roomModel.findOne({ roomCode });
    if (!room) throw new Error('Room not found');
    if (room.player2Id) throw new Error('Room is full');
    room.player2Id = player2Id;
    room.status = 'active';
    return room.save();
  }

  async getRoom(roomCode: string): Promise<BattleRoomDocument> {
    return this.roomModel.findOne({ roomCode });
  }

  async updateRoom(
    roomCode: string,
    updates: Partial<BattleRoom>,
  ): Promise<BattleRoomDocument> {
    return this.roomModel.findOneAndUpdate(
      { roomCode },
      { $set: updates },
      { new: true },
    );
  }
}
