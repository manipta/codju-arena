# Codju Arena API Endpoints

## 🔐 Authentication Endpoints

### POST /auth/register

Register a new user

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

### POST /auth/login

Login user

```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

### GET /auth/profile

Get user profile (requires JWT token)

## 👥 User Endpoints

### GET /users/leaderboard

Get leaderboard with optional filters

- Query params: `period` (weekly|monthly|allTime), `limit` (max 100)
- Requires JWT token

### GET /users/stats

Get detailed user statistics for dashboard

- Requires JWT token

### POST /users/update-streak

Update user's daily streak

```json
{
  "activityType": "battle" | "practice" | "daily_challenge"
}
```

## ❓ Questions Endpoints

### GET /questions/topics

Get available question topics with statistics

- Requires JWT token

## 🎯 Practice Mode Endpoints

### GET /practice/questions

Get practice session questions

- Query params: `topic`, `difficulty` (optional), `count` (max 10)
- Requires JWT token

### POST /practice/submit

Submit practice session results

```json
{
  "sessionId": "string",
  "answers": [
    {
      "questionId": "string",
      "selectedIndex": "number",
      "timeSpent": "number"
    }
  ],
  "totalTime": "number"
}
```

## 🏆 Daily Challenge Endpoints

### GET /daily-challenge/today

Get today's daily challenge

- Requires JWT token

### POST /daily-challenge/submit

Submit daily challenge completion

```json
{
  "challengeId": "string",
  "answers": [
    {
      "questionId": "string",
      "selectedIndex": "number",
      "timeSpent": "number"
    }
  ]
}
```

## 🔔 Notifications Endpoints

### GET /notifications

Get user notifications

- Requires JWT token

### POST /notifications/:id/read

Mark specific notification as read

- Requires JWT token

### POST /notifications/mark-all-read

Mark all notifications as read

- Requires JWT token

## 🎮 Game Endpoints (WebSocket)

### WebSocket Events

- `create_room` - Create a new battle room
- `join_room` - Join existing battle room
- `submit_answer` - Submit answer during battle
- `question_start` - Receive new question
- `question_reveal` - See question results
- `battle_result` - Final battle results
- `opponent_joined` - Opponent joined room
- `opponent_answered` - Opponent submitted answer
- `opponent_disconnected` - Opponent left

## 🔧 Server Configuration

- **Base URL**: `http://localhost:3001`
- **WebSocket URL**: `http://localhost:3001`
- **CORS**: Enabled for `http://localhost:3000`
- **Authentication**: JWT Bearer tokens
- **Database**: MongoDB with Mongoose ODM

## 📊 Response Formats

All endpoints return JSON responses with consistent error handling:

### Success Response

```json
{
  "data": "...",
  "message": "Success"
}
```

### Error Response

```json
{
  "statusCode": 400,
  "message": "Error description",
  "error": "Bad Request"
}
```

## 🚀 Getting Started

1. Install dependencies: `npm install`
2. Set environment variables in `.env`
3. Build project: `npm run build`
4. Start server: `npm start`
5. Development mode: `npm run start:dev`

The API is now fully functional with all endpoints implemented!
