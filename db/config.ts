import { defineDb, defineTable, column } from 'astro:db';

// Teams table
const Teams = defineTable({
  columns: {
    id: column.number({ primaryKey: true }),
    name: column.text(),
    total_score: column.number({ default: 0 }),
    has_paid: column.number({ default: 0 }),
    display_order: column.number({ default: 0 }),
  },
});

// Rounds table
const Rounds = defineTable({
  columns: {
    id: column.number({ primaryKey: true }),
    round_number: column.number(),
    name: column.text(),
  },
});

// Scores table (team per round)
const Scores = defineTable({
  columns: {
    id: column.number({ primaryKey: true }),
    team_id: column.number({ references: () => Teams.columns.id }),
    round_id: column.number({ references: () => Rounds.columns.id }),
    score_value: column.number(),
  },
});

export default defineDb({
  tables: { Teams, Rounds, Scores },
});
