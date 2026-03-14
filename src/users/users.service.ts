import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import * as bcrypt from 'bcryptjs';

const LEVEL_THRESHOLDS = [0, 200, 700, 2000, 5000];

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private userModel: Model<UserDocument>,
  ) {}

  async create(name: string, email: string, password: string) {
    const passwordHash = await bcrypt.hash(password, 10);
    return new this.userModel({ name, email, passwordHash }).save();
  }

  async findByEmail(email: string) {
    return this.userModel.findOne({ email });
  }

  async findById(id: string) {
    return this.userModel.findById(id);
  }

  async addXP(userId: string, xpAmount: number, won: boolean) {
    const user = await this.userModel.findById(userId);
    user.xp += xpAmount;

    // Recalculate level
    for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
      if (user.xp >= LEVEL_THRESHOLDS[i]) {
        user.level = i + 1;
        break;
      }
    }

    // Win streak
    if (won) {
      user.battleWins += 1;
      user.winStreak += 1;
    } else {
      user.battleLosses += 1;
      user.winStreak = 0;
    }

    // Daily streak
    const today = new Date().toDateString();
    const lastActive = user.lastActiveDate?.toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();

    if (lastActive === yesterday) user.streakCount += 1;
    else if (lastActive !== today) user.streakCount = 1;

    user.lastActiveDate = new Date();
    return user.save();
  }

  async getLeaderboard(
    period: 'weekly' | 'monthly' | 'allTime' = 'weekly',
    limit: number = 50,
    userId?: string,
  ) {
    let matchQuery: any = {};
    let sortQuery: any = {};

    // Calculate date filters for weekly/monthly
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Exclude inactive users for weekly/monthly
    if (period !== 'allTime') {
      matchQuery.lastActiveDate = { $gte: thirtyDaysAgo };
    }

    // Set sorting based on period
    switch (period) {
      case 'weekly':
        // For weekly, we'll sort by total XP but could be enhanced to track weekly XP
        sortQuery = { xp: -1, battleWins: -1, winStreak: -1 };
        break;
      case 'monthly':
        // For monthly, we'll sort by total XP but could be enhanced to track monthly XP
        sortQuery = { xp: -1, battleWins: -1, winStreak: -1 };
        break;
      case 'allTime':
      default:
        sortQuery = { xp: -1, battleWins: -1, winStreak: -1 };
        break;
    }

    // Get leaderboard users
    const leaderboard = await this.userModel
      .find(matchQuery, {
        name: 1,
        xp: 1,
        level: 1,
        streakCount: 1,
        battleWins: 1,
        battleLosses: 1,
        winStreak: 1,
        lastActiveDate: 1,
      })
      .sort(sortQuery)
      .limit(limit)
      .lean();

    // Get total users count
    const totalUsers = await this.userModel.countDocuments(matchQuery);

    // Calculate user's rank if userId provided
    let myRank = 0;
    if (userId) {
      const userRankResult = await this.userModel.aggregate([
        { $match: matchQuery },
        { $sort: sortQuery },
        {
          $group: {
            _id: null,
            users: { $push: { _id: '$_id', xp: '$xp' } },
          },
        },
        { $unwind: { path: '$users', includeArrayIndex: 'rank' } },
        {
          $match: {
            'users._id': new this.userModel.base.Types.ObjectId(userId),
          },
        },
        { $project: { rank: { $add: ['$rank', 1] } } },
      ]);

      if (userRankResult.length > 0) {
        myRank = userRankResult[0].rank;
      }
    }

    // Format response
    return {
      leaderboard: leaderboard.map((user) => ({
        id: user._id.toString(),
        name: user.name,
        xp: user.xp,
        level: user.level,
        streakCount: user.streakCount,
        battleWins: user.battleWins,
        battleLosses: user.battleLosses,
        winStreak: user.winStreak,
        lastActiveDate: user.lastActiveDate?.toISOString(),
      })),
      myRank,
      totalUsers,
    };
  }

  async getUserStats(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Generate daily activity for last 7 days
    const dailyActivity = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      // Mock data - in real app, you'd query battle/practice records
      dailyActivity.push({
        date: dateStr,
        battlesPlayed: Math.floor(Math.random() * 5),
        xpEarned: Math.floor(Math.random() * 200),
        completed: Math.random() > 0.3,
      });
    }

    // Calculate weekly stats
    const weeklyStats = {
      battlesPlayed: user.battleWins + user.battleLosses,
      battlesWon: user.battleWins,
      xpEarned: Math.floor(user.xp * 0.1), // Mock weekly XP
      averageScore: 75 + Math.random() * 20, // Mock average score
    };

    // Mock achievements
    const achievements = [
      {
        id: 'first_win',
        name: 'First Victory',
        description: 'Win your first battle',
        unlockedAt: new Date(Date.now() - 86400000 * 5).toISOString(),
        isNew: false,
      },
      {
        id: 'streak_master',
        name: 'Streak Master',
        description: 'Maintain a 7-day streak',
        unlockedAt: user.streakCount >= 7 ? new Date().toISOString() : null,
        isNew: user.streakCount === 7,
      },
    ].filter((achievement) => achievement.unlockedAt);

    return {
      dailyActivity,
      weeklyStats,
      achievements,
    };
  }

  async updateStreak(userId: string, activityType: string) {
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const today = new Date().toDateString();
    const lastActive = user.lastActiveDate?.toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();

    let streakUpdated = false;
    let xpBonus = 0;
    let message = '';

    if (lastActive === today) {
      message = 'Already completed today! 🎯';
    } else if (lastActive === yesterday) {
      user.streakCount += 1;
      streakUpdated = true;
      xpBonus = Math.min(user.streakCount * 2, 20); // Max 20 XP bonus
      user.xp += xpBonus;
      message = `Streak maintained! 🔥 Day ${user.streakCount}`;
    } else {
      user.streakCount = 1;
      streakUpdated = true;
      xpBonus = 5;
      user.xp += xpBonus;
      message = 'New streak started! 🌟';
    }

    user.lastActiveDate = new Date();
    await user.save();

    return {
      streakCount: user.streakCount,
      streakUpdated,
      xpBonus,
      message,
    };
  }
}
