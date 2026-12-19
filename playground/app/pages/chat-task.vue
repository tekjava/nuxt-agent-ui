<script setup lang="ts">
import type { ChatTaskStep } from 'nuxt-agent-ui'

const tasks = [{
  id: 'find',
  text: ['Finding the project files', 'Found the project files'],
  steps: [
    ['Searching for generateMetadata', 'Searched for generateMetadata'],
    ['Reading app/layout.tsx', 'Read app/layout.tsx'],
    ['Reading app/page.tsx', 'Read app/page.tsx']
  ]
}, {
  id: 'update',
  text: ['Updating the page metadata', 'Updated the page metadata'],
  steps: [
    ['Editing app/layout.tsx', 'Edited app/layout.tsx'],
    ['Editing app/page.tsx', 'Edited app/page.tsx']
  ]
}]

type Task = { id: string, text: string, steps: ChatTaskStep[] }

function taskAt(task: typeof tasks[number], done: number): Task {
  return {
    id: task.id,
    text: task.text[done < task.steps.length ? 0 : 1]!,
    steps: task.steps.slice(0, done + 1).map(([running, finished], index) => ({
      text: (index < done ? finished : running)!,
      status: index < done ? 'done' : 'running'
    }))
  }
}

const finished = tasks.map(task => taskAt(task, task.steps.length))

const streamed = ref<Task[]>(finished)
const streaming = ref(false)

let timer: ReturnType<typeof setInterval> | undefined

function replay() {
  clearInterval(timer)

  const frames = tasks.flatMap((task, taskIndex) => Array.from({ length: task.steps.length + 1 }, (_, done) => [
    ...finished.slice(0, taskIndex),
    taskAt(task, done)
  ]))

  let frame = 0
  streamed.value = frames[0]!
  streaming.value = true

  timer = setInterval(() => {
    frame++

    if (frame >= frames.length) {
      clearInterval(timer)
      streaming.value = false
      return
    }

    streamed.value = frames[frame]!
  }, 900)
}

onBeforeUnmount(() => clearInterval(timer))

const runningTask = taskAt(tasks[0]!, 1)

const failedSteps: ChatTaskStep[] = [
  { text: 'Edited app/layout.tsx' },
  { text: 'Failed to edit app/page.tsx', status: 'error', suffix: 'file is read only' }
]

const detailedSteps: ChatTaskStep[] = [
  { text: 'Searched for app/page.tsx', icon: 'i-lucide-search', suffix: '3 results' },
  { text: 'Read app/page.tsx', icon: 'i-lucide-file-text', to: 'https://github.com/vercel/next.js', target: '_blank' },
  { text: 'Read app/layout.tsx', icon: 'i-lucide-file-text' }
]
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatTask"
      description="The steps the agent takes, as it takes them. Both panels render the same markup, one forced light and one forced dark."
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
      <ExampleBlock title="Streaming: the running task is open and closes when it is done">
        <UChatTrace class="max-w-sm">
          <UChatTask
            v-for="(task, index) in streamed"
            :key="task.id"
            :text="task.text"
            :steps="task.steps"
            :streaming="streaming && index === streamed.length - 1"
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Running">
        <UChatTrace class="max-w-sm">
          <UChatTask :text="runningTask.text" :steps="runningTask.steps" streaming />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Stopped: the running step shows as failed">
        <UChatTrace class="max-w-sm">
          <UChatTask :text="runningTask.text" :steps="runningTask.steps" default-open />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Failed step">
        <UChatTrace class="max-w-sm">
          <UChatTask text="Failed to update the page metadata" :steps="failedSteps" default-open />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Done, with a suffix, step icons and a link">
        <UChatTrace class="max-w-sm">
          <UChatTask text="Found the project files" suffix="4s" :steps="detailedSteps" default-open />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="autoOpen off: stays closed while it runs">
        <UChatTrace class="max-w-sm">
          <UChatTask :text="runningTask.text" :steps="runningTask.steps" streaming :auto-open="false" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Custom icons and leading chevron">
        <UChatTrace class="max-w-sm">
          <UChatTask
            text="Found the project files"
            icon="i-lucide-folder-search"
            chevron="leading"
            :steps="detailedSteps"
          />
        </UChatTrace>
      </ExampleBlock>
    </ThemePanels>
  </div>
</template>
