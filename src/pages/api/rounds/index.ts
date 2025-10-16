import type { APIRoute } from 'astro';
import { db } from '../../../lib/db';

export const GET: APIRoute = async () => {
  try {
    const rounds = db.prepare('SELECT * FROM Rounds ORDER BY round_number ASC').all();
    return new Response(JSON.stringify(rounds), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch rounds' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const { name, max_score } = body;
    
    if (!name || typeof name !== 'string' || !name.trim()) {
      return new Response(JSON.stringify({ error: 'Round name is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const maxScoreValue = max_score && Number(max_score) > 0 ? Number(max_score) : 10;

    // Get next round number
    const maxRound = db.prepare('SELECT MAX(round_number) as max FROM Rounds').get() as { max: number | null };
    const nextNumber = (maxRound.max || 0) + 1;

    const result = db.prepare('INSERT INTO Rounds (round_number, name, max_score) VALUES (?, ?, ?)').run(nextNumber, name.trim(), maxScoreValue);
    const round = db.prepare('SELECT * FROM Rounds WHERE id = ?').get(result.lastInsertRowid);
    
    return new Response(JSON.stringify(round), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to create round' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const PUT: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const { id, name, max_score } = body;
    
    if (!id || !name || typeof name !== 'string' || !name.trim()) {
      return new Response(JSON.stringify({ error: 'Round ID and name are required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const maxScoreValue = max_score && Number(max_score) > 0 ? Number(max_score) : 10;

    db.prepare('UPDATE Rounds SET name = ?, max_score = ? WHERE id = ?').run(name.trim(), maxScoreValue, id);
    const round = db.prepare('SELECT * FROM Rounds WHERE id = ?').get(id);
    
    return new Response(JSON.stringify(round), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to update round' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const DELETE: APIRoute = async ({ request }) => {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    
    if (!id) {
      return new Response(JSON.stringify({ error: 'Round ID is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    db.prepare('DELETE FROM Rounds WHERE id = ?').run(id);
    
    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to delete round' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
