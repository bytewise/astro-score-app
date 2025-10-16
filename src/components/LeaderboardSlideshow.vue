<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import confetti from 'canvas-confetti';

interface Team {
  id: number;
  name: string;
  total_score: number;
  display_order: number;
}

const teams = ref<Team[]>([]);
const rounds = ref<Array<{ id: number; max_score: number }>>([]);
const currentIndex = ref(-1); // Start at -1 so nothing is shown initially
const isFullscreen = ref(false);

// Sorteer opties
type SortOption = 'score-desc' | 'score-asc' | 'name-asc' | 'name-desc' | 'id-asc' | 'id-desc';
const sortBy = ref<SortOption>('score-desc');


// Podium onthulling stap (0 = geen podium, 1 = 3e plaats, 2 = 2e plaats, 3 = 1e plaats)
const podiumStep = ref(0);

const sortedTeams = computed(() => {
  const teamsCopy = [...teams.value];
  return teamsCopy.sort((a, b) => b.total_score - a.total_score); // Hoogste eerst
});

const maxPossibleScore = computed(() => {
  const total = rounds.value.reduce((sum, round) => sum + round.max_score, 0);
  return total > 0 ? total : 1;
});

const teamsWithPercentage = computed(() => 
  sortedTeams.value.map((team, index) => ({
    ...team,
    rank: index + 1,
    percentage: Math.round((team.total_score / maxPossibleScore.value) * 100),
    isRevealed: (sortedTeams.value.length - 1 - index) <= currentIndex.value
  }))
);

// Check if we're showing the top 3 (podium mode)
const isPodiumMode = computed(() => {
  const revealedCount = teamsWithPercentage.value.filter(team => team.isRevealed).length;
  return revealedCount >= sortedTeams.value.length - 2;
});

// For drag and drop, we need access to all revealed teams in their current order
const podiumTeams = computed(() =>
  isPodiumMode.value
    ? teamsWithPercentage.value.filter(team => team.rank <= 3)
    : teamsWithPercentage.value.filter(team => team.isRevealed)
);

// Get podium teams for current step (progressive onthulling)
const podiumTeamsForStep = computed(() => {
  if (podiumStep.value === 0) return [];
  const maxRank = 4 - podiumStep.value; // 1 = alleen 3e, 2 = 3e+2e, 3 = 3e+2e+1e
  return teamsWithPercentage.value.filter(team => team.rank >= maxRank);
});

const currentTeam = computed(() => {
  if (currentIndex.value < 0) return null;
  return sortedTeams.value[sortedTeams.value.length - 1 - currentIndex.value];
});
const currentRank = computed(() => sortedTeams.value.length - currentIndex.value);
const isWinner = computed(() => currentIndex.value === sortedTeams.value.length - 1 && sortedTeams.value.length > 0);
const canGoNext = computed(() => currentIndex.value < sortedTeams.value.length - 1);
const canGoPrevious = computed(() => currentIndex.value > -1);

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

function next() {
  const revealedCount = teamsWithPercentage.value.filter(team => team.isRevealed).length;

  if (revealedCount >= sortedTeams.value.length - 2 && podiumStep.value < 3) {
    // In podium modus, verhoog podium stap
    podiumStep.value++;
  } else if (canGoNext.value) {
    // Normale onthulling modus
    currentIndex.value++;
  }

  // Trigger confetti zodra nummer 1 zichtbaar wordt
  const winnerVisible = podiumTeamsForStep.value.some(team => team.rank === 1);
  if (winnerVisible) {
    triggerConfetti();
  }
}

function previous() {
  if (podiumStep.value > 0) {
    // In podium modus, verlaag podium stap
    podiumStep.value--;
  } else if (canGoPrevious.value) {
    // Reset podium stap wanneer we uit podium modus gaan
    podiumStep.value = 0;
    currentIndex.value--;
  }
}

function reset() {
  currentIndex.value = -1;
  podiumStep.value = 0;
}

