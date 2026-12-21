<script setup lang="ts">
import type { ChatPlanStep } from 'nuxt-agent-ui'

const titles = [
  'Model the post type in the CMS',
  'Import the Markdown posts',
  'Point the blog pages at the CMS',
  'Redirect the old addresses'
]

function stepsAt(current: number): ChatPlanStep[] {
  return titles.map((text, index) => ({
    text,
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

const failedSteps: ChatPlanStep[] = [
  { text: 'Model the post type in the CMS', status: 'done' },
  { text: 'Import the Markdown posts', status: 'done' },
  { text: 'Point the blog pages at the CMS', status: 'done' },
  { text: 'Redirect the old addresses', status: 'error', suffix: '5 not found' }
]

const feedSteps: ChatPlanStep[] = [
  { text: 'Add a route that lists the posts', status: 'done' },
  { text: 'Write the title, date and summary of each post', status: 'pending' },
  { text: 'Link the feed from the head of every page', status: 'pending' },
  { text: 'Open the feed in a reader', status: 'pending' }
]
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatPlan"
      description="The steps the agent plans to take, and how far it has got."
      class="py-0 pb-6"
    />

    <div class="flex flex-col gap-10">
      <ExampleBlock title="Replay: the plan streams in, one step every 1.2 seconds, and the reply follows" :replaying="streaming" @replay="replay">
        <div class="flex max-w-sm flex-col gap-4 text-sm">
          <UChatMessage
            id="question"
            role="user"
            side="right"
            variant="soft"
            :parts="[]"
            content="Move the blog from Markdown files to the CMS."
          />
          <UChatTrace>
            <UChatPlan text="Plan: move the blog to the CMS" :steps="steps" :streaming="streaming" />
          </UChatTrace>
          <UChatMessage
            v-if="!streaming"
            id="reply"
            role="assistant"
            side="left"
            variant="naked"
            :parts="[]"
            content="All 42 posts are in the CMS, and each old address redirects to its new one."
          />
        </div>
      </ExampleBlock>

      <ExampleBlock title="Running: two steps done, the third in progress">
        <UChatTrace class="max-w-sm">
          <UChatPlan text="Plan: move the blog to the CMS" :steps="stepsAt(2)" streaming />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Stopped: the running step shows as pending">
        <UChatTrace class="max-w-sm">
          <UChatPlan text="Plan: move the blog to the CMS" :steps="stepsAt(2)" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Failed step">
        <UChatTrace class="max-w-sm">
          <UChatPlan text="Plan: move the blog to the CMS" :steps="failedSteps" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Details: a description above the steps">
        <UChatTrace class="max-w-sm">
          <UChatPlan
            text="Plan: add an RSS feed"
            content="Build the feed with the site, so a reader gets new posts without any work on the server for each request."
            :steps="feedSteps"
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Closed by default">
        <UChatTrace class="max-w-sm">
          <UChatPlan text="Plan: move the blog to the CMS" :steps="stepsAt(4)" :default-open="false" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Custom icons and leading chevron">
        <UChatTrace class="max-w-sm">
          <UChatPlan
            text="Plan: move the blog to the CMS"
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
          <UChatTraceLine text="Read content/blog/first-post.md" icon="i-lucide-file-text" />
          <UChatPlan text="Plan: move the blog to the CMS" :steps="stepsAt(1)" streaming />
          <UChatTraceLine text="Ran pnpm run import:posts" icon="i-lucide-terminal" />
        </UChatTrace>
      </ExampleBlock>
    </div>
  </div>
</template>
