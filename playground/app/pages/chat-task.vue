<script setup lang="ts">
import type { ChatTaskStep } from 'nuxt-agent-ui'

const tasks = [{
  id: 'look',
  text: ['Looking at the routes', 'Looked at the routes'],
  steps: [
    ['Listing app/pages', 'Listed app/pages'],
    ['Reading nuxt.config.ts', 'Read nuxt.config.ts'],
    ['Reading public/robots.txt', 'Read public/robots.txt']
  ]
}, {
  id: 'write',
  text: ['Writing the sitemap', 'Wrote the sitemap'],
  steps: [
    ['Creating server/routes/sitemap.xml.ts', 'Created server/routes/sitemap.xml.ts'],
    ['Editing public/robots.txt', 'Edited public/robots.txt']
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

const runningTask = taskAt(tasks[1]!, 1)

const failedSteps: ChatTaskStep[] = [
  { text: 'Created server/routes/sitemap.xml.ts' },
  { text: 'Could not edit public/robots.txt', status: 'error', suffix: 'no write access' }
]

const detailedSteps: ChatTaskStep[] = [
  { text: 'Listed app/pages', icon: 'i-lucide-search' },
  { text: 'Read the sitemap protocol', icon: 'i-lucide-file-text', to: 'https://www.sitemaps.org/protocol.html', target: '_blank' }
]
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatTask"
      description="The steps the agent takes, as it takes them."
      class="py-0 pb-6"
    />

    <div class="flex flex-col gap-10">
      <ExampleBlock title="Replay: a step every 0.9 seconds. The running task is open and closes when it is done, and the reply follows" :replaying="streaming" @replay="replay">
        <div class="flex max-w-sm flex-col gap-4 text-sm">
          <UChatMessage
            id="question"
            role="user"
            side="right"
            variant="soft"
            :parts="[]"
            content="Add a sitemap to the site."
          />
          <UChatTrace>
            <UChatTask
              v-for="(task, index) in streamed"
              :key="task.id"
              :text="task.text"
              :steps="task.steps"
              :streaming="streaming && index === streamed.length - 1"
            />
          </UChatTrace>
          <UChatMessage
            v-if="!streaming"
            id="reply"
            role="assistant"
            side="left"
            variant="naked"
            :parts="[]"
            content="The sitemap is served at /sitemap.xml with all 18 pages, and robots.txt points to it."
          />
        </div>
      </ExampleBlock>

      <ExampleBlock title="Running: the title is in the present tense">
        <UChatTrace class="max-w-sm">
          <UChatTask :text="runningTask.text" :steps="runningTask.steps" streaming />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Stopped: the running step shows as failed">
        <UChatTrace class="max-w-sm">
          <UChatTask :text="runningTask.text" :steps="runningTask.steps" default-open />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Failed step: the title says so">
        <UChatTrace class="max-w-sm">
          <UChatTask text="Could not write the sitemap" :steps="failedSteps" default-open />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Done, with step icons and a link">
        <UChatTrace class="max-w-sm">
          <UChatTask text="Looked at the routes" :steps="detailedSteps" default-open />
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
            text="Looked at the routes"
            icon="i-lucide-folder-search"
            chevron="leading"
            :steps="detailedSteps"
          />
        </UChatTrace>
      </ExampleBlock>
    </div>
  </div>
</template>
