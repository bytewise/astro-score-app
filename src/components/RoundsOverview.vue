<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue';

interface Team {
  id: number;
  name: string;
  total_score: number;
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
const editingScore = ref<{ round_id: number; team_id: number; value: number } | null>(null);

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

function startEdit(round_id: number, team_id: number) {
  const currentValue = scoresByRound.value[round_id]?.[team_id] ?? 0;
  editingScore.value = { round_id, team_id, value: currentValue };
}

function cancelEdit() {
  editingScore.value = null;
}

async function saveScore() {
  if (!editingScore.value) return;

  const { round_id, team_id, value } = editingScore.value;

  try {
    const response = await fetch('/api/scores/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        round_id,
        scores: [{ team_id, score_value: value }],
      }),
    });

    if (response.ok) {
      await fetchData();
      editingScore.value = null;
      // Trigger leaderboard refresh
      window.dispatchEvent(new CustomEvent('leaderboard-update'));
    } else {
      const errorData = await response.json();
      alert(errorData.error || 'Fout bij opslaan van score');
    }
  } catch (error) {
    console.error('Failed to save score:', error);
    alert('Fout bij opslaan van score');
  }
}

function isEditing(round_id: number, team_id: number): boolean {
  return editingScore.value?.round_id === round_id && editingScore.value?.team_id === team_id;
}

onMounted(() => {
  fetchData();
  
  // Listen for score updates
  window.addEventListener('leaderboard-update', fetchData);
});

onUnmounted(() => {
  window.removeEventListener('leaderboard-update', fetchData);
});
</script>

<template>
  <div class="space-y-6">
    <div v-if="loading" class="text-center py-12 text-slate-400">
      Laden...
    </div>

    <div v-else-if="teams.length === 0 || rounds.length === 0" class="text-center py-12">
      <p class="text-slate-400 mb-4">Nog geen teams of rondes beschikbaar</p>
      <a href="/" class="text-sky-400 hover:text-sky-300">Ga naar dashboard om teams en rondes toe te voegen</a>
    </div>

    <div v-else class="space-y-8">
      <!-- Overzicht per ronde -->
      <div v-for="round in rounds" :key="round.id" class="rounded-xl border border-slate-800 bg-slate-900/50 backdrop-blur p-6">
        <h2 class="text-xl font-semibold mb-4">
          <span class="text-slate-400 font-mono text-sm mr-2">Ronde {{ round.round_number }}</span>
          {{ round.name }}
          <span class="text-sm text-slate-500 font-normal ml-2">(max: {{ round.max_score }})</span>
        </h2>

        <div class="overflow-x-auto">
          <table class="min-w-full">
            <thead>
              <tr class="text-left text-slate-400 text-sm border-b border-slate-800">
                <th class="py-2 pr-4">Team</th>
                <th class="py-2 pr-4">Score</th>
                <th class="py-2 pr-4">Acties</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="team in teams" :key="team.id" class="border-b border-slate-800/60">
                <td class="py-3 pr-4 font-medium">{{ team.name }}</td>
                <td class="py-3 pr-4">
                  <span v-if="!isEditing(round.id, team.id)" class="font-semibold text-sky-400">
                    {{ scoresByRound[round.id]?.[team.id] ?? 0 }}
                  </span>
                  <input
                    v-else
                    v-model.number="editingScore.value"
                    type="number"
                    min="0"
                    :max="round.max_score"
                    step="1"
                    class="w-24 rounded bg-slate-800 border border-slate-700 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                    @keyup.enter="saveScore"
                    @keyup.escape="cancelEdit"
                  />
                </td>
                <td class="py-3 pr-4">
                  <div v-if="!isEditing(round.id, team.id)" class="flex gap-2">
                    <button
                      @click="startEdit(round.id, team.id)"
                      class="text-xs px-3 py-1 rounded bg-slate-800 hover:bg-slate-700"
                    >
                      Bewerk
                    </button>
                  </div>
                  <div v-else class="flex gap-2">
                    <button
                      @click="saveScore"
                      class="text-xs px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500"
                    >
                      Opslaan
                    </button>
                    <button
                      @click="cancelEdit"
                      class="text-xs px-3 py-1 rounded bg-slate-700 hover:bg-slate-600"
                    >
                      Annuleer
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Totaaloverzicht -->
      <div class="rounded-xl border border-slate-800 bg-slate-900/50 backdrop-blur p-6">
        <h2 class="text-xl font-semibold mb-4">Totaaloverzicht</h2>
        
        <div class="overflow-x-auto">
          <table class="min-w-full">
            <thead>
              <tr class="text-left text-slate-400 text-sm border-b border-slate-800">
                <th class="py-2 pr-4">Team</th>
                <th v-for="round in rounds" :key="round.id" class="py-2 pr-4 text-center">
                  R{{ round.round_number }}
                </th>
                <th class="py-2 pr-4 text-right font-semibold">Totaal</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="team in teams" :key="team.id" class="border-b border-slate-800/60">
                <td class="py-3 pr-4 font-medium">{{ team.name }}</td>
                <td v-for="round in rounds" :key="round.id" class="py-3 pr-4 text-center text-slate-300">
                  {{ scoresByRound[round.id]?.[team.id] ?? 0 }}
                </td>
                <td class="py-3 pr-4 text-right font-semibold text-sky-400">
                  {{ team.total_score }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
