<script setup lang="ts">
import type { ChatPlanStep } from '../../../src/runtime/components/ChatPlan.vue'

const steps: ChatPlanStep[] = [
  { text: 'Install the package', status: 'done' },
  { text: 'Replace the imports', status: 'running' },
  { text: 'Run the type checker', status: 'pending' }
]
</script>

<template>
  <UChatTrace>
    <UChatTraceLine text="Searched for useChat" icon="i-lucide-search" suffix="8 results" />
    <UChatPlan text="Plan: migrate the dialog" :steps="steps" streaming />
  </UChatTrace>
</template>
