import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, unique: true })
  email: string;

  @Prop({ required: true })
  passwordHash: string;

  @Prop({ default: 0 })
  xp: number;

  @Prop({ default: 1 })
  level: number; // 1=Seed 2=Scout 3=Spark 4=Blaze 5=Nova

  @Prop({ default: 0 })
  streakCount: number;

  @Prop({ default: null })
  lastActiveDate: Date;

  @Prop({ default: 0 })
  battleWins: number;

  @Prop({ default: 0 })
  battleLosses: number;

  @Prop({ default: 0 })
  winStreak: number; // current consecutive wins
}

export const UserSchema = SchemaFactory.createForClass(User);

// Add indexes for leaderboard performance
UserSchema.index({ xp: -1, battleWins: -1, winStreak: -1 });
UserSchema.index({ lastActiveDate: -1 });
// Email index is already created by unique: true in @Prop decorator
