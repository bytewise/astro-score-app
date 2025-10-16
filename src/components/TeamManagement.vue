<script setup lang="ts">
import { ref, onMounted, computed, nextTick } from 'vue';

const newTeamName = ref('');
const searchQuery = ref('');
const teams = ref<Array<{ id: number; name: string; has_paid: number; display_order: number }>>([]);

const loading = ref(false);
const editingTeam = ref<{ id: number; name: string; has_paid: number } | null>(null);
const editingNumber = ref<{ id: number; display_order: number } | null>(null);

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

async function addTeam() {
  if (!newTeamName.value.trim() || loading.value) return;

  loading.value = true;
  try {
    const response = await fetch('/api/teams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newTeamName.value.trim() }),
    });

    if (response.ok) {
      newTeamName.value = '';
      await fetchTeams();
    }
  } catch (error) {
    console.error('Failed to add team:', error);
  } finally {
    loading.value = false;
  }
}

function startEditTeam(id: number) {
  const team = teams.value.find(t => t.id === id);
  if (team) {
    editingTeam.value = { id: team.id, name: team.name, has_paid: team.has_paid };
  }
}

async function togglePayment(id: number) {
  const team = teams.value.find(t => t.id === id);
  if (!team) return;

  try {
    const newPaymentStatus = !team.has_paid;
    console.log(`Toggling payment for team ${id}: ${team.has_paid} -> ${newPaymentStatus}`);

    const response = await fetch('/api/teams', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: id,
        has_paid: newPaymentStatus
      }),
    });

    if (response.ok) {
      const result = await response.json();
      console.log('Payment update result:', result);
      await fetchTeams();
      window.dispatchEvent(new CustomEvent('teams-updated'));
    } else {
      const error = await response.text();
      console.error('Failed to update payment status:', error);
    }
  } catch (error) {
    console.error('Failed to update payment status:', error);
  }
}

async function moveTeamUp(id: number) {
  const currentIndex = teams.value.findIndex(t => t.id === id);
  if (currentIndex <= 0) return; // Already at top

  await reorderTeamsByDisplayOrder(getReorderedTeamIds(id, 'up'));
}

async function moveTeamDown(id: number) {
  const currentIndex = teams.value.findIndex(t => t.id === id);
  if (currentIndex >= teams.value.length - 1) return; // Already at bottom

  await reorderTeamsByDisplayOrder(getReorderedTeamIds(id, 'down'));
}

function getReorderedTeamIds(movingTeamId: number, direction: 'up' | 'down'): number[] {
  const teamIds = [...teams.value.map(t => t.id)];
  const currentIndex = teamIds.indexOf(movingTeamId);
  if (direction === 'up' && currentIndex > 0) {
    // Swap with previous team
    [teamIds[currentIndex - 1], teamIds[currentIndex]] = [teamIds[currentIndex], teamIds[currentIndex - 1]];
  } else if (direction === 'down' && currentIndex < teamIds.length - 1) {
    // Swap with next team
    [teamIds[currentIndex], teamIds[currentIndex + 1]] = [teamIds[currentIndex + 1], teamIds[currentIndex]];
  }

  return teamIds;
}

async function reorderTeamsByDisplayOrder(teamOrder: number[]) {
  if (loading.value) return;

  loading.value = true;
  try {
    const response = await fetch('/api/teams', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reorder-display-order', teamOrder }),
    });

    if (response.ok) {
      await fetchTeams();
      window.dispatchEvent(new CustomEvent('teams-updated'));
    } else {
      const error = await response.text();
      console.error('Failed to reorder teams:', error);
      alert('Er is een fout opgetreden bij het rangschikken van teams.');
    }
  } catch (error) {
    console.error('Failed to reorder teams:', error);
    alert('Er is een fout opgetreden bij het rangschikken van teams.');
  } finally {
    loading.value = false;
  }
}

function startEditNumber(id: number) {
  const team = teams.value.find(t => t.id === id);
  if (team) {
    editingNumber.value = { id: team.id, display_order: team.display_order };
  }
}

function cancelNumberEdit() {
  editingNumber.value = null;
}

const draggingTeam = ref<number | null>(null);

