<script setup lang="ts">
import { ref, onMounted } from 'vue';

const currentPath = ref('');

onMounted(() => {
  currentPath.value = window.location.pathname;
});

function isActive(path: string): boolean {
  return currentPath.value === path;
}
</script>

<template>
  <nav class="flex gap-1">
    <a 
      href="/" 
      :class="[
        'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
        isActive('/') 
          ? 'bg-sky-600 text-white' 
          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
      ]"
    >
      Dashboard
    </a>
    <a 
      href="/manage-teams" 
      :class="[
        'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
        isActive('/manage-teams') 
          ? 'bg-sky-600 text-white' 
          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
      ]"
    >
      Teams
    </a>
    <a 
      href="/manage-rounds" 
      :class="[
        'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
        isActive('/manage-rounds') 
          ? 'bg-sky-600 text-white' 
          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
      ]"
    >
      Rondes
    </a>
    <a 
      href="/rounds" 
      :class="[
        'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
        isActive('/rounds') 
          ? 'bg-sky-600 text-white' 
          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
      ]"
    >
      Scores
    </a>
    <a 
      href="/leaderboard" 
      :class="[
        'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
        currentPath.startsWith('/leaderboard')
          ? 'bg-sky-600 text-white' 
          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
      ]"
    >
      Leaderboard
    </a>
  </nav>
</template>
