<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';

const teams = ref<Array<{ id: number; name: string; total_score: number; display_order: number }>>([]);

const sorted = computed(() =>
  [...teams.value].sort((a, b) => b.total_score - a.total_score)
);

let refreshInterval: ReturnType<typeof setInterval>;

async function fetchLeaderboard() {
  try {
    const response = await fetch('/api/teams');
    if (response.ok) {
      teams.value = await response.json();
    }
  } catch (error) {
    console.error('Failed to fetch leaderboard:', error);
  }
}

onMounted(() => {
  fetchLeaderboard();
  
  // Listen for score updates
  window.addEventListener('leaderboard-update', fetchLeaderboard);
  
  // Auto-refresh every 3 seconds
  refreshInterval = setInterval(fetchLeaderboard, 3000);
  
  // Socket.IO client placeholder for live updates
  // TODO: const socket = io('/');
  // socket.on('leaderboard:update', fetchLeaderboard);
});

onUnmounted(() => {
  clearInterval(refreshInterval);
  window.removeEventListener('leaderboard-update', fetchLeaderboard);
});
</script>

<template>
  <div class="rounded-xl border border-slate-800 bg-slate-900/50 backdrop-blur p-6">
    <h2 class="text-lg font-semibold mb-4">Live Leaderboard</h2>

    <div class="overflow-x-auto">
      <table class="min-w-full border-collapse">
        <thead>
          <tr class="text-left text-slate-400 text-sm border-b border-slate-800">
            <th class="py-2 pr-4">Rank</th>
            <th class="py-2 pr-4">Team Name</th>
            <th class="py-2 pr-4">Total Score</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(t, idx) in sorted" :key="t.id" class="border-b border-slate-800/60">
            <td class="py-3 pr-4 font-mono text-slate-300">{{ idx + 1 }}</td>
            <td class="py-3 pr-4 font-medium">{{ t.name }}</td>
            <td class="py-3 pr-4 font-semibold text-sky-400">{{ t.total_score }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