function onDragStart(event: DragEvent, teamId: number) {
  draggingTeam.value = teamId;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', teamId.toString());
  }
}

function onDragOver(event: DragEvent) {
  event.preventDefault();
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move';
  }
}

async function onDrop(event: DragEvent, targetTeamId: number) {
  event.preventDefault();

  if (!draggingTeam.value || draggingTeam.value === targetTeamId) {
    draggingTeam.value = null;
    return;
  }

  const sourceIndex = teams.value.findIndex(t => t.id === draggingTeam.value);
  const targetIndex = teams.value.findIndex(t => t.id === targetTeamId);

  if (sourceIndex === -1 || targetIndex === -1) {
    draggingTeam.value = null;
    return;
  }

  // Create new team order array
  const newTeams = [...teams.value];
  const [movedTeam] = newTeams.splice(sourceIndex, 1);
  newTeams.splice(targetIndex, 0, movedTeam);

  // Update display_order values
  const teamOrder = newTeams.map((team, index) => team.id);

  try {
    const response = await fetch('/api/teams', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reorder-display-order', teamOrder }),
    });

    if (response.ok) {
      await fetchTeams();
      window.dispatchEvent(new CustomEvent('teams-updated'));
    }
  } catch (error) {
    console.error('Failed to reorder teams:', error);
  }

  draggingTeam.value = null;
}

function onDragEnd() {
  draggingTeam.value = null;
}

async function saveNumber() {
  if (!editingNumber.value) return;

  try {
    const response = await fetch('/api/teams', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: editingNumber.value.id,
        display_order: editingNumber.value.display_order
      }),
    });

    if (response.ok) {
      await fetchTeams();
      editingNumber.value = null;
      window.dispatchEvent(new CustomEvent('teams-updated'));
    }
  } catch (error) {
    console.error('Failed to update team number:', error);
  }
}

function cancelEdit() {
  editingTeam.value = null;
}

async function saveTeam() {
  if (!editingTeam.value || !editingTeam.value.name.trim()) return;

  try {
    const response = await fetch('/api/teams', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: editingTeam.value.id,
        name: editingTeam.value.name.trim()
      }),
    });

    if (response.ok) {
      await fetchTeams();
      editingTeam.value = null;
      window.dispatchEvent(new CustomEvent('teams-updated'));
    }
  } catch (error) {
    console.error('Failed to update team:', error);
  }
}

const sortedTeams = computed(() =>
  [...teams.value].sort((a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name))
);

const filteredTeams = computed(() => {
  if (!searchQuery.value.trim()) {
    return sortedTeams.value;
  }

  const query = searchQuery.value.toLowerCase().trim();
  return sortedTeams.value.filter(team =>
    team.name.toLowerCase().includes(query)
  );
});

onMounted(() => {
  fetchTeams();
});

async function removeTeam(id: number) {
  if (!confirm('Weet je zeker dat je dit team wilt verwijderen?')) return;

  try {
    const response = await fetch(`/api/teams?id=${id}`, { method: 'DELETE' });
    if (response.ok) {
      await fetchTeams();
    }
  } catch (error) {
    console.error('Failed to delete team:', error);
  }
}
</script>

