import { Injectable, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

export interface Question {
  id: string;
  topic: string;
  text: string;
  options: string[];
  correctIndex: number;
  difficulty: string;
}

@Injectable()
export class QuestionsService implements OnModuleInit {
  private questions: Question[] = [];

  onModuleInit() {
    // Load JSON file once when server starts — stays in memory
    const filePath = path.join(__dirname, '..', 'data', 'questions.json');
    const raw = fs.readFileSync(filePath, 'utf-8');
    this.questions = JSON.parse(raw);
    console.log(`Loaded ${this.questions.length} questions from JSON`);
  }

  // Get N random questions filtered by topic
  getRandom(topic: string, count: number): Question[] {
    const pool =
      topic === 'general' || topic === 'all'
        ? this.questions
        : this.questions.filter((q) => q.topic === topic);

    // Shuffle and take first N
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.min(count, shuffled.length));
  }

  // Get a question by ID
  getById(id: string): Question | undefined {
    return this.questions.find((q) => q.id === id);
  }

  // Get all topics available
  getTopics(): string[] {
    return [...new Set(this.questions.map((q) => q.topic))];
  }

  // Add more questions at runtime (optional — just appends to in-memory array)
  // To persist, write back to JSON file
  reload() {
    const filePath = path.join(__dirname, '..', 'data', 'questions.json');
    const raw = fs.readFileSync(filePath, 'utf-8');
    this.questions = JSON.parse(raw);
  }

  getTopicsWithStats() {
    const topicStats = new Map();

    // Count questions by topic
    this.questions.forEach((question) => {
      if (!topicStats.has(question.topic)) {
        topicStats.set(question.topic, {
          count: 0,
          difficulties: new Set(),
        });
      }
      const stats = topicStats.get(question.topic);
      stats.count++;
      stats.difficulties.add(question.difficulty);
    });

    // Topic metadata
    const topicMeta = {
      general: {
        name: 'General Knowledge',
        icon: '🌍',
        description: 'Test your general knowledge',
      },
      science: {
        name: 'Science',
        icon: '🔬',
        description: 'Physics, Chemistry, Biology',
      },
      math: {
        name: 'Mathematics',
        icon: '🔢',
        description: 'Numbers, equations, and logic',
      },
      history: {
        name: 'History',
        icon: '📚',
        description: 'World history and events',
      },
      tech: {
        name: 'Technology',
        icon: '💻',
        description: 'Programming and tech concepts',
      },
    };

    const topics = Array.from(topicStats.entries()).map(([key, stats]) => {
      const meta = topicMeta[key] || {
        name: key.charAt(0).toUpperCase() + key.slice(1),
        icon: '❓',
        description: `${key} questions`,
      };

      return {
        key,
        name: meta.name,
        icon: meta.icon,
        totalQuestions: stats.count,
        difficulty:
          stats.difficulties.size > 1
            ? 'mixed'
            : Array.from(stats.difficulties)[0],
        description: meta.description,
      };
    });

    return { topics };
  }
}
