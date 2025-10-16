<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import Toast from './Toast.vue';

const rounds = ref<Array<{ id: number; round_number: number; name: string; max_score: number }>>([]);
const teams = ref<Array<{ id: number; name: string; has_paid: number; display_order: number }>>([]);
const allScores = ref<Record<string, number>>({});
const submitting = ref(false);
const toast = ref({ show: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

const sortedTeams = computed(() => 
  [...teams.value].sort((a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name))
);

const sortedRounds = computed(() => 
  [...rounds.value].sort((a, b) => a.round_number - b.round_number)
);

// Calculate tabindex for vertical navigation (team by team within each round)
function getTabIndex(teamIndex: number, roundIndex: number): number {
  return (roundIndex * sortedTeams.value.length) + teamIndex + 1;
}

async function fetchRounds() {
  try {
    const response = await fetch('/api/rounds');
    if (response.ok) {
      rounds.value = await response.json();
    }
  } catch (error) {
    console.error('Failed to fetch rounds:', error);
  }
}

async function fetchTeams() {
  try {
    const response = await fetch('/api/teams');
    if (response.ok) {
      teams.value = await response.json();
    }
  } catch (error) {
    console.error('Failed to fetch teams:', error);
  }
}

async function fetchExistingScores() {
  try {
    const response = await fetch('/api/scores');
    if (response.ok) {
      const scores = await response.json();
      // Convert to our format: "teamId-roundId" -> score
      const scoreMap: Record<string, number> = {};
      scores.forEach((score: any) => {
        scoreMap[`${score.team_id}-${score.round_id}`] = score.score_value;
      });
      allScores.value = scoreMap;
    }
  } catch (error) {
    console.error('Failed to fetch existing scores:', error);
  }
}

function getScoreKey(teamId: number, roundId: number): string {
  return `${teamId}-${roundId}`;
}

function getScore(teamId: number, roundId: number): number | undefined {
  return allScores.value[getScoreKey(teamId, roundId)];
}

function setScore(teamId: number, roundId: number, value: number | string | undefined) {
  const key = getScoreKey(teamId, roundId);
  if (value === undefined || value === null || value === '') {
    delete allScores.value[key];
  } else {
    const numValue = Number(value);
    if (!Number.isNaN(numValue)) {
      allScores.value[key] = numValue;
    }
  }
}

function handleScoreInput(teamId: number, roundId: number, event: Event) {
  const target = event.target as HTMLInputElement;
  setScore(teamId, roundId, target.value);
}

function handleScoreBlur(teamId: number, roundId: number, event: Event) {
  const target = event.target as HTMLInputElement;
  const value = target.value;

  if (value !== undefined && value !== null && value !== '') {
    const numValue = Number(value);
    if (!Number.isNaN(numValue) && numValue >= 0) {
      submitScore(teamId, roundId, numValue);
    }
  }
}

function handleKeydown(event: KeyboardEvent) {
  // Allow: backspace, delete, tab, escape, enter, home, end, left, right, up, down
  const allowedKeys = [
    'Backspace', 'Delete', 'Tab', 'Escape', 'Enter', 
    'Home', 'End', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'
  ];
  
  // Allow Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X, Ctrl+Z
  if (event.ctrlKey || event.metaKey) {
    return;
  }
  
  // Allow allowed keys
  if (allowedKeys.includes(event.key)) {
    return;
  }
  
  // Block everything except numbers (0-9)
  if (!/^[0-9]$/.test(event.key)) {
    event.preventDefault();
  }
}

async function submitScore(teamId: number, roundId: number, scoreValue: number) {
  if (submitting.value) return;
  
  submitting.value = true;
  try {
    const response = await fetch('/api/scores/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        round_id: roundId,
        scores: [{ team_id: teamId, score_value: scoreValue }],
      }),
    });

    if (response.ok) {
      toast.value = { show: true, message: 'Score opgeslagen!', type: 'success' };
      // Update local state
      setScore(teamId, roundId, scoreValue);
      // Trigger leaderboard refresh
      window.dispatchEvent(new CustomEvent('leaderboard-update'));
    } else {
      const errorData = await response.json();
      toast.value = { show: true, message: errorData.error || 'Fout bij opslaan', type: 'error' };
    }
  } catch (error) {
    console.error('Failed to submit score:', error);
    toast.value = { show: true, message: 'Fout bij opslaan', type: 'error' };
  } finally {
    submitting.value = false;
  }
}

