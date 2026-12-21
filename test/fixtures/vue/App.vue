<script setup lang="ts">
import type { ChatPlanStep } from '../../../src/runtime/components/ChatPlan.vue'

const steps: ChatPlanStep[] = [
  { text: 'Install the package', status: 'done' },
  { text: 'Replace the imports', status: 'running' },
  { text: 'Redirect the old addresses', status: 'pending' }
]
</script>

<template>
  <UChatTrace>
    <UChatTraceLine text="Searched for useChat" icon="i-lucide-search" suffix="8 results" />
    <UChatPlan text="Move the blog to the CMS" :steps="steps" streaming />
  </UChatTrace>
</template>
