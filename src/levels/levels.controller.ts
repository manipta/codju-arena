import { Controller, Get } from '@nestjs/common';

@Controller('levels')
export class LevelsController {
  @Get('config')
  getLevelConfig() {
    return {
      levels: [
        {
          id: 1,
          name: 'Foundation',
          minXP: 0,
          maxXP: 699,
          color: '#8A8FA8',
          description: 'Starting your learning journey',
          benefits: ['Access to basic questions', 'Foundation knowledge'],
          icon: '🌱',
        },
        {
          id: 2,
          name: 'Elementary',
          minXP: 700,
          maxXP: 1499,
          color: '#5DCAA5',
          description: 'Building fundamental skills',
          benefits: ['Unlock science topics', 'Daily challenges'],
          icon: '📚',
        },
        {
          id: 3,
          name: 'Intermediate',
          minXP: 1500,
          maxXP: 1999,
          color: '#378ADD',
          description: 'Expanding knowledge base',
          benefits: ['Advanced topics', 'Multiplayer battles'],
          icon: '🎯',
        },
        {
          id: 4,
          name: 'Advanced',
          minXP: 2000,
          maxXP: 4999,
          color: '#EF9F27',
          description: 'Mastering complex concepts',
          benefits: ['Expert questions', 'Leaderboard access'],
          icon: '🏆',
        },
        {
          id: 5,
          name: 'Expert',
          minXP: 5000,
          maxXP: 9999,
          color: '#D85A30',
          description: 'Specialized expertise',
          benefits: ['Create custom challenges', 'Mentor others'],
          icon: '⭐',
        },
        {
          id: 6,
          name: 'Master',
          minXP: 10000,
          maxXP: null,
          color: '#8B5CF6',
          description: 'Peak performance achieved',
          benefits: ['All features unlocked', 'Master badge'],
          icon: '👑',
        },
      ],
    };
  }
}
