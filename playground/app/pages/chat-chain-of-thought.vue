<script setup lang="ts">
import type { ChatChainOfThoughtStep } from 'nuxt-agent-ui'

const results = [
  { title: 'EXPLAIN', url: 'https://www.postgresql.org/docs/current/sql-explain.html' },
  { title: 'Indexes on expressions', url: 'https://www.postgresql.org/docs/current/indexes-expressional.html' }
]
const files = ['server/api/search.get.ts', 'server/db/schema.ts']

// One tool call per step: what it says while it runs, once it is done, and what it found
const calls = [
  { id: 'log', text: ['Reading the slow query log', 'Read the slow query log'], content: 'GET /api/search   1840ms\n  read the term      2ms\n  select notes    1831ms', defaultOpen: true },
  { id: 'web', text: ['Searching the web for postgres index on lower', 'Searched the web for postgres index on lower'], content: 'results' },
  { id: 'code', text: ['Searching the code for ilike', 'Searched the code for ilike'], content: 'files' }
]

// The summary in words that fit this chain
const labels = {
  runningLabel: 'Looking into it',
  doneLabel: 'Looked into it in {count} step | Looked into it in {count} steps',
  failedLabel: 'Looked into it in {count} step, {failed} failed | Looked into it in {count} steps, {failed} failed'
}

const reply = 'The search takes 1.8 seconds because it matches titles with ilike, which reads every row. With an index on the lowercased title, the database looks the term up.'

function stepsAt(done: number, runningStep = true): ChatChainOfThoughtStep[] {
  return calls.slice(0, runningStep ? done + 1 : done).map((call, index) => index < done
    ? { text: call.text[1]!, status: 'done', content: call.content, defaultOpen: call.defaultOpen }
    : { text: call.text[0]!, status: 'running' })
}

const finished = stepsAt(calls.length, false)

const steps = ref<ChatChainOfThoughtStep[]>(finished)
const streaming = ref(false)

let timer: ReturnType<typeof setInterval> | undefined

function replay() {
  clearInterval(timer)

  let frame = 0

  steps.value = stepsAt(0)
  streaming.value = true

  timer = setInterval(() => {
    frame++

    if (frame < calls.length) {
      steps.value = stepsAt(frame)
    } else {
      steps.value = finished
      clearInterval(timer)
      streaming.value = false
    }
  }, 900)
}

onBeforeUnmount(() => clearInterval(timer))

const runningSteps = stepsAt(1)

const failedSteps: ChatChainOfThoughtStep[] = [
  { text: 'Read the slow query log' },
  { text: 'Could not search the web for postgres index on lower', status: 'error', content: 'The search tool gave no answer within 30 seconds.' },
  { text: 'Searched the code for ilike' }
]

const linkSteps: ChatChainOfThoughtStep[] = [
  { text: 'Searched the web for postgres index on lower', icon: 'i-lucide-search' },
  { text: 'Indexes on expressions', icon: 'i-lucide-globe', to: 'https://www.postgresql.org/docs/current/indexes-expressional.html', target: '_blank' }
]
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatChainOfThought"
      description="A summary that opens into the steps the agent took before it answered."
      class="py-0 pb-6"
    />

    <div class="flex flex-col gap-10">
      <ExampleBlock title="Replay: a step every 0.9 seconds. Open while the steps run and closed once they are done, and the reply follows" :replaying="streaming" @replay="replay">
        <div class="flex max-w-sm flex-col gap-4 text-sm">
          <UChatMessage
            id="question"
            role="user"
            side="right"
            variant="soft"
            :parts="[]"
            content="Why is the search so slow?"
          />
          <UChatTrace>
            <UChatChainOfThought :steps="steps" :streaming="streaming" v-bind="labels">
              <template #content="{ step }">
                <UChatTrace v-if="step.content === 'results'">
                  <UChatTraceLine
                    v-for="result in results"
                    :key="result.url"
                    :text="result.title"
                    icon="i-lucide-globe"
                    :to="result.url"
                    target="_blank"
                  />
                </UChatTrace>
                <div v-else-if="step.content === 'files'" class="flex flex-wrap gap-1.5">
                  <UBadge
                    v-for="file in files"
                    :key="file"
                    :label="file"
                    color="neutral"
                    variant="soft"
                    class="font-mono"
                  />
                </div>
                <template v-else>
                  {{ step.content }}
                </template>
              </template>
            </UChatChainOfThought>
          </UChatTrace>
          <UChatMessage
            v-if="!streaming"
            id="reply"
            role="assistant"
            side="left"
            variant="naked"
            :parts="[]"
            :content="reply"
          />
        </div>
      </ExampleBlock>

      <ExampleBlock title="Running" static="the state is fixed, the lines still open and close">
        <UChatTrace class="max-w-sm">
          <UChatChainOfThought :steps="runningSteps" streaming v-bind="labels" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Stopped: the running step shows as failed" static="the state is fixed, the lines still open and close">
        <UChatTrace class="max-w-sm">
          <UChatChainOfThought :steps="runningSteps" default-open v-bind="labels" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Failed step: counted in the title, with its reason inside">
        <UChatTrace class="max-w-sm">
          <UChatChainOfThought :steps="failedSteps" default-open v-bind="labels" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Done, with step icons and a link">
        <UChatTrace class="max-w-sm">
          <UChatChainOfThought :steps="linkSteps" default-open v-bind="labels" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="One step: the title is in the singular">
        <UChatTrace class="max-w-sm">
          <UChatChainOfThought :steps="failedSteps.slice(0, 1)" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="The default labels: Working, then Finished">
        <UChatTrace class="max-w-sm">
          <UChatChainOfThought :steps="runningSteps" streaming :auto-open="false" />
          <UChatChainOfThought :steps="finished" />
          <UChatChainOfThought :steps="failedSteps" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="autoOpen off: stays closed while it runs" static="the state is fixed, the lines still open and close">
        <UChatTrace class="max-w-sm">
          <UChatChainOfThought :steps="runningSteps" streaming :auto-open="false" v-bind="labels" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Custom icon and leading chevron">
        <UChatTrace class="max-w-sm">
          <UChatChainOfThought :steps="finished" icon="i-lucide-brain" chevron="leading" v-bind="labels" />
        </UChatTrace>
      </ExampleBlock>
    </div>
  </div>
</template>
