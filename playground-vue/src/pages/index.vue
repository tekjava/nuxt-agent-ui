<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import type { ChatPlanStep } from 'nuxt-agent-ui'

const titles = [
  'Install @base-ui/react',
  'Replace the Radix imports',
  'Rename asChild to render',
  'Run the type checker'
]

const current = ref(titles.length)
const streaming = ref(false)

const steps = computed<ChatPlanStep[]>(() => titles.map((text, index) => ({
  text,
  status: index < current.value ? 'done' : index === current.value ? 'running' : 'pending'
})))

let timer: ReturnType<typeof setInterval> | undefined

function replay() {
  clearInterval(timer)
  current.value = 0
  streaming.value = true

  timer = setInterval(() => {
    current.value++

    if (current.value >= titles.length) {
      clearInterval(timer)
      streaming.value = false
    }
  }, 1200)
}

onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <div class="flex flex-col gap-8">
    <UPageHeader
      title="Vue without Nuxt"
      description="A plain Vue and Vite app using @nuxt/ui/vite and nuxt-agent-ui/vite."
    />

    <UPageCard title="ChatTrace" variant="subtle">
      <UChatTrace>
        <UChatTraceLine text="Searched for useChat" icon="i-lucide-search" suffix="8 results" />
        <UChatTraceLine text="Ran pnpm --version" icon="i-lucide-terminal">11.1.1</UChatTraceLine>
        <UChatTraceLine text="Running pnpm build" icon="i-lucide-terminal" loading streaming />
        <UChatTraceLine text="Failed to run pnpm lint" error />
        <UChatTraceLine text="Run pnpm test" icon="i-lucide-circle" pending />
        <UChatTraceLine text="Read the pnpm docs" icon="i-lucide-globe" to="https://pnpm.io" target="_blank" />
      </UChatTrace>
    </UPageCard>

    <UPageCard title="ChatPlan" variant="subtle">
      <UChatTrace>
        <UChatPlan text="Plan: migrate the dialog" :steps="steps" :streaming="streaming" />
      </UChatTrace>

      <div>
        <UButton
          label="Replay"
          icon="i-lucide-rotate-ccw"
          color="neutral"
          variant="outline"
          :disabled="streaming"
          @click="replay"
        />
      </div>
    </UPageCard>
  </div>
</template>
