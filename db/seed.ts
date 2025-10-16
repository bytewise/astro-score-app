import { db, Teams, Rounds, Scores } from 'astro:db';

// Seed file for local development
export default async function seed() {
  // Optional: insert sample data for development
  // Example:
  // await db.insert(Teams).values([
  //   { id: 1, name: 'Team Alpha', total_score: 0 },
  //   { id: 2, name: 'Team Beta', total_score: 0 },
  // ]);
  
  // await db.insert(Rounds).values([
  //   { id: 1, round_number: 1, name: 'Ronde 1' },
  //   { id: 2, round_number: 2, name: 'Ronde 2' },
  // ]);

  console.log('Seed complete (local Astro DB)');
}
