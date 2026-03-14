import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type BattleAnswerDocument = BattleAnswer & Document;

@Schema()
export class BattleAnswer {
  @Prop({ required: true })
  roomId: string;

  @Prop({ required: true })
  playerId: string;

  @Prop({ required: true })
  questionIndex: number;

  @Prop({ default: null })
  answerIndex: number; // null = timed out

  @Prop({ required: true })
  answeredAt: Date;

  @Prop({ default: 0 })
  timeMs: number;

  @Prop({ default: 0 })
  pointsEarned: number;

  @Prop({ default: false })
  isCorrect: boolean;
}

export const BattleAnswerSchema = SchemaFactory.createForClass(BattleAnswer);
