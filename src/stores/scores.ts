import { defineStore } from 'pinia';

export const useScoresStore = defineStore('scores', {
  state: () => ({
    byRound: new Map<number, Array<{ team_id: number; score_value: number }>>(),
    submitting: false,
  }),
  actions: {
    async submit(round_id: number, entries: Array<{ team_id: number; score_value: number }>) {
      this.submitting = true;
      try {
        // TODO: POST to /api/scores/submit
      } finally {
        this.submitting = false;
      }
    },
  },
});
