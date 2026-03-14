import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '@nestjs/config';
import { GameModule } from './game/game.module';
import { UsersModule } from './users';
import { AuthModule } from './auth/auth.module';
import { QuestionsModule } from './questions/questions.module';
import { PracticeModule } from './practice/practice.module';
import { DailyChallengeModule } from './daily-challenge/daily-challenge.module';
import { NotificationsModule } from './notifications/notifications.module';
import { LevelsModule } from './levels/levels.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRoot(process.env.MONGODB_URI),
    GameModule,
    UsersModule,
    AuthModule,
    QuestionsModule,
    PracticeModule,
    DailyChallengeModule,
    NotificationsModule,
    LevelsModule,
  ],
})
export class AppModule {}
