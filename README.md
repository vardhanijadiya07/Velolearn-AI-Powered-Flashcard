# VeloLearn - AI-Powered Flashcard Learning Platform

A modern spaced repetition flashcard application with AI-powered content generation, built with React, TypeScript, and Express.

## Features

- 🧠 Intelligent Leitner Box spaced repetition system
- 🤖 AI-powered flashcard and quiz generation using Gemini AI
- 📊 Comprehensive learning analytics and progress tracking
- 👥 Multi-role support (Student, Teacher, Admin)
- 📚 Category-based deck organization
- 🎯 Active recall study sessions

## Run Locally

**Prerequisites:**  Node.js (v18 or higher)

### Setup Instructions

1. **Clone the repository and install dependencies:**
   ```bash
   npm install
   ```

2. **Configure the Gemini API Key:**
   - Get your API key from [https://aistudio.google.com/apikey](https://aistudio.google.com/apikey)
   - Create a `.env.local` file in the root directory (or use the existing one)
   - Set your API key:
     ```
     GEMINI_API_KEY="your_actual_api_key_here"
     ```
   - **Note:** The app will work without an API key, but AI-powered flashcard generation and quiz features will use fallback content

3. **Run the development server:**
   ```bash
   npm run dev
   ```

4. **Access the application:**
   - Open your browser to [http://localhost:3000](http://localhost:3000)

### Default Accounts

The application comes with three pre-configured accounts for testing:

- **Admin:** username: `admin`, password: `admin123`
- **Teacher:** username: `teacher`, password: `teacher123`
- **Student:** username: `student`, password: `student123`

## Build for Production

```bash
npm run build
npm start
```

## Technologies Used

- **Frontend:** React 19, TypeScript, Tailwind CSS, Motion (Framer Motion)
- **Backend:** Express.js, Node.js
- **Database:** SQLite3
- **AI:** Google Gemini AI (@google/genai)
- **Build Tools:** Vite, ESBuild

## Project Structure

```
velolearn/
├── src/              # React frontend components
├── server/           # Express backend logic
│   ├── database.ts   # SQLite schema and initialization
│   └── gemini.ts     # AI integration for content generation
├── server.ts         # Main Express server
└── vite.config.ts    # Vite configuration
```

## License

MIT
