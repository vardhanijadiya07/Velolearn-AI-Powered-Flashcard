import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import path from 'path';

let db: Database<sqlite3.Database, sqlite3.Statement> | null = null;

export async function getDb() {
  if (!db) {
    const dbPath = path.resolve(process.cwd(), 'velolearn.db');
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database
    });
    await initSchema(db);
  }
  return db;
}

async function initSchema(database: Database<sqlite3.Database, sqlite3.Statement>) {
  // Enable foreign keys
  await database.exec('PRAGMA foreign_keys = ON;');

  // Users table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('student', 'teacher', 'admin')),
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Decks table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS decks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT NOT NULL DEFAULT 'General',
      is_public INTEGER DEFAULT 1, -- 1=true, 0=false
      created_by TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(created_by) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Flashcards table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS flashcards (
      id TEXT PRIMARY KEY,
      deck_id TEXT NOT NULL,
      front TEXT NOT NULL,
      back TEXT NOT NULL,
      hint TEXT,
      explanation TEXT,
      tags TEXT,
      FOREIGN KEY(deck_id) REFERENCES decks(id) ON DELETE CASCADE
    );
  `);

  // Leitner state tracker
  await database.exec(`
    CREATE TABLE IF NOT EXISTS leitner_states (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      card_id TEXT NOT NULL,
      box INTEGER NOT NULL DEFAULT 1 CHECK (box BETWEEN 1 AND 5),
      interval_days INTEGER NOT NULL DEFAULT 1,
      next_review_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      last_studied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(card_id) REFERENCES flashcards(id) ON DELETE CASCADE,
      UNIQUE(user_id, card_id)
    );
  `);

  // Study logs table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS study_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      deck_id TEXT NOT NULL,
      card_id TEXT NOT NULL,
      rating TEXT NOT NULL CHECK (rating IN ('again', 'hard', 'good', 'easy')),
      studied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(deck_id) REFERENCES decks(id) ON DELETE CASCADE,
      FOREIGN KEY(card_id) REFERENCES flashcards(id) ON DELETE CASCADE
    );
  `);

  // Indexing for faster retrieval of study states and logs
  await database.exec('CREATE INDEX IF NOT EXISTS idx_leitner_user ON leitner_states(user_id);');
  await database.exec('CREATE INDEX IF NOT EXISTS idx_logs_user ON study_logs(user_id);');

  // Seed default users if empty
  const userCount = await database.get<{ count: number }>('SELECT count(*) as count FROM users');
  if (userCount && userCount.count === 0) {
    // We insert 3 standard accounts for demo convenience:
    // admin / admin123
    // teacher / teacher123
    // student / student123
    await database.run(
      'INSERT INTO users (id, username, email, password, role, status) VALUES (?, ?, ?, ?, ?, ?)',
      ['user-admin-id', 'admin', 'admin@velolearn.edu', 'admin123', 'admin', 'active']
    );
    await database.run(
      'INSERT INTO users (id, username, email, password, role, status) VALUES (?, ?, ?, ?, ?, ?)',
      ['user-teacher-id', 'teacher', 'teacher@velolearn.edu', 'teacher123', 'teacher', 'active']
    );
    await database.run(
      'INSERT INTO users (id, username, email, password, role, status) VALUES (?, ?, ?, ?, ?, ?)',
      ['user-student-id', 'student', 'student@velolearn.edu', 'student123', 'student', 'active']
    );

    // Seed visual templates of flashcard decks for immediate play & demo representation
    const sampleDecks = [
      {
        id: 'deck-cs-id',
        title: 'Full-Stack Node.js & TypeScript',
        description: 'Master core backend concepts, REST APIs, TypeScript interfaces, and Express routing.',
        category: 'Computer Science',
        is_public: 1,
        created_by: 'user-teacher-id'
      },
      {
        id: 'deck-langs-id',
        title: 'Essential Spanish Phrases',
        description: 'Interactive high-frequency phrases for real-world travel and conversations.',
        category: 'Languages',
        is_public: 1,
        created_by: 'user-teacher-id'
      },
      {
        id: 'deck-medi-id',
        title: 'Medical Terminology 101',
        description: 'Anatomical root words, prefixes, and suffixes for anatomy, physiology, and pathology.',
        category: 'Medicine',
        is_public: 1,
        created_by: 'user-admin-id'
      }
    ];

    for (const d of sampleDecks) {
      await database.run(
        'INSERT INTO decks (id, title, description, category, is_public, created_by) VALUES (?, ?, ?, ?, ?, ?)',
        [d.id, d.title, d.description, d.category, d.is_public, d.created_by]
      );
    }

    // Seed Flashcards for Node.js & TypeScript
    const csCards = [
      {
        id: 'card-cs-1',
        front: 'What is the highest priority directive when coding with user requirements?',
        back: 'Strictly respecting USER INTENT, building exactly what is described (no unsolicited over-engineering).',
        hint: 'Ceiling of scope',
        explanation: 'True craftsmanship means executing the requested scope with supreme quality, rather than expanding features blindly.',
        tags: 'best-practices,philosophy'
      },
      {
        id: 'card-cs-2',
        front: 'How is port binding configured for custom Express backends in this runtime?',
        back: 'The server MUST bind exclusively to port 3000 and host 0.0.0.0 due to proxy routing configuration.',
        hint: 'Port value',
        explanation: 'Port 3000 is the only externally reachable ingress port mapped by the reverse proxy backend in sandboxed containers.',
        tags: 'networking,config'
      },
      {
        id: 'card-cs-3',
        front: 'Why must code logic not be piled entirely in a single file like App.tsx?',
        back: 'Splitting into modular components prevents prompt cutoff, maximizes token capability, and improves maintainability.',
        hint: 'Token efficiency',
        explanation: 'Modular design makes edits surgical and affordable, avoiding fully rebuilding massive blocks.',
        tags: 'best-practices'
      },
      {
        id: 'card-cs-4',
        front: 'What is the purpose of tsx in package.json dev servers?',
        back: 'Running TypeScript files directly (e.g., tsx server.ts) without a slow manual tsc pre-compilation step.',
        hint: 'Direct execution',
        explanation: 'tsx strips types at runtime acting as an incredibly fast Node execution engine optimized for Vite workflows.',
        tags: 'tooling,typescript'
      },
      {
        id: 'card-cs-5',
        front: 'What does the ESM type in Node require for file paths compared to CJS?',
        back: 'Relative imports must include filename extensions (like .js), whereas CommonJS or Node custom bundlers solve it implicitly.',
        hint: 'Extension rule',
        explanation: 'VeloLearn bundles its backend server to avoiding this strict check in runtime Node environment.',
        tags: 'modules,nodejs'
      }
    ];

    // Seed Spanish Cards
    const langCards = [
      {
        id: 'card-es-1',
        front: '¿Cómo estás?',
        back: 'How are you?',
        hint: 'Standard greeting',
        explanation: 'A common standard phrase used friendly in Spain and Latin America.',
        tags: 'greeting,basics'
      },
      {
        id: 'card-es-2',
        front: '¿Dónde está la biblioteca?',
        back: 'Where is the library?',
        hint: 'Asking directions',
        explanation: 'Useful generic template to ask where something is: ¿Dónde está + noun?',
        tags: 'directions,travel'
      },
      {
        id: 'card-es-3',
        front: 'Mucho gusto / Encantado',
        back: 'Nice to meet you',
        hint: 'Meeting someone',
        explanation: 'Mucho gusto is unisex. Encantado is said by males, Encantada is said by females.',
        tags: 'interaction,basics'
      },
      {
        id: 'card-es-4',
        front: 'La cuenta, por favor',
        back: 'The bill, please',
        hint: 'Dining out',
        explanation: 'Polite way to ask for the bill at coffee shops and restaurants.',
        tags: 'restaurant,dining'
      }
    ];

    // Seed Medical Cards
    const medCards = [
      {
        id: 'card-med-1',
        front: 'What does the suffix "-itis" stand for in medical terminology?',
        back: 'Inflammation (e.g., Appendicitis, Arthritis, Gastritis).',
        hint: 'Type of condition',
        explanation: 'Usually appended to biological root words of organs to indicate an inflammatory immune response.',
        tags: 'suffix,condition'
      },
      {
        id: 'card-med-2',
        front: 'What is the anatomical prefix for bone?',
        back: 'Osteo- (e.g., Osteoporosis, Osteocyte, Osteopathy).',
        hint: 'Root word',
        explanation: 'Derived from ancient Greek "osteon" describing bone tissue structures.',
        tags: 'prefix,anatomy'
      },
      {
        id: 'card-med-3',
        front: 'What does the term "Bradycardia" mean?',
        back: 'An abnormally slow heart rate (under 60 beats per minute at rest).',
        hint: 'Opposite of Tachy-',
        explanation: '"Brady-" means slow, "card-" relates to heart. Tachycardia represents fast heart rate.',
        tags: 'cardiovascular'
      }
    ];

    // Insert seeded cards
    const allSeededCards = [
      ...csCards.map(c => ({ ...c, deck_id: 'deck-cs-id' })),
      ...langCards.map(c => ({ ...c, deck_id: 'deck-langs-id' })),
      ...medCards.map(c => ({ ...c, deck_id: 'deck-medi-id' }))
    ];

    for (const c of allSeededCards) {
      await database.run(
        'INSERT INTO flashcards (id, deck_id, front, back, hint, explanation, tags) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [c.id, c.deck_id, c.front, c.back, c.hint, c.explanation, c.tags]
      );
    }

    // Seed study logs to simulate history
    const sampleLogs = [
      { id: 'log-1', user_id: 'user-student-id', deck_id: 'deck-cs-id', card_id: 'card-cs-1', rating: 'good', date: '2026-05-24 10:00:00' },
      { id: 'log-2', user_id: 'user-student-id', deck_id: 'deck-cs-id', card_id: 'card-cs-2', rating: 'easy', date: '2026-05-25 11:30:00' },
      { id: 'log-3', user_id: 'user-student-id', deck_id: 'deck-cs-id', card_id: 'card-cs-3', rating: 'hard', date: '2026-05-26 14:15:00' },
      { id: 'log-4', user_id: 'user-student-id', deck_id: 'deck-cs-id', card_id: 'card-cs-1', rating: 'easy', date: '2026-05-27 15:45:00' },
      { id: 'log-5', user_id: 'user-student-id', deck_id: 'deck-cs-id', card_id: 'card-cs-4', rating: 'again', date: '2026-05-28 09:10:00' },
      { id: 'log-6', user_id: 'user-student-id', deck_id: 'deck-cs-id', card_id: 'card-cs-4', rating: 'good', date: '2026-05-29 10:20:00' },
      { id: 'log-7', user_id: 'user-student-id', deck_id: 'deck-langs-id', card_id: 'card-es-1', rating: 'easy', date: '2026-05-30 18:00:00' },
      { id: 'log-8', user_id: 'user-student-id', deck_id: 'deck-langs-id', card_id: 'card-es-2', rating: 'good', date: '2026-05-31 09:00:00' }
    ];

    for (const log of sampleLogs) {
      await database.run(
        'INSERT INTO study_logs (id, user_id, deck_id, card_id, rating, studied_at) VALUES (?, ?, ?, ?, ?, ?)',
        [log.id, log.user_id, log.deck_id, log.card_id, log.rating, log.date]
      );

      // Save respective Leitner boxes to match
      const box = log.rating === 'again' ? 1 : log.rating === 'easy' ? 3 : log.rating === 'good' ? 2 : 1;
      const interval_days = box === 3 ? 4 : box === 2 ? 2 : 1;
      
      await database.run(
        `INSERT OR REPLACE INTO leitner_states (id, user_id, card_id, box, interval_days, next_review_at, last_studied_at) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          `box-${log.user_id}-${log.card_id}`,
          log.user_id,
          log.card_id,
          box,
          interval_days,
          log.date, // next review is already due for seeding review
          log.date
        ]
      );
    }
  }
}
