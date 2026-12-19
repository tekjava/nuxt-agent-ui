<script setup lang="ts">
import type { PlanStep } from 'nuxt-agent-ui'

const titles = [
  'Install @base-ui/react',
  'Replace the Radix imports',
  'Rename asChild to render',
  'Run the type checker'
]

function stepsAt(current: number): PlanStep[] {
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

const darkModeSteps: PlanStep[] = [
  { title: 'Add a dark variant to the theme tokens', status: 'done' },
  { title: 'Read the theme from a cookie on the server', status: 'pending' },
  { title: 'Add a toggle to the settings page', status: 'pending' },
  { title: 'Check contrast on the charts', status: 'pending', description: '6 charts' }
]
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="Plan"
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
        <UTrace class="max-w-sm">
          <UPlan title="Plan: migrate to Base UI" :steps="steps" :streaming="streaming" />
        </UTrace>
      </ExampleBlock>

      <ExampleBlock title="In progress">
        <UTrace class="max-w-sm">
          <UPlan title="Plan: migrate to Base UI" :steps="stepsAt(2)" streaming />
        </UTrace>
      </ExampleBlock>

      <ExampleBlock title="Stopped: the running step shows as pending">
        <UTrace class="max-w-sm">
          <UPlan title="Plan: migrate to Base UI" :steps="stepsAt(2)" />
        </UTrace>
      </ExampleBlock>

      <ExampleBlock title="Details">
        <UTrace class="max-w-sm">
          <UPlan
            title="Plan: add dark mode"
            content="Store the theme in a cookie so the server renders the right one and the page does not flash on load."
            :steps="darkModeSteps"
          />
        </UTrace>
      </ExampleBlock>

      <ExampleBlock title="Closed by default">
        <UTrace class="max-w-sm">
          <UPlan title="Plan: migrate to Base UI" :steps="stepsAt(4)" :default-open="false" />
        </UTrace>
      </ExampleBlock>

      <ExampleBlock title="Custom icons and leading chevron">
        <UTrace class="max-w-sm">
          <UPlan
            title="Release checklist"
            icon="i-lucide-list-checks"
            done-icon="i-lucide-check"
            running-icon="i-lucide-play"
            pending-icon="i-lucide-minus"
            chevron="leading"
            :steps="stepsAt(1)"
            streaming
          />
        </UTrace>
      </ExampleBlock>

      <ExampleBlock title="Inside a turn">
        <UTrace class="max-w-sm">
          <UTraceLine title="Read components/ui/dialog.tsx" icon="i-lucide-file-text" />
          <UPlan title="Plan: migrate to Base UI" :steps="stepsAt(1)" streaming />
          <UTraceLine title="Ran pnpm add @base-ui/react" icon="i-lucide-terminal" description="3s" content="Done in 3.1s using pnpm v11.1.1" />
        </UTrace>
      </ExampleBlock>
    </ThemePanels>
  </div>
</template>
