<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import type { ChatPlanStep, ChatQueueItem, ChatTaskStep } from 'nuxt-agent-ui'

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

const todos = computed<ChatQueueItem[]>(() => steps.value.map(({ text, status }) => ({ text, status: status === 'error' ? 'pending' : status })))

// A task only lists the steps taken so far
const taken = computed<ChatTaskStep[]>(() => steps.value.filter(step => step.status !== 'pending').map(({ text, status }) => ({ text, status: status === 'running' ? 'running' : 'done' })))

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
      description="A plain Vue and Vite app using @nuxt/ui/vite and nuxt-agent-ui/vite. Replay runs the streaming examples."
    >
      <template #links>
        <UButton
          label="Replay"
          icon="i-lucide-rotate-ccw"
          color="neutral"
          variant="subtle"
          :disabled="streaming"
          @click="replay"
        />
      </template>
    </UPageHeader>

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
    </UPageCard>

    <UPageCard title="ChatQueue" variant="subtle">
      <UChatQueue :items="todos" :streaming="streaming" default-open />
    </UPageCard>

    <UPageCard title="ChatTask" variant="subtle">
      <UChatTrace>
        <UChatTask :text="streaming ? 'Migrating the dialog' : 'Migrated the dialog'" :steps="taken" :streaming="streaming" />
      </UChatTrace>
    </UPageCard>
  </div>
</template>
