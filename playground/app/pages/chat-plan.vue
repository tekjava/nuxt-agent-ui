<script setup lang="ts">
import type { ChatPlanStep } from 'nuxt-agent-ui'

const titles = [
  'Install @base-ui/react',
  'Replace the Radix imports',
  'Rename asChild to render',
  'Run the type checker'
]

function stepsAt(current: number): ChatPlanStep[] {
  return titles.map((title, index) => ({
    title,
    status: index < current ? 'done' : index === current ? 'running' : 'pending'
  }))
}

const current = ref(titles.length)
const streaming = ref(false)
const steps = computed(() => stepsAt(current.value))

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

const darkModeSteps: ChatPlanStep[] = [
  { title: 'Add a dark variant to the theme tokens', status: 'done' },
  { title: 'Read the theme from a cookie on the server', status: 'pending' },
  { title: 'Add a toggle to the settings page', status: 'pending' },
  { title: 'Check contrast on the charts', status: 'pending', description: '6 charts' }
]
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatPlan"
      description="The steps the agent plans to take, and how far it has got. Both panels render the same markup, one forced light and one forced dark."
      class="py-0 pb-6"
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

    <ThemePanels>
      <ExampleBlock title="Streaming">
        <UChatTrace class="max-w-sm">
          <UChatPlan title="Plan: migrate to Base UI" :steps="steps" :streaming="streaming" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="In progress">
        <UChatTrace class="max-w-sm">
          <UChatPlan title="Plan: migrate to Base UI" :steps="stepsAt(2)" streaming />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Stopped: the running step shows as pending">
        <UChatTrace class="max-w-sm">
          <UChatPlan title="Plan: migrate to Base UI" :steps="stepsAt(2)" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Details">
        <UChatTrace class="max-w-sm">
          <UChatPlan
            title="Plan: add dark mode"
            content="Store the theme in a cookie so the server renders the right one and the page does not flash on load."
            :steps="darkModeSteps"
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Closed by default">
        <UChatTrace class="max-w-sm">
          <UChatPlan title="Plan: migrate to Base UI" :steps="stepsAt(4)" :default-open="false" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Custom icons and leading chevron">
        <UChatTrace class="max-w-sm">
          <UChatPlan
            title="Release checklist"
            icon="i-lucide-list-checks"
            done-icon="i-lucide-check"
            running-icon="i-lucide-play"
            pending-icon="i-lucide-minus"
            chevron="leading"
            :steps="stepsAt(1)"
            streaming
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Inside a turn">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine title="Read components/ui/dialog.tsx" icon="i-lucide-file-text" />
          <UChatPlan title="Plan: migrate to Base UI" :steps="stepsAt(1)" streaming />
          <UChatTraceLine title="Ran pnpm add @base-ui/react" icon="i-lucide-terminal" description="3s" content="Done in 3.1s using pnpm v11.1.1" />
        </UChatTrace>
      </ExampleBlock>
    </ThemePanels>
  </div>
</template>
