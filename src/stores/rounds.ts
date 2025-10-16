import { defineStore } from 'pinia';

export const useRoundsStore = defineStore('rounds', {
  state: () => ({
    items: [] as Array<{ id: number; round_number: number; name: string }>,
    loading: false,
  }),
  actions: {
    async fetchAll() {
      this.loading = true;
      try {
        // TODO: fetch rounds from DB via API if needed
      } finally {
        this.loading = false;
      }
    },
  },
});
