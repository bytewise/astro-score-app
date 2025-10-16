<script setup lang="ts">
const currentYear = new Date().getFullYear();
</script>

<template>
  <footer class="container-max py-10 text-sm text-slate-500">
    &copy; ByteWise {{ currentYear }}
  </footer>
</template>
