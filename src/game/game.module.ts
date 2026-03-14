import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GameGateway } from './game.gateway';
import { GameService } from './game.service';
import { RoomService } from './room.service';
import { BattleRoom, BattleRoomSchema } from './schemas/battle-room.schema';
import {
  BattleAnswer,
  BattleAnswerSchema,
} from './schemas/battle-answer.schema';
import { QuestionsModule } from '../questions/questions.module';
import { UsersModule } from '../users';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: BattleRoom.name, schema: BattleRoomSchema },
      { name: BattleAnswer.name, schema: BattleAnswerSchema },
    ]),
    QuestionsModule,
    UsersModule,
  ],
  providers: [GameGateway, GameService, RoomService],
})
export class GameModule {}
