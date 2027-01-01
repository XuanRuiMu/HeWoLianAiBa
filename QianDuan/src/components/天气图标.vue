<template>
  <CloudRain
    v-if="yuShui"
    :size="18"
    :stroke-width="1.8"
    stroke="currentColor"
    aria-hidden="true"
  />
  <CloudSun
    v-else
    :size="18"
    :stroke-width="1.8"
    stroke="currentColor"
    aria-hidden="true"
  />
</template>

<script setup lang="ts">
import { CloudRain, CloudSun } from '@lucide/vue'

defineProps<{ yuShui: boolean }>()
</script>
