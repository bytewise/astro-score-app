<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';

interface Team {
  id: number;
  name: string;
  total_score: number;
  display_order: number;
}

interface Round {
  id: number;
  round_number: number;
  name: string;
  max_score: number;
}

interface Score {
  id: number;
  team_id: number;
  round_id: number;
  score_value: number;
}

const teams = ref<Team[]>([]);
const rounds = ref<Round[]>([]);
const scores = ref<Score[]>([]);
const loading = ref(true);

const sortedTeams = computed(() => 
  [...teams.value].sort((a, b) => b.total_score - a.total_score)
);

const sortedRounds = computed(() => 
  [...rounds.value].sort((a, b) => a.round_number - b.round_number)
);

// Computed: scores georganiseerd per ronde en team
const scoresByRound = computed(() => {
  const result: Record<number, Record<number, number>> = {};
  
  for (const round of rounds.value) {
    result[round.id] = {};
    for (const team of teams.value) {
      const score = scores.value.find(s => s.round_id === round.id && s.team_id === team.id);
      result[round.id][team.id] = score?.score_value ?? 0;
    }
  }
  
  return result;
});

async function fetchData() {
  loading.value = true;
  try {
    const [teamsRes, roundsRes, scoresRes] = await Promise.all([
      fetch('/api/teams'),
      fetch('/api/rounds'),
      fetch('/api/scores'),
    ]);

    if (teamsRes.ok) teams.value = await teamsRes.json();
    if (roundsRes.ok) rounds.value = await roundsRes.json();
    if (scoresRes.ok) scores.value = await scoresRes.json();
  } catch (error) {
    console.error('Failed to fetch data:', error);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  fetchData();
  
  // Listen for score updates
  window.addEventListener('leaderboard-update', fetchData);
});
</script>

<template>
  <div class="rounded-xl border border-slate-800 bg-slate-900/50 backdrop-blur p-6">
    <h2 class="text-xl font-semibold mb-4">Leaderboard</h2>
    
    <div v-if="loading" class="text-center py-8 text-slate-400">
      Laden...
    </div>

    <div v-else-if="teams.length === 0 || rounds.length === 0" class="text-center py-8">
      <p class="text-slate-400 mb-4">Nog geen teams of rondes beschikbaar</p>
      <a href="/" class="text-sky-400 hover:text-sky-300">Ga naar dashboard om teams en rondes toe te voegen</a>
    </div>
    
    <div v-else class="overflow-x-auto">
      <table class="min-w-full">
        <thead>
          <tr class="text-left text-slate-400 text-sm border-b border-slate-800">
            <th class="py-2 pr-4">Pos</th>
            <th class="py-2 pr-4">Team</th>
            <th v-for="round in sortedRounds" :key="round.id" class="py-2 pr-4 text-center">
              R{{ round.round_number }}
            </th>
            <th class="py-2 pr-4 text-right font-semibold">Totaal</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(team, index) in sortedTeams" :key="team.id" 
              :class="[
                'border-b border-slate-800/60',
                index === 0 ? 'bg-yellow-500/10' :
                index === 1 ? 'bg-slate-400/10' :
                index === 2 ? 'bg-amber-600/10' : ''
              ]">
            <td class="py-3 pr-4">
              <div 
                :class="[
                  'w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold',
                  index === 0 ? 'bg-gradient-to-br from-yellow-400 to-yellow-600 text-yellow-950' :
                  index === 1 ? 'bg-gradient-to-br from-slate-300 to-slate-400 text-slate-900' :
                  index === 2 ? 'bg-gradient-to-br from-amber-600 to-amber-700 text-amber-950' :
                  'bg-slate-700 text-slate-300'
                ]"
              >
                {{ index + 1 }}
              </div>
            </td>
            <td class="py-3 pr-4 font-medium">{{ team.name }}</td>
            <td v-for="round in sortedRounds" :key="round.id" class="py-3 pr-4 text-center text-slate-300">
              {{ scoresByRound[round.id]?.[team.id] ?? 0 }}
            </td>
            <td class="py-3 pr-4 text-right font-semibold text-sky-400 text-lg">
              {{ team.total_score }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
