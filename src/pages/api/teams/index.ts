import type { APIRoute } from 'astro';
import { db } from '../../../lib/db';

export const GET: APIRoute = async () => {
  try {
    const teams = db.prepare('SELECT * FROM Teams ORDER BY display_order ASC, name ASC').all();
    return new Response(JSON.stringify(teams), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch teams' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const { name } = body;
    
    if (!name || typeof name !== 'string' || !name.trim()) {
      return new Response(JSON.stringify({ error: 'Team name is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const result = db.prepare('INSERT INTO Teams (name, total_score, has_paid) VALUES (?, ?, ?)').run(name.trim(), 0, 0);
    const team = db.prepare('SELECT * FROM Teams WHERE id = ?').get(result.lastInsertRowid);
    
    return new Response(JSON.stringify(team), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to create team' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const PUT: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const { id, name, has_paid, display_order } = body;
    
    if (!id) {
      return new Response(JSON.stringify({ error: 'Team ID is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Build dynamic update query based on provided fields
    const updates = [];
    const values = [];
    
    if (name !== undefined && typeof name === 'string' && name.trim()) {
      updates.push('name = ?');
      values.push(name.trim());
    }
    
    if (has_paid !== undefined && typeof has_paid === 'boolean') {
      updates.push('has_paid = ?');
      values.push(has_paid ? 1 : 0);
    }

    if (display_order !== undefined && typeof display_order === 'number') {
      updates.push('display_order = ?');
      values.push(display_order);
    }
    
    if (updates.length === 0) {
      return new Response(JSON.stringify({ error: 'No valid fields to update' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    values.push(id);
    const query = `UPDATE Teams SET ${updates.join(', ')} WHERE id = ?`;
    
    db.prepare(query).run(...values);
    const team = db.prepare('SELECT * FROM Teams WHERE id = ?').get(id);
    
    return new Response(JSON.stringify(team), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to update team' }), {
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
      return new Response(JSON.stringify({ error: 'Team ID is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    db.prepare('DELETE FROM Teams WHERE id = ?').run(id);
    
    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to delete team' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const PATCH: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const { action, teamOrder } = body;

    if (action === 'reorder-display-order' && Array.isArray(teamOrder)) {
      // Update display_order values based on custom order array
      // The array contains team IDs in the desired display order
      for (let i = 0; i < teamOrder.length; i++) {
        const teamId = teamOrder[i];
        db.prepare('UPDATE Teams SET display_order = ? WHERE id = ?').run(i + 1, teamId);
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Invalid action or missing parameters' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to reorder teams' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
