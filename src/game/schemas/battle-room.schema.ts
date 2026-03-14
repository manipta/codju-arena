import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type BattleRoomDocument = BattleRoom & Document;

@Schema({ timestamps: true })
export class BattleRoom {
  @Prop({ required: true, unique: true })
  roomCode: string;

  @Prop({ required: true })
  player1Id: string;

  @Prop({ default: null })
  player2Id: string;

  // 'waiting' | 'active' | 'finished'
  @Prop({ default: 'waiting' })
  status: string;

  @Prop({ default: 'general' })
  topic: string;

  // Array of question IDs from the JSON file
  @Prop({ type: [String], default: [] })
  questionIds: string[];

  @Prop({ default: 0 })
  currentQuestionIndex: number;

  @Prop({ default: 0 })
  player1Score: number;

  @Prop({ default: 0 })
  player2Score: number;

  @Prop({ default: 3 })
  player1Hp: number;

  @Prop({ default: 3 })
  player2Hp: number;

  @Prop({ default: null })
  winnerId: string;

  @Prop({ default: null })
  questionStartedAt: Date;

  @Prop({ default: null })
  finishedAt: Date;
}

export const BattleRoomSchema = SchemaFactory.createForClass(BattleRoom);
