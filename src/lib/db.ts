import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = join(__dirname, '../../.data/quiz.db');

export const db = new Database(dbPath);

// Initialize schema
export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS Teams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      total_score INTEGER DEFAULT 0,
      has_paid INTEGER DEFAULT 0,
      display_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS Rounds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      round_number INTEGER NOT NULL,
      name TEXT NOT NULL,
      max_score INTEGER DEFAULT 10
    );

    CREATE TABLE IF NOT EXISTS Scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      team_id INTEGER NOT NULL,
      round_id INTEGER NOT NULL,
      score_value INTEGER NOT NULL,
      FOREIGN KEY (team_id) REFERENCES Teams(id) ON DELETE CASCADE,
      FOREIGN KEY (round_id) REFERENCES Rounds(id) ON DELETE CASCADE,
      UNIQUE(team_id, round_id)
    );

    CREATE INDEX IF NOT EXISTS idx_scores_team ON Scores(team_id);
    CREATE INDEX IF NOT EXISTS idx_scores_round ON Scores(round_id);
  `);
}

// Migrate existing database to add has_paid column
export function migrateDb() {
  try {
    // Check if has_paid column exists
    const tableInfo = db.prepare("PRAGMA table_info(Teams)").all() as Array<{ name: string }>;
    const hasPaidExists = tableInfo.some(col => col.name === 'has_paid');

    if (!hasPaidExists) {
      db.prepare('ALTER TABLE Teams ADD COLUMN has_paid INTEGER DEFAULT 0').run();
      console.log('✓ Added has_paid column to Teams table');
    }

    // Check if display_order column exists
    const displayOrderExists = tableInfo.some(col => col.name === 'display_order');
    if (!displayOrderExists) {
      db.prepare('ALTER TABLE Teams ADD COLUMN display_order INTEGER DEFAULT 0').run();
      console.log('✓ Added display_order column to Teams table');
    }
  } catch (error) {
    console.error('Migration error:', error);
  }
}

// Seed sample data (optional)
export function seedDb() {
  const roundCount = db.prepare('SELECT COUNT(*) as count FROM Rounds').get() as { count: number };
  
  // Only seed rounds, not teams (teams should be added by user)
  if (roundCount.count === 0) {
    db.prepare('INSERT INTO Rounds (round_number, name, max_score) VALUES (?, ?, ?)').run(1, 'Ronde 1', 10);
    db.prepare('INSERT INTO Rounds (round_number, name, max_score) VALUES (?, ?, ?)').run(2, 'Ronde 2', 10);
    db.prepare('INSERT INTO Rounds (round_number, name, max_score) VALUES (?, ?, ?)').run(3, 'Ronde 3', 10);
    
    console.log('✓ Database seeded with default rounds');
  }
}