<template>
  <div class="rounded-xl border border-slate-800 bg-slate-900/50 backdrop-blur p-6">

    <form class="flex gap-3" @submit.prevent="addTeam">
      <input
        v-model="newTeamName"
        type="text"
        placeholder="Teamnaam"
        class="flex-1 rounded-md bg-slate-800/80 border border-slate-700 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500"
      />
      <button
        type="submit"
        class="rounded-md bg-sky-600 hover:bg-sky-500 px-4 py-2 font-medium"
      >
        Voeg toe
      </button>
    </form>

    <div class="mt-6">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-sm text-slate-400">Alle teams</h3>
        <div class="flex items-center gap-3">
          <div class="relative">
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Zoek teams..."
              class="w-64 rounded-md bg-slate-800/80 border border-slate-700 px-3 py-2 pl-9 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <svg class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
            </svg>
          </div>
        </div>
      </div>

      <!-- Table Header -->
      <div class="grid grid-cols-10 gap-4 pb-3 border-b border-slate-800 text-sm text-slate-400">
        <div class="col-span-1 flex items-center gap-2">
          #
        </div>
        <div class="col-span-5 flex items-center gap-2">
          Team
        </div>
        <div class="col-span-2 text-center">Betaald</div>
        <div class="col-span-2 text-right">Acties</div>
      </div>

      <!-- Table Body -->
      <div class="divide-y divide-slate-800">
        <div v-if="filteredTeams.length === 0" class="py-8 text-center text-slate-400">
          <div v-if="searchQuery.trim()">
            Geen teams gevonden voor "{{ searchQuery }}"
          </div>
          <div v-else>
            Nog geen teams toegevoegd
          </div>
        </div>

        <div v-for="t in filteredTeams" :key="t.id" class="py-4">
          <div
            class="grid grid-cols-10 gap-4 items-center"
            :class="{ 'opacity-50': draggingTeam === t.id }"
            draggable="true"
            @dragstart="onDragStart($event, t.id)"
            @dragover="onDragOver($event)"
            @drop="onDrop($event, t.id)"
            @dragend="onDragEnd"
          >
            <div class="col-span-1">
              <div v-if="editingNumber && editingNumber.id === t.id" class="flex gap-1">
                <input
                  v-model.number="editingNumber.display_order"
                  type="number"
                  min="1"
                  :max="teams.length"
                  class="w-12 rounded-md bg-slate-800/80 border border-slate-700 px-2 py-1 text-sm text-center focus:outline-none focus:ring-2 focus:ring-sky-500"
                  @keyup.enter="saveNumber"
                  @keyup.escape="cancelNumberEdit"
                />
                <button
                  @click="saveNumber"
                  class="text-xs px-1 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white"
                  title="Opslaan"
                >
                  ✓
                </button>
                <button
                  @click="cancelNumberEdit"
                  class="text-xs px-1 py-1 rounded bg-slate-600 hover:bg-slate-500 text-white"
                  title="Annuleren"
                >
                  ✕
                </button>
              </div>
              <div v-else class="text-slate-300 font-mono text-sm">
                {{ t.display_order }}
              </div>
            </div>
            <div class="col-span-5 font-medium">
              <div v-if="editingTeam && editingTeam.id === t.id" class="flex gap-2">
                <input
                  v-model="editingTeam.name"
                  type="text"
                  class="flex-1 rounded-md bg-slate-800/80 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  @keyup.enter="saveTeam"
                  @keyup.escape="cancelEdit"
                />
                <button
                  @click="saveTeam"
                  class="text-xs px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white"
                  title="Opslaan"
                >
                  ✓
                </button>
                <button
                  @click="cancelEdit"
                  class="text-xs px-2 py-1 rounded bg-slate-600 hover:bg-slate-500 text-white"
                  title="Annuleren"
                >
                  ✕
                </button>
              </div>
              <div v-else>
                {{ t.name }}
              </div>
            </div>

            <div class="col-span-2 flex justify-center">
              <button
                @click="togglePayment(t.id)"
                :class="[
                  'w-12 h-6 rounded-full transition-all duration-200 relative',
                  t.has_paid ? 'bg-emerald-600' : 'bg-slate-600'
                ]"
              >
                <div
                  :class="[
                    'w-4 h-4 bg-white rounded-full transition-transform duration-200 absolute top-1',
                    t.has_paid ? 'translate-x-7' : 'translate-x-1'
                  ]"
                ></div>
              </button>
            </div>

            <div class="col-span-2 flex gap-2 justify-end">
              <button
                v-if="!editingTeam || editingTeam.id !== t.id"
                @click="startEditTeam(t.id)"
                class="text-xs px-3 py-1 rounded bg-slate-800 hover:bg-slate-700"
              >
                Bewerk
              </button>
              <button
                v-if="!editingNumber || editingNumber.id !== t.id"
                @click="startEditNumber(t.id)"
                class="text-xs px-3 py-1 rounded bg-blue-800 hover:bg-blue-700"
              >
                Nummer
              </button>
              <button
                @click="removeTeam(t.id)"
                class="text-xs px-3 py-1 rounded bg-rose-600/80 hover:bg-rose-600"
              >
                Verwijder
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
