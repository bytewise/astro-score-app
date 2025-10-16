import { defineStore } from 'pinia';

export const useTeamsStore = defineStore('teams', {
  state: () => ({
    items: [] as Array<{ id: number; name: string; total_score: number }>,
    loading: false,
  }),
  actions: {
    async fetchAll() {
      this.loading = true;
      try {
        // TODO: fetch('/api/teams')
      } finally {
        this.loading = false;
      }
    },
  },
});
