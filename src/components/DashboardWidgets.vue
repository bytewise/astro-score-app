<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';

interface Score {
  team_id: number;
  round_id: number;
  score_value: number;
}

const teams = ref<Array<{ id: number; name: string; total_score: number; has_paid: number; display_order: number }>>([]);
const rounds = ref<Array<{ id: number; name: string; round_number: number }>>([]);
const scores = ref<Score[]>([]);
const loading = ref(true);

const topTeams = computed(() => 
  [...teams.value]
    .sort((a, b) => b.total_score - a.total_score)
    .slice(0, 3)
);

const stats = computed(() => ({
  totalTeams: teams.value.length,
  totalRounds: rounds.value.length,
  averageScore: teams.value.length > 0 
    ? Math.round(teams.value.reduce((sum, t) => sum + t.total_score, 0) / teams.value.length)
    : 0,
  highestScore: teams.value.length > 0 
    ? Math.max(...teams.value.map(t => t.total_score))
    : 0,
  paidTeams: teams.value.filter(t => t.has_paid).length,
  unpaidTeams: teams.value.filter(t => !t.has_paid).length
}));

async function fetchData() {
  loading.value = true;
  try {
    const [teamsRes, roundsRes, scoresRes] = await Promise.all([
      fetch('/api/teams'),
      fetch('/api/rounds'),
      fetch('/api/scores')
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

function exportToCSV() {
  if (teams.value.length === 0 || rounds.value.length === 0) {
    alert('Geen data om te exporteren');
    return;
  }

  // Sort teams by display_order (custom team order) for CSV export
  const sortedTeams = [...teams.value].sort((a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name));
  
  // Sort rounds by round_number
  const sortedRounds = [...rounds.value].sort((a, b) => a.round_number - b.round_number);

  // Create CSV header
  const headers = ['Team', ...sortedRounds.map(r => `${r.round_number}. ${r.name}`), 'Totaal'];
  
  // Create CSV rows
  const rows = sortedTeams.map(team => {
    const row = [team.name];
    
    // Add score for each round
    sortedRounds.forEach(round => {
      const score = scores.value.find(s => s.team_id === team.id && s.round_id === round.id);
      row.push(score ? score.score_value.toString() : '0');
    });
    
    // Add total
    row.push(team.total_score.toString());
    
    return row;
  });

  // Convert to CSV format
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n');

  // Create download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `popquiz-scores-${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

onMounted(() => {
  fetchData();
  
  // Auto-refresh
  window.addEventListener('leaderboard-update', fetchData);
  window.addEventListener('teams-updated', fetchData);
  window.addEventListener('rounds-updated', fetchData);
});
</script>

<template>
  <div v-if="loading" class="text-center py-12 text-slate-400">
    Laden...
  </div>

  <div v-else class="space-y-6">
    <!-- Stats Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
      <!-- Total Teams -->
      <div class="rounded-xl border border-slate-800 bg-slate-900/50 backdrop-blur p-6">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-lg bg-sky-600/20 flex items-center justify-center">
            <svg class="w-6 h-6 text-sky-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/>
            </svg>
          </div>
          <div>
            <p class="text-slate-400 text-sm">Totaal Teams</p>
            <p class="text-3xl font-black text-white">{{ stats.totalTeams }}</p>
          </div>
        </div>
      </div>

      <!-- Total Rounds -->
      <div class="rounded-xl border border-slate-800 bg-slate-900/50 backdrop-blur p-6">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-lg bg-emerald-600/20 flex items-center justify-center">
            <svg class="w-6 h-6 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
            </svg>
          </div>
          <div>
            <p class="text-slate-400 text-sm">Totaal Rondes</p>
            <p class="text-3xl font-black text-white">{{ stats.totalRounds }}</p>
          </div>
        </div>
      </div>

      <!-- Average Score -->
      <div class="rounded-xl border border-slate-800 bg-slate-900/50 backdrop-blur p-6">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-lg bg-purple-600/20 flex items-center justify-center">
            <svg class="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
            </svg>
          </div>
          <div>
            <p class="text-slate-400 text-sm">Gemiddelde Score</p>
            <p class="text-3xl font-black text-white">{{ stats.averageScore }}</p>
          </div>
        </div>
      </div>

      <!-- Highest Score -->
      <div class="rounded-xl border border-slate-800 bg-slate-900/50 backdrop-blur p-6">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-lg bg-yellow-600/20 flex items-center justify-center">
            <svg class="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
            </svg>
          </div>
          <div>
            <p class="text-slate-400 text-sm">Hoogste Score</p>
            <p class="text-3xl font-black text-white">{{ stats.highestScore }}</p>
          </div>
        </div>
      </div>

      <!-- Teams Paid -->
      <div class="rounded-xl border border-slate-800 bg-slate-900/50 backdrop-blur p-6">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-lg bg-emerald-600/20 flex items-center justify-center">
            <svg class="w-6 h-6 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <div>
            <p class="text-slate-400 text-sm">Teams Betaald</p>
            <p class="text-3xl font-black text-white">{{ stats.paidTeams }}</p>
          </div>
        </div>
      </div>

      <!-- Teams Unpaid -->
      <div class="rounded-xl border border-slate-800 bg-slate-900/50 backdrop-blur p-6">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-lg bg-rose-600/20 flex items-center justify-center">
            <svg class="w-6 h-6 text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <div>
            <p class="text-slate-400 text-sm">Teams Niet Betaald</p>
            <p class="text-3xl font-black text-white">{{ stats.unpaidTeams }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Top 3 Teams -->
    <div class="rounded-xl border border-slate-800 bg-slate-900/50 backdrop-blur p-6">
      <h2 class="text-lg font-semibold mb-4 flex items-center gap-2">
        <svg class="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
        </svg>
        Top 3 Teams
      </h2>

      <div v-if="topTeams.length === 0" class="text-center py-8 text-slate-400">
        Nog geen teams met scores
      </div>

      <div v-else class="space-y-3">
        <div 
          v-for="(team, index) in topTeams" 
          :key="team.id"
          :class="[
            'flex items-center gap-4 p-4 rounded-lg transition-all',
            index === 0 ? 'bg-yellow-500/10 border border-yellow-500/30' :
            index === 1 ? 'bg-slate-400/10 border border-slate-400/30' :
            'bg-amber-600/10 border border-amber-600/30'
          ]"
        >
          <div 
            :class="[
              'w-10 h-10 rounded-full flex items-center justify-center text-lg font-black',
              index === 0 ? 'bg-gradient-to-br from-yellow-400 to-yellow-600 text-yellow-950' :
              index === 1 ? 'bg-gradient-to-br from-slate-300 to-slate-400 text-slate-900' :
              'bg-gradient-to-br from-amber-600 to-amber-700 text-amber-950'
            ]"
          >
            {{ index + 1 }}
          </div>
          <div class="flex-1">
            <h3 
              :class="[
                'font-bold text-lg',
                index === 0 ? 'text-yellow-400' :
                index === 1 ? 'text-slate-300' :
                'text-amber-500'
              ]"
            >
              {{ team.name }}
            </h3>
          </div>
          <div 
            :class="[
              'text-2xl font-black',
              index === 0 ? 'text-yellow-400' :
              index === 1 ? 'text-slate-300' :
              'text-amber-500'
            ]"
          >
            {{ team.total_score }}
          </div>
        </div>
      </div>
    </div>

    <!-- Quick Actions -->
    <div class="rounded-xl border border-slate-800 bg-slate-900/50 backdrop-blur p-6">
      <h2 class="text-lg font-semibold mb-4">Snelle Acties</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <a 
          href="/manage-teams"
          class="flex items-center gap-3 p-4 rounded-lg bg-slate-800/50 hover:bg-slate-800 border border-slate-700 hover:border-slate-600 transition-all group"
        >
          <svg class="w-5 h-5 text-sky-400 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/>
          </svg>
          <span class="font-medium text-white">Teams Beheren</span>
        </a>

        <a 
          href="/manage-rounds"
          class="flex items-center gap-3 p-4 rounded-lg bg-slate-800/50 hover:bg-slate-800 border border-slate-700 hover:border-slate-600 transition-all group"
        >
          <svg class="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
          </svg>
          <span class="font-medium text-white">Rondes Beheren</span>
        </a>

        <a 
          href="/rounds"
          class="flex items-center gap-3 p-4 rounded-lg bg-slate-800/50 hover:bg-slate-800 border border-slate-700 hover:border-slate-600 transition-all group"
        >
          <svg class="w-5 h-5 text-purple-400 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
          </svg>
          <span class="font-medium text-white">Scores Invoeren</span>
        </a>

        <a 
          href="/leaderboard?mode=slideshow"
          class="flex items-center gap-3 p-4 rounded-lg bg-gradient-to-r from-yellow-600/20 to-yellow-700/20 hover:from-yellow-600/30 hover:to-yellow-700/30 border border-yellow-600/30 hover:border-yellow-600/50 transition-all group"
        >
          <svg class="w-5 h-5 text-yellow-400 group-hover:scale-110 transition-transform" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
          </svg>
          <span class="font-medium text-yellow-400">Presentatiemodus</span>
        </a>
      </div>
    </div>
  </div>
</template>
