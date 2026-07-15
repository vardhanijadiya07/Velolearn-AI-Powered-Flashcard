import dotenv from 'dotenv';
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { getDb } from "./server/database.js";
import { generateFlashcards, generateQuiz } from "./server/gemini.js";

// Load environment variables from .env.local
dotenv.config({ path: '.env.local' });

async function startServer() {
  // Initialize the database schema and seeds immediately
  try {
    const databaseReady = await getDb();
    console.log("SQLite database initialized successfully. Path:", databaseReady ? "Connected" : "Failed");
  } catch (error) {
    console.error("Database connection error during start:", error);
  }

  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON requests
  app.use(express.json());

  // Helper function to generate unique IDs
  const genId = () => Math.random().toString(36).substring(2, 15);

  // ==========================================
  // AUTHENTICATION ENDPOINTS
  // ==========================================

  app.post("/api/auth/register", async (req, res) => {
    try {
      const { username, email, password, role } = req.body;
      if (!username || !email || !password) {
        return res.status(400).json({ error: "Missing username, email, or password" });
      }

      const db = await getDb();
      // Check if user exists
      const existing = await db.get("SELECT * FROM users WHERE username = ? OR email = ?", [username, email]);
      if (existing) {
        return res.status(400).json({ error: "Username or email already occupies an account" });
      }

      const id = "user-" + genId();
      const userRole = role === 'admin' || role === 'teacher' ? role : 'student';

      await db.run(
        "INSERT INTO users (id, username, email, password, role, status) VALUES (?, ?, ?, ?, ?, ?)",
        [id, username, email, password, userRole, "active"]
      );

      res.status(201).json({
        id,
        username,
        email,
        role: userRole,
        status: "active"
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to register user" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ error: "Missing fields" });
      }

      const db = await getDb();
      const user = await db.get(
        "SELECT id, username, email, role, status, password FROM users WHERE username = ?",
        [username]
      );

      if (!user || user.password !== password) {
        return res.status(401).json({ error: "Invalid username or password" });
      }

      if (user.status === "suspended") {
        return res.status(403).json({ error: "This student account is suspended. Please contact administrator." });
      }

      res.json({
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        status: user.status
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Server login error" });
    }
  });

  // ==========================================
  // DECKS MANAGEMENT ENDPOINTS
  // ==========================================

  app.get("/api/decks", async (req, res) => {
    try {
      const { userId } = req.query;
      const db = await getDb();
      
      let decks;
      if (userId) {
        // Retrieve public decks OR decks belonging to this user
        decks = await db.all(`
          SELECT d.*, u.username as creator_name,
                 (SELECT COUNT(*) FROM flashcards WHERE deck_id = d.id) as card_count
          FROM decks d
          JOIN users u ON d.created_by = u.id
          WHERE d.is_public = 1 OR d.created_by = ?
          ORDER BY d.created_at DESC
        `, [userId]);
      } else {
        // Return public decks only
        decks = await db.all(`
          SELECT d.*, u.username as creator_name,
                 (SELECT COUNT(*) FROM flashcards WHERE deck_id = d.id) as card_count
          FROM decks d
          JOIN users u ON d.created_by = u.id
          WHERE d.is_public = 1
          ORDER BY d.created_at DESC
        `);
      }
      res.json(decks);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to fetch decks" });
    }
  });

  app.post("/api/decks", async (req, res) => {
    try {
      const { title, description, category, isPublic, createdBy } = req.body;
      if (!title || !createdBy) {
        return res.status(400).json({ error: "Missing deck title or author identity" });
      }

      const db = await getDb();
      const id = "deck-" + genId();
      await db.run(
        "INSERT INTO decks (id, title, description, category, is_public, created_by) VALUES (?, ?, ?, ?, ?, ?)",
        [id, title, description || "", category || "General", isPublic ? 1 : 0, createdBy]
      );

      const newDeck = await db.get("SELECT d.*, u.username as creator_name FROM decks d JOIN users u ON d.created_by = u.id WHERE d.id = ?", [id]);
      res.status(201).json(newDeck);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to create deck" });
    }
  });

  app.put("/api/decks/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { title, description, category, isPublic } = req.body;
      const db = await getDb();
      
      await db.run(
        "UPDATE decks SET title = ?, description = ?, category = ?, is_public = ? WHERE id = ?",
        [title, description, category, isPublic ? 1 : 0, id]
      );

      const updated = await db.get("SELECT * FROM decks WHERE id = ?", [id]);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to update deck" });
    }
  });

  app.delete("/api/decks/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const db = await getDb();
      await db.run("DELETE FROM decks WHERE id = ?", [id]);
      res.json({ success: true, message: "Deck and all cards deleted" });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to delete deck" });
    }
  });

  // ==========================================
  // FLASHCARDS ENDPOINTS
  // ==========================================

  app.get("/api/decks/:deckId/cards", async (req, res) => {
    try {
      const { deckId } = req.params;
      const db = await getDb();
      const cards = await db.all("SELECT * FROM flashcards WHERE deck_id = ? ORDER BY id", [deckId]);
      res.json(cards);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to fetch cards" });
    }
  });

  app.post("/api/decks/:deckId/cards", async (req, res) => {
    try {
      const { deckId } = req.params;
      const { front, back, hint, explanation, tags } = req.body;
      if (!front || !back) {
        return res.status(400).json({ error: "Card front and back content are required" });
      }

      const db = await getDb();
      const id = "card-" + genId();
      await db.run(
        "INSERT INTO flashcards (id, deck_id, front, back, hint, explanation, tags) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [id, deckId, front, back, hint || null, explanation || null, tags || null]
      );

      const newCard = await db.get("SELECT * FROM flashcards WHERE id = ?", [id]);
      res.status(201).json(newCard);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to create card" });
    }
  });

  app.put("/api/cards/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { front, back, hint, explanation, tags } = req.body;
      const db = await getDb();

      await db.run(
        "UPDATE flashcards SET front = ?, back = ?, hint = ?, explanation = ?, tags = ? WHERE id = ?",
        [front, back, hint || null, explanation || null, tags || null, id]
      );

      const updated = await db.get("SELECT * FROM flashcards WHERE id = ?", [id]);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to update card" });
    }
  });

  app.delete("/api/cards/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const db = await getDb();
      await db.run("DELETE FROM flashcards WHERE id = ?", [id]);
      res.json({ success: true, message: "Card deleted" });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to delete card" });
    }
  });

  // ==========================================
  // ACTIVE RECALL / LEITNER SYSTEM ENDPOINTS
  // ==========================================

  app.get("/api/decks/:deckId/study", async (req, res) => {
    try {
      const { deckId } = req.params;
      const { userId } = req.query;

      if (!userId) {
        return res.status(400).json({ error: "userId parameter is required to track spacing" });
      }

      const db = await getDb();
      
      // Select all cards in the deck
      const allCards = await db.all("SELECT * FROM flashcards WHERE deck_id = ?", [deckId]);
      
      // Select existing Leitner states for this user & deck
      const userStates = await db.all(`
        SELECT ls.* 
        FROM leitner_states ls
        JOIN flashcards f ON ls.card_id = f.id
        WHERE ls.user_id = ? AND f.deck_id = ?
      `, [userId, deckId]);

      const statesMap = new Map(userStates.map(s => [s.card_id, s]));

      // Filter and annotate cards with their Leitner state
      const studyQueue = allCards.map(card => {
        const state = statesMap.get(card.id);
        
        // If no state, it's a NEW card (Review immediately, next_review in the past)
        if (!state) {
          return {
            ...card,
            box: 1,
            isNew: true,
            isDue: true,
            next_review_at: new Date(0).toISOString() // Epoch is always due
          };
        }

        const nextReviewDate = new Date(state.next_review_at);
        const isDue = nextReviewDate <= new Date();

        return {
          ...card,
          box: state.box,
          isNew: false,
          isDue,
          next_review_at: state.next_review_at,
          last_studied_at: state.last_studied_at
        };
      });

      res.json(studyQueue);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to compute study group" });
    }
  });

  app.post("/api/cards/:cardId/study", async (req, res) => {
    try {
      const { cardId } = req.params;
      const { userId, deckId, rating } = req.body; // rating is 'again' | 'hard' | 'good' | 'easy'

      if (!userId || !rating || !deckId) {
        return res.status(400).json({ error: "Missing userId, deckId, or rating parameter" });
      }

      const db = await getDb();

      // Get current state
      const state = await db.get("SELECT * FROM leitner_states WHERE user_id = ? AND card_id = ?", [userId, cardId]);

      let currentBox = state ? state.box : 1;
      let newBox = 1;
      let intervalDays = 1;

      if (rating === "again") {
        newBox = 1;
        intervalDays = 1; // repeat tomorrow (or next session)
      } else if (rating === "hard") {
        newBox = Math.max(1, currentBox - 1);
        // Box 1: 1 day, Box 2: 2 days, Box 3: 4 days, Box 4: 7 days, Box 5: 14 days
        intervalDays = newBox === 1 ? 1 : newBox === 2 ? 2 : newBox === 3 ? 4 : newBox === 4 ? 7 : 14;
      } else if (rating === "good") {
        newBox = Math.min(5, currentBox + 1);
        intervalDays = newBox === 1 ? 1 : newBox === 2 ? 2 : newBox === 3 ? 4 : newBox === 4 ? 7 : 14;
      } else if (rating === "easy") {
        newBox = Math.min(5, currentBox + 2);
        intervalDays = newBox === 1 ? 1 : newBox === 2 ? 2 : newBox === 3 ? 4 : newBox === 4 ? 7 : 14;
      }

      const nextReviewDate = new Date();
      nextReviewDate.setDate(nextReviewDate.getDate() + intervalDays);

      const nowStr = new Date().toISOString();
      const nextReviewStr = nextReviewDate.toISOString();

      // Upsert Leitner Box
      await db.run(`
        INSERT INTO leitner_states (id, user_id, card_id, box, interval_days, next_review_at, last_studied_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, card_id) DO UPDATE SET
          box = excluded.box,
          interval_days = excluded.interval_days,
          next_review_at = excluded.next_review_at,
          last_studied_at = excluded.last_studied_at
      `, [`ls-${userId}-${cardId}`, userId, cardId, newBox, intervalDays, nextReviewStr, nowStr]);

      // Write study transaction history log
      await db.run(`
        INSERT INTO study_logs (id, user_id, deck_id, card_id, rating, studied_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `, ["log-" + genId(), userId, deckId, cardId, rating, nowStr]);

      res.json({
        success: true,
        newBox,
        intervalDays,
        nextReview: nextReviewStr
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to log practice response" });
    }
  });

  // ==========================================
  // DASHBOARD & ANALYTICS ENDPOINTS
  // ==========================================

  app.get("/api/dashboard-stats", async (req, res) => {
    try {
      const userId = typeof req.query.userId === 'string' ? req.query.userId : '';
      if (!userId) {
        return res.status(400).json({ error: "userId is required for statistics collation" });
      }

      const db = await getDb();
      const currentUser = await db.get<{ role: string }>(`SELECT role FROM users WHERE id = ?`, [userId]);
      if (!currentUser) {
        return res.status(404).json({ error: "User not found" });
      }

      const isTeacher = currentUser.role === 'teacher';

      // 1. Total decks studied: distinct student work on teacher-owned decks or personal student activity
      const studiedDecksCount = isTeacher
        ? await db.get<{ count: number }>(`
            SELECT COUNT(DISTINCT deck_id) as count
            FROM study_logs
            WHERE deck_id IN (SELECT id FROM decks WHERE created_by = ?) AND user_id != ?
          `, [userId, userId])
        : await db.get<{ count: number }>(`
            SELECT COUNT(DISTINCT deck_id) as count
            FROM study_logs
            WHERE user_id = ?
          `, [userId]);

      // 2. Total cards reviewed
      const cardsReviewedCount = isTeacher
        ? await db.get<{ count: number }>(`
            SELECT COUNT(*) as count
            FROM study_logs
            WHERE deck_id IN (SELECT id FROM decks WHERE created_by = ?) AND user_id != ?
          `, [userId, userId])
        : await db.get<{ count: number }>(`
            SELECT COUNT(*) as count
            FROM study_logs
            WHERE user_id = ?
          `, [userId]);

      // 3. Current active box distribution
      const boxDist = isTeacher
        ? await db.all(`
            SELECT ls.box, COUNT(*) as count
            FROM leitner_states ls
            JOIN flashcards f ON ls.card_id = f.id
            JOIN decks d ON f.deck_id = d.id
            WHERE d.created_by = ? AND ls.user_id != ?
            GROUP BY ls.box
          `, [userId, userId])
        : await db.all(`
            SELECT box, COUNT(*) as count
            FROM leitner_states
            WHERE user_id = ?
            GROUP BY box
          `, [userId]);

      const boxArray = [1, 2, 3, 4, 5].map(b => {
        const found = boxDist.find(dbBox => dbBox.box === b);
        return {
          name: `Box ${b}`,
          value: found ? found.count : 0
        };
      });

      // 4. Accuracy level rate: good + easy vs total
      const correctness = isTeacher
        ? await db.get<{ ok_count: number; total: number }>(`
            SELECT 
              SUM(CASE WHEN rating IN ('good', 'easy') THEN 1 ELSE 0 END) as ok_count,
              COUNT(*) as total
            FROM study_logs
            WHERE deck_id IN (SELECT id FROM decks WHERE created_by = ?) AND user_id != ?
          `, [userId, userId])
        : await db.get<{ ok_count: number; total: number }>(`
            SELECT 
              SUM(CASE WHEN rating IN ('good', 'easy') THEN 1 ELSE 0 END) as ok_count,
              COUNT(*) as total
            FROM study_logs
            WHERE user_id = ?
          `, [userId]);

      const accuracy_rate = correctness && correctness.total > 0
        ? Math.round((correctness.ok_count / correctness.total) * 100)
        : 100;

      // 5. Daily practice line-history for the past week
      const dailyHistory = [];
      const now = new Date();
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const dayString = d.toISOString().split("T")[0]; // YYYY-MM-DD

        const countRow = isTeacher
          ? await db.get<{ count: number }>(`
              SELECT COUNT(*) as count
              FROM study_logs
              WHERE deck_id IN (SELECT id FROM decks WHERE created_by = ?) AND user_id != ?
                AND strftime('%Y-%m-%d', studied_at) = ?
            `, [userId, userId, dayString])
          : await db.get<{ count: number }>(`
              SELECT COUNT(*) as count
              FROM study_logs
              WHERE user_id = ? AND strftime('%Y-%m-%d', studied_at) = ?
            `, [userId, dayString]);

        dailyHistory.push({
          date: d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
          count: countRow ? countRow.count : 0
        });
      }

      // 6. Streak calculation
      const activeStreakRows = isTeacher
        ? await db.all(`
            SELECT DISTINCT strftime('%Y-%m-%d', studied_at) as study_day
            FROM study_logs
            WHERE deck_id IN (SELECT id FROM decks WHERE created_by = ?) AND user_id != ?
            ORDER BY study_day DESC
          `, [userId, userId])
        : await db.all(`
            SELECT DISTINCT strftime('%Y-%m-%d', studied_at) as study_day
            FROM study_logs
            WHERE user_id = ?
            ORDER BY study_day DESC
          `, [userId]);

      let streak = 0;
      if (activeStreakRows && activeStreakRows.length > 0) {
        const studyDays = activeStreakRows.map(r => r.study_day);
        let checkDate = new Date();
        let checkDateStr = checkDate.toISOString().split("T")[0];

        // If studied today
        if (studyDays.includes(checkDateStr)) {
          streak = 1;
          while (true) {
            checkDate.setDate(checkDate.getDate() - 1);
            checkDateStr = checkDate.toISOString().split("T")[0];
            if (studyDays.includes(checkDateStr)) {
              streak++;
            } else {
              break;
            }
          }
        } else {
          // Check if studied yesterday to keep streak active
          checkDate.setDate(checkDate.getDate() - 1);
          checkDateStr = checkDate.toISOString().split("T")[0];
          if (studyDays.includes(checkDateStr)) {
            streak = 1;
            while (true) {
              checkDate.setDate(checkDate.getDate() - 1);
              checkDateStr = checkDate.toISOString().split("T")[0];
              if (studyDays.includes(checkDateStr)) {
                streak++;
              } else {
                break;
              }
            }
          }
        }
      }

      res.json({
        total_decks_studied: studiedDecksCount ? studiedDecksCount.count : 0,
        total_cards_reviewed: cardsReviewedCount ? cardsReviewedCount.count : 0,
        box_distribution: boxArray,
        accuracy_rate,
        daily_history: dailyHistory,
        current_streak: streak
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to generate analytics dashboard overview" });
    }
  });

  // ==========================================
  // AI CONTENT GENERATOR ENDPOINTS (INTELLIGENCE)
  // ==========================================

  app.post("/api/ai/generate", async (req, res) => {
    try {
      const { text, description } = req.body;
      if (!text) {
        return res.status(400).json({ error: "Source topic or content text is required" });
      }

      const cards = await generateFlashcards(text, description);
      res.json({ cards });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Gemini Flashcard Generator failed" });
    }
  });

  app.post("/api/ai/quiz", async (req, res) => {
    try {
      const { deckId } = req.body;
      if (!deckId) {
        return res.status(400).json({ error: "deckId is required to construct contextual flashcard quiz" });
      }

      const db = await getDb();
      const cards = await db.all("SELECT front, back FROM flashcards WHERE deck_id = ? LIMIT 10", [deckId]);
      
      if (cards.length === 0) {
        return res.status(400).json({ error: "This study deck is empty. Add flashcards first." });
      }

      const quizQuestions = await generateQuiz(cards);
      res.json({ quiz: quizQuestions });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Gemini Quiz Generator failed" });
    }
  });

  // ==========================================
  // ADMIN CONTROL MANAGEMENT ENDPOINTS
  // ==========================================

  app.get("/api/admin/users", async (req, res) => {
    try {
      const db = await getDb();
      const users = await db.all(
        "SELECT id, username, email, role, status, created_at FROM users ORDER BY created_at DESC"
      );
      res.json(users);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to fetch student registry" });
    }
  });

  app.put("/api/admin/users/:userId/status", async (req, res) => {
    try {
      const { userId } = req.params;
      const { status } = req.body; // 'active' | 'suspended'

      if (status !== 'active' && status !== 'suspended') {
        return res.status(400).json({ error: "Invalid status value" });
      }

      const db = await getDb();
      await db.run("UPDATE users SET status = ? WHERE id = ?", [status, userId]);
      res.json({ success: true, userId, status });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to update user status" });
    }
  });

  app.put("/api/admin/users/:userId/role", async (req, res) => {
    try {
      const { userId } = req.params;
      const { role } = req.body; // 'student' | 'teacher' | 'admin'

      if (role !== 'student' && role !== 'teacher' && role !== 'admin') {
        return res.status(400).json({ error: "Invalid role value" });
      }

      const db = await getDb();
      await db.run("UPDATE users SET role = ? WHERE id = ?", [role, userId]);
      res.json({ success: true, userId, role });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to update user role" });
    }
  });

  // ==========================================
  // VITE & STATIC FILES INGRESS SETUP
  // ==========================================

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[VeloLearn Server] started. Open in platform browser on port ${PORT}`);
  });
}

startServer();
