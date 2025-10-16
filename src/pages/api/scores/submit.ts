import type { APIRoute } from 'astro';
import { db } from '../../../lib/db';

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const { round_id, scores } = body;

    if (!round_id || !Array.isArray(scores)) {
      return new Response(JSON.stringify({ error: 'Invalid request body' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Get round max_score for validation
    const round = db.prepare('SELECT max_score FROM Rounds WHERE id = ?').get(round_id) as { max_score: number } | undefined;
    
    if (!round) {
      return new Response(JSON.stringify({ error: 'Round not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Validate scores don't exceed max_score
    for (const entry of scores) {
      if (entry.score_value > round.max_score) {
        return new Response(JSON.stringify({ 
          error: `Score ${entry.score_value} overschrijdt het maximum van ${round.max_score}` 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    // Insert or update scores for this round
    const insertStmt = db.prepare(`
      INSERT INTO Scores (team_id, round_id, score_value) 
      VALUES (?, ?, ?)
      ON CONFLICT(team_id, round_id) DO UPDATE SET score_value = excluded.score_value
    `);

    // Use a transaction for atomicity
    const transaction = db.transaction((scoreEntries: Array<{ team_id: number; score_value: number }>) => {
      for (const entry of scoreEntries) {
        if (entry.score_value !== undefined && entry.score_value !== null && entry.score_value >= 0) {
          insertStmt.run(entry.team_id, round_id, entry.score_value);
        }
      }

      // Recalculate total scores for all teams
      const teams = db.prepare('SELECT id FROM Teams').all() as Array<{ id: number }>;
      const updateStmt = db.prepare('UPDATE Teams SET total_score = ? WHERE id = ?');
      const sumStmt = db.prepare('SELECT COALESCE(SUM(score_value), 0) as total FROM Scores WHERE team_id = ?');

      for (const team of teams) {
        const result = sumStmt.get(team.id) as { total: number };
        updateStmt.run(result.total, team.id);
      }
    });

    transaction(scores);

    // Get updated leaderboard
    const leaderboard = db.prepare('SELECT * FROM Teams ORDER BY total_score DESC').all();

    return new Response(JSON.stringify({ success: true, leaderboard }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Score submission error:', error);
    return new Response(JSON.stringify({ error: 'Failed to submit scores' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
