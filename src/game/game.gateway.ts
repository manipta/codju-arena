import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { GameService } from './game.service';
import { RoomService } from './room.service';
import { UsersService } from '../users';
import { QuestionsService } from '../questions/questions.service';

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
    methods: ['GET', 'POST'],
    allowedHeaders: [
      'Origin',
      'X-Requested-With',
      'Content-Type',
      'Accept',
      'Authorization',
    ],
    credentials: true,
  },
})
export class GameGateway implements OnGatewayDisconnect {
  @WebSocketServer() server: Server;

  // socketId → { roomCode, userId }
  private socketMap = new Map<string, { roomCode: string; userId: string }>();
  // roomCode → question timer
  private questionTimers = new Map<string, NodeJS.Timeout>();

  constructor(
    private gameService: GameService,
    private roomService: RoomService,
    private usersService: UsersService,
    private questionsService: QuestionsService,
  ) {}

  @SubscribeMessage('create_room')
  async handleCreateRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() { userId, topic }: { userId: string; topic: string },
  ) {
    const room = await this.roomService.createRoom(userId, topic);
    client.join(room.roomCode);
    this.socketMap.set(client.id, { roomCode: room.roomCode, userId });
    client.emit('room_created', { roomCode: room.roomCode });
  }

  @SubscribeMessage('join_room')
  async handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() { userId, roomCode }: { userId: string; roomCode: string },
  ) {
    try {
      const room = await this.roomService.joinRoom(roomCode, userId);
      client.join(roomCode);
      this.socketMap.set(client.id, { roomCode, userId });

      // Fetch both player profiles
      const [p1, p2] = await Promise.all([
        this.usersService.findById(room.player1Id),
        this.usersService.findById(userId),
      ]);

      this.server.to(roomCode).emit('opponent_joined', {
        player1: { id: p1._id, name: p1.name, xp: p1.xp, level: p1.level },
        player2: { id: p2._id, name: p2.name, xp: p2.xp, level: p2.level },
      });

      // 3 second countdown then first question
      setTimeout(() => this.startQuestion(roomCode, 0), 3000);
    } catch (e) {
      client.emit('error', { message: e.message });
    }
  }

  @SubscribeMessage('submit_answer')
  async handleAnswer(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    { roomCode, answerIndex }: { roomCode: string; answerIndex: number },
  ) {
    const info = this.socketMap.get(client.id);
    if (!info) return;

    const result = await this.gameService.recordAnswer(
      roomCode,
      info.userId,
      answerIndex,
      Date.now(), // server timestamp only
    );

    // Tell opponent "they answered" — don't reveal which option
    this.server
      .to(roomCode)
      .emit('opponent_answered', { playerId: info.userId });

    if (result.bothAnswered) {
      this.clearTimer(roomCode);
      await this.revealQuestion(roomCode, result.correctIndex);
    }
  }

  // ── INTERNAL ──

  private async startQuestion(roomCode: string, index: number) {
    const room = await this.roomService.updateRoom(roomCode, {
      currentQuestionIndex: index,
      questionStartedAt: new Date(),
    });

    const questionId = room.questionIds[index];
    const question = this.questionsService.getById(questionId);

    // Send question WITHOUT correctIndex
    this.server.to(roomCode).emit('question_start', {
      index,
      total: room.questionIds.length,
      question: {
        id: question.id,
        text: question.text,
        options: question.options,
        // correctIndex is NOT sent to client
      },
      scores: {
        player1: { score: room.player1Score, hp: room.player1Hp },
        player2: { score: room.player2Score, hp: room.player2Hp },
      },
    });

    // Auto-timeout after 15s
    const timer = setTimeout(async () => {
      await this.gameService.handleTimeout(roomCode);
      await this.revealQuestion(roomCode, question.correctIndex);
    }, 15000);

    this.questionTimers.set(roomCode, timer);
  }

  private async revealQuestion(roomCode: string, correctIndex: number) {
    const room = await this.roomService.getRoom(roomCode);

    this.server.to(roomCode).emit('question_reveal', {
      correctIndex,
      scores: {
        player1: { score: room.player1Score, hp: room.player1Hp },
        player2: { score: room.player2Score, hp: room.player2Hp },
      },
    });

    const isLastQuestion =
      room.currentQuestionIndex >= room.questionIds.length - 1;
    const knockout = room.player1Hp <= 0 || room.player2Hp <= 0;

    if (isLastQuestion || knockout) {
      setTimeout(() => this.finishBattle(roomCode), 2500);
    } else {
      setTimeout(
        () => this.startQuestion(roomCode, room.currentQuestionIndex + 1),
        3000,
      );
    }
  }

  private async finishBattle(roomCode: string) {
    const room = await this.roomService.getRoom(roomCode);
    let winnerId: string | null = null;
    if (room.player1Score > room.player2Score) winnerId = room.player1Id;
    else if (room.player2Score > room.player1Score) winnerId = room.player2Id;

    await this.roomService.updateRoom(roomCode, {
      status: 'finished',
      winnerId,
      finishedAt: new Date(),
    });

    const loserId =
      winnerId === room.player1Id ? room.player2Id : room.player1Id;

    // Award XP
    let winnerXP = 15,
      loserXP = 15;
    if (winnerId) {
      const winner = await this.usersService.findById(winnerId);
      const loser = await this.usersService.findById(loserId);
      winnerXP = this.gameService.computeXP(
        true,
        winner.winStreak + 1,
        loser.level > winner.level,
      );
      await this.usersService.addXP(winnerId, winnerXP, true);
      await this.usersService.addXP(loserId, loserXP, false);
    } else {
      // Draw
      winnerXP = loserXP = 25;
      await this.usersService.addXP(room.player1Id, 25, false);
      await this.usersService.addXP(room.player2Id, 25, false);
    }

    this.server.to(roomCode).emit('battle_result', {
      winnerId,
      scores: { player1: room.player1Score, player2: room.player2Score },
      xpEarned: {
        [room.player1Id]: winnerId === room.player1Id ? winnerXP : loserXP,
        [room.player2Id]: winnerId === room.player2Id ? winnerXP : loserXP,
      },
    });
  }

  async handleDisconnect(client: Socket) {
    const info = this.socketMap.get(client.id);
    if (info) {
      this.server.to(info.roomCode).emit('opponent_disconnected');
      this.socketMap.delete(client.id);
    }
  }

  private clearTimer(roomCode: string) {
    const t = this.questionTimers.get(roomCode);
    if (t) {
      clearTimeout(t);
      this.questionTimers.delete(roomCode);
    }
  }
}