function triggerConfetti() {
  // Colorful confetti over entire screen
  const duration = 4000;
  const end = Date.now() + duration;

  const frame = () => {
    // Full screen colorful confetti
    confetti({
      particleCount: 8,
      angle: 90,
      spread: 180,
      origin: { x: 0.1, y: 0 },
      colors: ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#dda0dd', '#98d8c8']
    });

    confetti({
      particleCount: 10,
      angle: 90,
      spread: 160,
      origin: { x: 0.3, y: 0 },
      colors: ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#dda0dd', '#98d8c8']
    });

    confetti({
      particleCount: 12,
      angle: 90,
      spread: 140,
      origin: { x: 0.5, y: 0 },
      colors: ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#dda0dd', '#98d8c8']
    });

    confetti({
      particleCount: 10,
      angle: 90,
      spread: 160,
      origin: { x: 0.7, y: 0 },
      colors: ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#dda0dd', '#98d8c8']
    });

    confetti({
      particleCount: 8,
      angle: 90,
      spread: 180,
      origin: { x: 0.9, y: 0 },
      colors: ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#dda0dd', '#98d8c8']
    });

    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  };

  frame();
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen();
    isFullscreen.value = true;
  } else {
    document.exitFullscreen();
    isFullscreen.value = false;
  }
}

function handleKeyPress(event: KeyboardEvent) {
  if (event.key === 'ArrowRight' || event.key === ' ') {
    next();
  } else if (event.key === 'ArrowLeft') {
    previous();
  } else if (event.key === 'r' || event.key === 'R') {
    reset();
  } else if (event.key === 'f' || event.key === 'F') {
    toggleFullscreen();
  }
}

onMounted(() => {
  fetchTeams();
  fetchRounds();
  window.addEventListener('keydown', handleKeyPress);
  window.addEventListener('leaderboard-update', () => {
    fetchTeams();
    fetchRounds();
  });
  
  // Listen for fullscreen changes
  document.addEventListener('fullscreenchange', () => {
    isFullscreen.value = !!document.fullscreenElement;
  });
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyPress);
  window.removeEventListener('leaderboard-update', fetchTeams);
});
</script>

