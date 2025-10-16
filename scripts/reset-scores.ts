import { db } from '../src/lib/db.js';

// Script om alle scores te resetten naar nul
async function resetScores() {
  console.log('🔄 Start met resetten van alle scores...');

  try {
    // Begin een transactie voor atomiciteit
    const transaction = db.transaction(() => {
      // 1. Verwijder alle scores uit de Scores tabel
      const deleteResult = db.prepare('DELETE FROM Scores').run();
      console.log(`✓ ${deleteResult.changes} scores verwijderd uit Scores tabel`);

      // 2. Reset alle total_scores naar 0 in de Teams tabel
      const resetResult = db.prepare('UPDATE Teams SET total_score = 0').run();
      console.log(`✓ ${resetResult.changes} teams gereset naar total_score = 0`);

      // 3. Laat de teams en rounds intact (zoals gevraagd)
      const teamsCount = db.prepare('SELECT COUNT(*) as count FROM Teams').get() as { count: number };
      const roundsCount = db.prepare('SELECT COUNT(*) as count FROM Rounds').get() as { count: number };

      console.log(`✓ ${teamsCount.count} teams blijven behouden`);
      console.log(`✓ ${roundsCount.count} rounds blijven behouden`);
    });

    // Voer de transactie uit
    transaction();

    console.log('\n✅ Alle scores zijn succesvol gereset!');
    console.log('📊 Iedereen begint nu weer op nul punten.');

  } catch (error) {
    console.error('❌ Fout bij het resetten van scores:', error);
    process.exit(1);
  }
}

// Controleer of dit script direct wordt uitgevoerd
if (import.meta.url === `file://${process.argv[1]}`) {
  resetScores();
}

export { resetScores };
