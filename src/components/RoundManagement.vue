<script setup lang="ts">
import { ref, onMounted } from 'vue';

const newRoundName = ref('');
const newRoundMaxScore = ref();
const rounds = ref<Array<{ id: number; round_number: number; name: string; max_score: number }>>([]);
const loading = ref(false);
const editingRound = ref<{ id: number; name: string; max_score: number } | null>(null);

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

async function addRound() {
  if (!newRoundName.value.trim() || loading.value) return;
  
  loading.value = true;
  try {
    const response = await fetch('/api/rounds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        name: newRoundName.value.trim(),
        max_score: newRoundMaxScore.value 
      }),
    });
    
    if (response.ok) {
      newRoundName.value = '';
      newRoundMaxScore.value = undefined;
      await fetchRounds();
    }
  } catch (error) {
    console.error('Failed to add round:', error);
  } finally {
    loading.value = false;
  }
}

function startEditRound(id: number) {
  const round = rounds.value.find(r => r.id === id);
  if (round) {
    editingRound.value = { id: round.id, name: round.name, max_score: round.max_score };
  }
}

function cancelEditRound() {
  editingRound.value = null;
}

async function saveEditRound() {
  if (!editingRound.value || loading.value) return;

  loading.value = true;
  try {
    const response = await fetch('/api/rounds', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingRound.value),
    });

    if (response.ok) {
      await fetchRounds();
      editingRound.value = null;
    }
  } catch (error) {
    console.error('Failed to update round:', error);
  } finally {
    loading.value = false;
  }
}

async function removeRound(id: number) {
  if (!confirm('Weet je zeker dat je deze ronde wilt verwijderen?')) return;
  
  try {
    const response = await fetch(`/api/rounds?id=${id}`, { method: 'DELETE' });
    if (response.ok) {
      await fetchRounds();
    }
  } catch (error) {
    console.error('Failed to delete round:', error);
  }
}

onMounted(() => {
  fetchRounds();
});
</script>

<template>
  <div class="rounded-xl border border-slate-800 bg-slate-900/50 backdrop-blur p-6">
    <h2 class="text-lg font-semibold mb-4">Rondes beheren</h2>

    <form class="space-y-3" @submit.prevent="addRound">
      <input
        v-model="newRoundName"
        type="text"
        placeholder="Rondenaam (bijv. Muziek, Film, Sport)"
        class="w-full rounded-md bg-slate-800/80 border border-slate-700 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500"
      />
      <div class="flex gap-3">
        <input
          v-model.number="newRoundMaxScore"
          type="number"
          min="1"
          step="1"
          placeholder="Max score"
          class="flex-1 rounded-md bg-slate-800/80 border border-slate-700 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500"
        />
        <button
          type="submit"
          class="rounded-md bg-sky-600 hover:bg-sky-500 px-4 py-2 font-medium whitespace-nowrap"
        >
          Voeg toe
        </button>
      </div>
    </form>

    <div class="mt-6">
      <h3 class="text-sm text-slate-400 mb-2">Alle rondes</h3>
      <ul class="divide-y divide-slate-800">
        <li v-for="r in rounds" :key="r.id" class="py-3">
          <div v-if="editingRound?.id === r.id" class="space-y-3">
            <input
              v-model="editingRound.name"
              type="text"
              class="w-full rounded-md bg-slate-800/80 border border-slate-700 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500"
              placeholder="Rondenaam"
            />
            <div class="flex gap-2">
              <input
                v-model.number="editingRound.max_score"
                type="number"
                min="1"
                step="1"
                class="flex-1 rounded-md bg-slate-800/80 border border-slate-700 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500"
                placeholder="Max score"
              />
              <button @click="saveEditRound" class="text-xs px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500">Opslaan</button>
              <button @click="cancelEditRound" class="text-xs px-3 py-1 rounded bg-slate-700 hover:bg-slate-600">Annuleer</button>
            </div>
          </div>
          <div v-else class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <span class="font-mono text-slate-400 text-sm">Ronde {{ r.round_number }}</span>
              <span class="font-medium">{{ r.name }}</span>
              <span class="text-xs text-slate-500">(max: {{ r.max_score }})</span>
            </div>
            <div class="flex gap-2">
              <button @click="startEditRound(r.id)" class="text-xs px-3 py-1 rounded bg-slate-800 hover:bg-slate-700">Bewerk</button>
              <button @click="removeRound(r.id)" class="text-xs px-3 py-1 rounded bg-rose-600/80 hover:bg-rose-600">Verwijder</button>
            </div>
          </div>
        </li>
      </ul>
      <p v-if="rounds.length === 0" class="text-sm text-slate-500 italic py-3">
        Nog geen rondes toegevoegd
      </p>
    </div>
  </div>
</template>
