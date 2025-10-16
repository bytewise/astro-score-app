import type { APIRoute } from 'astro';
import { db } from '../../../lib/db';

export const GET: APIRoute = async () => {
  try {
    const scores = db.prepare('SELECT * FROM Scores ORDER BY round_id ASC, team_id ASC').all();
    return new Response(JSON.stringify(scores), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch scores' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