function closeToast() {
  toast.value.show = false;
}

onMounted(() => {
  fetchRounds();
  fetchTeams();
  fetchExistingScores();
  
  // Refresh data when teams/rounds are added
  window.addEventListener('teams-updated', fetchTeams);
  window.addEventListener('rounds-updated', fetchRounds);
  window.addEventListener('leaderboard-update', fetchExistingScores);
});
</script>

<template>
  <Toast :show="toast.show" :message="toast.message" :type="toast.type" @close="closeToast" />
  
  <div class="rounded-xl border border-slate-800 bg-slate-900/50 p-6 backdrop-blur">
    <h2 class="mb-6 text-lg font-semibold">Scores invoeren</h2>

    <div v-if="teams.length === 0" class="py-8 text-center text-slate-500">
      <p>Voeg eerst teams toe om scores in te voeren</p>
    </div>

    <div v-else-if="rounds.length === 0" class="py-8 text-center text-slate-500">
      <p>Voeg eerst rondes toe om scores in te voeren</p>
    </div>

    <div v-else class="overflow-x-auto">
      <!-- Table Header -->
      <div class="flex min-w-max">
        <!-- Sticky Team Header -->
        <div class="sticky left-0 z-10 flex h-64 w-52 items-end border-b border-r border-slate-800 bg-slate-900/95 px-2 pb-6 text-sm font-medium text-slate-400 backdrop-blur">
          Team
        </div>
        <!-- Rounds Headers - Desktop: Vertical, Mobile: Horizontal -->
        <div class="hidden gap-3 border-b border-slate-800 text-sm text-slate-400 md:flex">
          <div v-for="round in sortedRounds" :key="round.id" class="flex h-64 w-36 min-w-0 flex-col justify-end px-2 pb-7 font-medium">
            <div class="mb-4 ml-[42px] origin-center rotate-12 transform whitespace-nowrap text-sm leading-tight" style="transform: rotate(-60deg); transform-origin: center;">
              {{ round.round_number }}. {{ round.name }}
              <span class="ml-3 text-xs leading-tight text-slate-500" style="transform: rotate(-90deg); transform-origin: center;">
                (max {{ round.max_score }})
              </span>
            </div>

          </div>
        </div>
        <!-- Mobile Rounds Headers -->
        <div class="flex gap-3 border-b border-slate-800 pb-3 text-sm text-slate-400 md:hidden">
          <div v-for="round in sortedRounds" :key="round.id" class="w-24 px-1 text-center font-medium">
            <div class="text-xs leading-tight">{{ round.round_number }}. {{ round.name }}</div>
            <div class="mt-0.5 text-xs text-slate-500">(max {{ round.max_score }})</div>
          </div>
        </div>
      </div>
      
      <!-- Table Body -->
      <div class="divide-y divide-slate-800">
        <div v-for="(team, teamIndex) in sortedTeams" :key="team.id" class="flex min-w-max py-3">
          <!-- Sticky Team Name -->
          <div class="sticky left-0 z-10 flex w-52 items-center gap-2 border-r border-slate-800 bg-slate-900/95 px-2 backdrop-blur">
            <span class="font-mono text-sm text-slate-400">{{ team.display_order }}</span>
            <span class="truncate font-medium">{{ team.name }}</span>
          </div>
          
          <!-- Score Inputs -->
          <div class="flex gap-3">
            <div v-for="(round, roundIndex) in sortedRounds" :key="round.id" class="flex w-24 items-center justify-center px-2 md:w-36">
              <input
                :value="getScore(team.id, round.id) ?? ''"
                @input="handleScoreInput(team.id, round.id, $event)"
                @blur="handleScoreBlur(team.id, round.id, $event)"
                @keydown="handleKeydown"
                :tabindex="getTabIndex(teamIndex, roundIndex)"
                type="number"
                min="0"
                :max="round.max_score"
                step="1"
                class="text-c enter w-20 rounded-md border border-slate-700 bg-slate-800/80 px-2 py-1 text-sm placeholder:text-white/10 focus:outline-none focus:ring-2 focus:ring-sky-500 md:w-20"
                :placeholder="round.max_score.toString()"
              />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Status indicator -->
    <div v-if="submitting" class="mt-4 text-center text-sm text-slate-400">
      Bezig met opslaan...
    </div>
  </div>
</template>
