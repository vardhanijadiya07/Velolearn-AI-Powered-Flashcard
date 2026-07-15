# VeloLearn Project Documentation

## Project Overview

VeloLearn is an AI-enhanced spaced repetition flashcard learning platform designed to help users study efficiently through active recall, Leitner-style review scheduling, and generative learning content. The application combines a React frontend with a Node/Express backend, uses SQLite for persistent storage, and integrates Google Gemini AI for intelligent flashcard and quiz generation.

## Core Purpose

The platform is built to support interactive studying with:  
- personalized study decks and flashcards  
- AI-assisted flashcard creation  
- AI-generated quizzes  
- teacher/admin management capabilities  
- spaced repetition review workflows

## Technologies Used

### Frontend
- React 19
- TypeScript
- Tailwind CSS
- Vite
- motion/react for animation
- recharts for analytics visualization
- lucide-react for icons

### Backend
- Node.js
- Express.js
- SQLite3
- `@google/genai` for Gemini AI integration
- dotenv for environment variables
- tsx for local TypeScript execution
- esbuild for bundling backend server code

### Database
- SQLite database file: `velolearn.db`
- Tables for users, decks, flashcards, Leitner states, and study logs

## Project Structure

```
velolearn/
├── assets/
├── server.ts
├── vite.config.ts
├── tsconfig.json
├── package.json
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── index.css
│   ├── types.ts
│   └── components/
│       ├── Auth.tsx
│       ├── Dashboard.tsx
│       ├── DeckManager.tsx
│       ├── AIFlashcardGenerator.tsx
│       ├── AIQuizView.tsx
│       ├── AdminPanel.tsx
│       └── StudySession.tsx
└── server/
    ├── database.ts
    └── gemini.ts
```

## Main Functionalities

### User Authentication
- User registration and login via `/api/auth/register` and `/api/auth/login`
- Role-based accounts: `student`, `teacher`, and `admin`
- Session persistence in browser `localStorage`
- Demo accounts seeded for immediate use:
  - `admin` / `admin123`
  - `teacher` / `teacher123`
  - `student` / `student123`

### Role-Based Interfaces
- Students: access dashboards, browse decks, start study sessions, generate AI flashcards, and take AI quizzes
- Teachers: manage decks and view activity analytics on decks they created
- Admins: access the full admin panel to review, suspend, and update user roles

### Deck and Flashcard Management
- Create, read, update, and delete decks
- Add, edit, and remove flashcards from decks
- Deck filtering by category and search by title or description
- Public decks and private decks support
- Card metadata includes hints, explanations, and tags

### Study Sessions and Leitner System
- Study session page uses spaced repetition via `/api/decks/:deckId/study`
- New flashcards enter Box 1 by default and are due immediately
- Practice modes:
  - `Due` mode (spaced repetition only)
  - `All` mode (cram all cards)
- Learner ratings recorded as `again`, `hard`, `good`, or `easy`
- Study results logged to `study_logs`
- Leitner card state persists in `leitner_states`
- Session completion summary includes studied card count and accuracy

### Analytics Dashboard
- Dashboard charts show:
  - current streak days
  - total decks studied
  - total cards reviewed
  - retention/accuracy rate
  - box distribution across Leitner boxes
  - recent daily review history
- Dashboard adapts between student view and teacher view

### AI-Powered Content Generation
- AI flashcard generation via `/api/ai/generate`
- AI quiz creation via `/api/ai/quiz`
- Gemini integration with fallback logic when API key is unavailable
- AI card generation returns:
  - front prompt
  - back answer
  - hint
  - explanation
  - tags
- AI quizzes generate multiple-choice questions with explanations

### Admin Management
- Admin user list and search interface
- Toggle user status: `active` or `suspended`
- Change user roles between `student`, `teacher`, and `admin`
- Prevents administrators from suspending themselves

## Backend & API Summary

### Authentication
- `POST /api/auth/register`
- `POST /api/auth/login`

### Decks
- `GET /api/decks?userId=...`
- `POST /api/decks`
- `PUT /api/decks/:id`
- `DELETE /api/decks/:id`

### Flashcards
- `GET /api/decks/:deckId/cards`
- `POST /api/decks/:deckId/cards`
- `PUT /api/cards/:id`
- `DELETE /api/cards/:id`

### Study and Leitner Workflow
- `GET /api/decks/:deckId/study?userId=...`
- `POST /api/cards/:cardId/study`

### Analytics
- `GET /api/dashboard-stats?userId=...`

### AI Generators
- `POST /api/ai/generate`
- `POST /api/ai/quiz`

### Admin Controls
- `GET /api/admin/users`
- `PUT /api/admin/users/:userId/status`
- `PUT /api/admin/users/:userId/role`

## Database Design

### `users`
- `id`, `username`, `email`, `password`, `role`, `status`, `created_at`

### `decks`
- `id`, `title`, `description`, `category`, `is_public`, `created_by`, `created_at`

### `flashcards`
- `id`, `deck_id`, `front`, `back`, `hint`, `explanation`, `tags`

### `leitner_states`
- `id`, `user_id`, `card_id`, `box`, `interval_days`, `next_review_at`, `last_studied_at`

### `study_logs`
- `id`, `user_id`, `deck_id`, `card_id`, `rating`, `studied_at`

## Notable Features and UX Details

- Smooth dark/light-friendly UI with modern Tailwind styling
- Animated tab transitions and page states through `motion/react`
- Search and filter capabilities in deck manager
- Card author and creator attributions visible in deck listings
- Intelligent import workflow for AI-generated flashcards into new or existing decks
- Streak and retention indicators to encourage daily learning habits
- Graceful fallback behavior for AI features when Gemini credentials are missing

## Running the Project Locally

### Install dependencies
```bash
npm install
```

### Environment setup
Create `.env.local` in the project root and add:
```env
GEMINI_API_KEY="your_api_key_here"
```

If no API key is available, the AI features fall back to locally generated content.

### Start the development server
```bash
npm run dev
```

### Build and run production bundle
```bash
npm run build
npm start
```

## Developer Notes

- Frontend entrypoint: `src/App.tsx`
- Backend entrypoint: `server.ts`
- Database initialization and seeded data are handled in `server/database.ts`
- Gemini AI integration logic is located in `server/gemini.ts`

## Use Cases

- Student learners practicing recall and tracking progress
- Teachers creating and sharing study decks with students
- Administrators managing user access and roles
- Rapid topic-to-flashcard conversion for exam preparation
- Intelligent quiz review to validate concept mastery

## Summary

VeloLearn is a full-stack learning platform that combines spaced repetition, AI-generated study material, and analytics in a single experience. It is designed to support both learners and instructors with robust deck management, adaptive practice, and intelligent content generation.
