<template>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M7 15a4 4 0 0 1 .6-7.96A5.5 5.5 0 0 1 18.3 9.5 3.5 3.5 0 0 1 18 16H7Z" />
    <path v-if="yuShui" d="M8 19l-1 2M12 19l-1 2M16 19l-1 2" />
  </svg>
</template>

<script setup lang="ts">
defineProps<{ yuShui: boolean }>()
</script>