<template>
  <div class="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-4">
    <div v-if="teams.length === 0" class="text-center">
      <p class="text-xl text-slate-400">Geen teams beschikbaar</p>
      <a href="/" class="mt-4 inline-block text-sky-400 hover:text-sky-300">Ga naar dashboard</a>
    </div>

    <div v-else class="mx-auto w-full max-w-7xl">
      <!-- Podium Mode - Top 3 Only -->
      <div v-if="isPodiumMode" class="flex min-h-screen items-center justify-center gap-8 px-4">
        <TransitionGroup
          enter-active-class="transition duration-500 ease-out"
          enter-from-class="opacity-0 scale-75 translate-y-10"
          enter-to-class="opacity-100 scale-100 translate-y-0"
        >
          <!-- 3rd Place -->
          <div
            v-if="podiumTeamsForStep.find(t => t.rank === 3)"
            :key="podiumTeamsForStep.find(t => t.rank === 3)?.id"
            class="relative order-3 flex flex-col items-center text-center"
          >
            <!-- Team Card -->
            <div class="relative w-72 scale-105 rounded-xl border-2 border-amber-600 bg-gradient-to-br from-amber-700/20 to-amber-800/20 p-7 shadow-xl shadow-amber-600/30 backdrop-blur">
              <div class="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-amber-600 to-amber-700 text-3xl font-black text-amber-950">
                3
              </div>
              <h3 class="mb-4 text-xl font-bold text-amber-500">{{ podiumTeamsForStep.find(t => t.rank === 3)?.name }}</h3>
              <div class="mb-2 text-4xl font-black text-amber-500">
                {{ podiumTeamsForStep.find(t => t.rank === 3)?.total_score }}
                <div class="text-sm text-slate-400">punten</div>
              </div>
              <div class="text-lg text-amber-600">({{ podiumTeamsForStep.find(t => t.rank === 3)?.percentage }}%)</div>
              
              <div class="absolute -top-2 left-1/2 -translate-x-1/2 transform">
                <div class="rounded-full bg-gradient-to-r from-amber-600 to-amber-700 px-4 py-1 text-sm font-black text-amber-950 shadow-lg">
                  ★ 3E ★
                </div>
              </div>
            </div>
          </div>

          <!-- 2nd Place -->
          <div
            v-if="podiumTeamsForStep.find(t => t.rank === 2)"
            :key="podiumTeamsForStep.find(t => t.rank === 2)?.id"
            class="relative order-1 mr-5 flex flex-col items-center text-center"
          >
            <!-- Team Card -->
            <div class="relative w-80 scale-110 rounded-xl border-2 border-slate-400 bg-gradient-to-br from-slate-400/20 to-slate-500/20 p-8 shadow-xl shadow-slate-400/30 backdrop-blur">
              <div class="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-slate-300 to-slate-400 text-3xl font-black text-slate-900">
                2
              </div>
              <h3 class="mb-4 text-2xl font-bold text-slate-300">{{ podiumTeamsForStep.find(t => t.rank === 2)?.name }}</h3>
              <div class="mb-2 text-5xl font-black text-slate-300">
                {{ podiumTeamsForStep.find(t => t.rank === 2)?.total_score }}
                <div class="text-sm text-slate-400">punten</div>
              </div>
              <div class="text-xl text-slate-400">({{ podiumTeamsForStep.find(t => t.rank === 2)?.percentage }}%)</div>
              
              <div class="absolute -top-2 left-1/2 -translate-x-1/2 transform">
                <div class="rounded-full bg-gradient-to-r from-slate-300 to-slate-400 px-4 py-1 text-sm font-black text-slate-900 shadow-lg">
                  ★ 2E ★
                </div>
              </div>
            </div>
          </div>

          <!-- 1st Place (Winner) -->
          <div
            v-if="podiumTeamsForStep.find(t => t.rank === 1)"
            :key="podiumTeamsForStep.find(t => t.rank === 1)?.id"
            class="relative z-10 order-2 ml-[10px] mr-5 flex flex-col items-center text-center"
          >
            <!-- Team Card -->
            <div class="scale-115 relative w-96 rounded-xl border-2 border-yellow-500 bg-gradient-to-br from-yellow-500/20 to-yellow-600/20 p-10 shadow-xl shadow-yellow-500/30 backdrop-blur">
              <div class="mx-auto mb-4 flex h-24 w-24 animate-pulse items-center justify-center rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 text-4xl font-black text-yellow-950">
                1
              </div>
              <h3 class="mb-4 text-3xl font-bold text-yellow-400">
                {{ podiumTeamsForStep.find(t => t.rank === 1)?.name }}
                <span class="ml-1">👑</span>
              </h3>
              <div class="mb-2 text-6xl font-black text-yellow-400">
                {{ podiumTeamsForStep.find(t => t.rank === 1)?.total_score }}
                <div class="text-sm text-slate-400">punten</div>
              </div>
              <div class="text-2xl text-yellow-500">({{ podiumTeamsForStep.find(t => t.rank === 1)?.percentage }}%)</div>
              
              <div class="absolute -top-2 left-1/2 -translate-x-1/2 transform">
                <div class="rounded-full bg-gradient-to-r from-yellow-500 to-yellow-600 px-4 py-1 text-sm font-black text-yellow-950 shadow-lg">
                  ★ WINNAAR ★
                </div>
              </div>
            </div>
          </div>
        </TransitionGroup>
      </div>

      <!-- Regular Grid Mode - All Teams (only when not in podium mode) -->
      <div v-if="!isPodiumMode" class="mb-4 grid auto-rows-max grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        <TransitionGroup
          enter-active-class="transition duration-300 ease-out"
          enter-from-class="opacity-0 scale-90"
          enter-to-class="opacity-100 scale-100"
        >
          <div
            v-for="team in teamsWithPercentage"
            :key="team.id"
            v-show="team.isRevealed"
            :class="[
              'relative rounded-xl backdrop-blur transition-all duration-300 flex flex-col items-center text-center',
              // Podium sizing - larger cards for top 3
              team.rank === 1 
                ? 'col-span-2 row-span-2 p-8 scale-110 z-30 bg-gradient-to-br from-yellow-500/20 to-yellow-600/20 border-2 border-yellow-500 shadow-xl shadow-yellow-500/30' 
                : team.rank === 2
                ? 'col-span-2 p-6 scale-105 z-20 bg-gradient-to-br from-slate-400/20 to-slate-500/20 border-2 border-slate-400 shadow-xl shadow-slate-400/30'
                : team.rank === 3
                ? 'col-span-1 p-5 scale-102 z-10 bg-gradient-to-br from-amber-700/20 to-amber-800/20 border-2 border-amber-600 shadow-xl shadow-amber-600/30'
                : 'p-4 bg-slate-800/50 border border-slate-700 hover:border-slate-600'
            ]"
          >
            <!-- Rank Badge -->
            <div 
              :class="[
                'rounded-full flex items-center justify-center font-black mb-3',
                // Larger badges for podium
                team.rank === 1 
                  ? 'w-20 h-20 text-3xl bg-gradient-to-br from-yellow-400 to-yellow-600 text-yellow-950 animate-pulse' 
                  : team.rank === 2
                  ? 'w-16 h-16 text-2xl bg-gradient-to-br from-slate-300 to-slate-400 text-slate-900'
                  : team.rank === 3
                  ? 'w-14 h-14 text-xl bg-gradient-to-br from-amber-600 to-amber-700 text-amber-950'
                  : 'w-12 h-12 text-xl bg-slate-700 text-slate-300'
              ]"
            >
              {{ team.rank }}
            </div>

            <!-- Team Name -->
            <h3 
              :class="[
                'font-bold mb-3 truncate w-full',
                // Larger text for podium
                team.rank === 1 
                  ? 'text-2xl text-yellow-400' 
                  : team.rank === 2 
                  ? 'text-xl text-slate-300' 
                  : team.rank === 3 
                  ? 'text-lg text-amber-500' 
                  : 'text-base text-white'
              ]"
            >
              {{ team.name }}
              <span v-if="team.rank === 1" class="ml-1">👑</span>
            </h3>
            
            <!-- Score & Percentage -->
            <div class="mb-2">
              <div 
                :class="[
                  'font-black flex items-baseline justify-center gap-2',
                  // Larger scores for podium
                  team.rank === 1 
                    ? 'text-5xl text-yellow-400' 
                    : team.rank === 2 
                    ? 'text-4xl text-slate-300' 
                    : team.rank === 3 
                    ? 'text-3xl text-amber-500' 
                    : 'text-3xl text-sky-400'
                ]"
              >
                <span>{{ team.total_score }} <div class="text-xs text-slate-400">punten</div></span>
                <span 
                  :class="[
                    team.rank === 1 ? 'text-xl' : team.rank === 2 ? 'text-lg' : 'text-lg'
                  ]"
                >({{ team.percentage }}%)</span>
              </div>
              
            </div>

            <!-- Podium Badges -->
            <div v-if="team.rank === 1 && team.isRevealed" class="absolute -top-2 left-1/2 -translate-x-1/2 transform">
              <div class="rounded-full bg-gradient-to-r from-yellow-500 to-yellow-600 px-3 py-0.5 text-xs font-black text-yellow-950 shadow-lg">
                ★ WINNAAR ★
              </div>
            </div>
            <div v-if="team.rank === 2 && team.isRevealed" class="absolute -top-2 left-1/2 -translate-x-1/2 transform">
              <div class="rounded-full bg-gradient-to-r from-slate-300 to-slate-400 px-3 py-0.5 text-xs font-black text-slate-900 shadow-lg">
                ★ 2E ★
              </div>
            </div>
            <div v-if="team.rank === 3 && team.isRevealed" class="absolute -top-2 left-1/2 -translate-x-1/2 transform">
              <div class="rounded-full bg-gradient-to-r from-amber-600 to-amber-700 px-3 py-0.5 text-xs font-black text-amber-950 shadow-lg">
                ★ 3E ★
              </div>
            </div>
          </div>
        </TransitionGroup>
      </div>

      <!-- Navigation Controls (hidden in fullscreen) -->
      <div v-if="!isFullscreen" class="flex items-center justify-center gap-4">
        <button
          @click="previous"
          :disabled="!canGoPrevious"
          class="flex items-center gap-2 rounded-lg bg-slate-800 px-6 py-2 text-sm font-semibold text-white transition-all hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
          </svg>
          Vorige
        </button>

        <div class="font-mono text-sm text-slate-400">
          {{ currentIndex >= 0 ? currentIndex + 1 : 0 }} / {{ sortedTeams.length }}
        </div>

        <button
          @click="next"
          :disabled="!canGoNext"
          class="flex items-center gap-2 rounded-lg bg-sky-600 px-6 py-2 text-sm font-semibold text-white transition-all hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-30"
        >
          Volgende
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
          </svg>
        </button>
      </div>

      <!-- Control Buttons (hidden in fullscreen) -->
      <div v-if="!isFullscreen" class="mt-3 flex items-center justify-center gap-3">
        <button
          @click="reset"
          class="rounded-lg bg-slate-800/50 px-4 py-1 text-xs text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
        >
          Reset (R)
        </button>

        <button
          @click="toggleFullscreen"
          class="flex items-center gap-1 rounded-lg bg-slate-800/50 px-4 py-1 text-xs text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
        >
          <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"/>
          </svg>
          Fullscreen (F)
        </button>
      </div>


      <!-- Keyboard Hints (hidden in fullscreen) -->
      <div v-if="!isFullscreen" class="mt-2 text-center text-xs text-slate-500">
        <p>← Vorige | → / Spatie Volgende | R Reset Alles | F Fullscreen</p>
      </div>
    </div>
  </div>
</template>

