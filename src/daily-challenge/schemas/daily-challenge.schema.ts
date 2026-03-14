import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type DailyChallengeDocument = DailyChallenge & Document;

@Schema({ timestamps: true })
export class DailyChallenge {
  @Prop({ required: true })
  challengeId: string;

  @Prop({ required: true })
  date: string; // YYYY-MM-DD format

  @Prop({ required: true })
  topic: string;

  @Prop({ required: true })
  difficulty: string;

  @Prop({ required: true })
  description: string;

  @Prop({ required: true })
  questionIds: string[];

  @Prop({
    required: true,
    type: {
      xp: { type: Number, required: true },
      badge: { type: String, required: false },
    },
  })
  reward: {
    xp: number;
    badge?: string;
  };

  @Prop({
    type: [
      {
        userId: { type: Types.ObjectId, ref: 'User', required: true },
        completedAt: { type: Date, required: true },
        score: { type: Number, required: true },
      },
    ],
    default: [],
  })
  completions: Array<{
    userId: Types.ObjectId;
    completedAt: Date;
    score: number;
  }>;
}

export const DailyChallengeSchema =
  SchemaFactory.createForClass(DailyChallenge);

// Add indexes
DailyChallengeSchema.index({ date: 1 }, { unique: true });
DailyChallengeSchema.index({ challengeId: 1 }, { unique: true });
