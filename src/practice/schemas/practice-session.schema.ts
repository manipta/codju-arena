import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PracticeSessionDocument = PracticeSession & Document;

@Schema({ timestamps: true })
export class PracticeSession {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  userId: Types.ObjectId;

  @Prop({ required: true })
  sessionId: string;

  @Prop({ required: true })
  topic: string;

  @Prop()
  difficulty?: string;

  @Prop({ required: true })
  questionIds: string[];

  @Prop({ default: false })
  completed: boolean;

  @Prop()
  score?: number;

  @Prop()
  correctAnswers?: number;

  @Prop()
  totalTime?: number;

  @Prop({
    type: [
      {
        questionId: { type: String, required: true },
        selectedIndex: { type: Number, required: true },
        timeSpent: { type: Number, required: true },
        isCorrect: { type: Boolean, required: true },
      },
    ],
  })
  answers?: Array<{
    questionId: string;
    selectedIndex: number;
    timeSpent: number;
    isCorrect: boolean;
  }>;
}

export const PracticeSessionSchema =
  SchemaFactory.createForClass(PracticeSession);

// Add indexes
PracticeSessionSchema.index({ userId: 1, createdAt: -1 });
PracticeSessionSchema.index({ sessionId: 1 }, { unique: true });
