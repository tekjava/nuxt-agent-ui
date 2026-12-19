<script setup lang="ts">
import type { ChatChainOfThoughtStep } from 'nuxt-agent-ui'

const results = [
  { title: 'Image component', url: 'https://nextjs.org/docs/app/api-reference/components/image' },
  { title: 'Troubleshooting a build', url: 'https://vercel.com/docs/deployments/troubleshoot-a-build' }
]
const files = ['next.config.ts', 'scripts/optimize-images.ts']

// One tool call per step: what it says while it runs, once it is done, and what it found
const calls = [
  { id: 'log', text: ['Reading the build log for dpl_8Kx2', 'Read the build log for dpl_8Kx2'], content: 'install    41s\ncompile    38s\nimages   3m 52s', defaultOpen: true },
  { id: 'web', text: ['Searching the web for next.js image cache key', 'Searched the web for next.js image cache key'], content: 'results', suffix: `${results.length} results` },
  { id: 'code', text: ['Searching the code for cacheKey', 'Searched the code for cacheKey'], content: 'files', suffix: `${files.length} files` }
]

const reply = 'Image optimization takes almost four minutes because its cache key includes the commit hash. Key it on the image directory instead.'

function stepsAt(done: number, runningStep = true): ChatChainOfThoughtStep[] {
  return calls.slice(0, runningStep ? done + 1 : done).map((call, index) => index < done
    ? { text: call.text[1]!, status: 'done', content: call.content, suffix: call.suffix, defaultOpen: call.defaultOpen }
    : { text: call.text[0]!, status: 'running' })
}

const finished = stepsAt(calls.length, false)

const steps = ref<ChatChainOfThoughtStep[]>(finished)
const text = ref(reply)
const busy = ref(false)

// The chain runs until the reply starts
const streaming = computed(() => busy.value && !text.value)

let timer: ReturnType<typeof setInterval> | undefined

function replay() {
  clearInterval(timer)

  let frame = 0

  steps.value = stepsAt(0)
  text.value = ''
  busy.value = true

  timer = setInterval(() => {
    frame++

    if (frame < calls.length) {
      steps.value = stepsAt(frame)
    } else if (frame === calls.length) {
      steps.value = finished
      text.value = reply
    } else {
      clearInterval(timer)
      busy.value = false
    }
  }, 1100)
}

onBeforeUnmount(() => clearInterval(timer))

const runningSteps = stepsAt(1)

const failedSteps: ChatChainOfThoughtStep[] = [
  { text: 'Read the build log for dpl_8Kx2' },
  { text: 'Failed to search the web for next.js image cache key', status: 'error', content: 'The search timed out after 30 seconds.' },
  { text: 'Searched the code for cacheKey', suffix: '2 files' }
]

const linkSteps: ChatChainOfThoughtStep[] = [
  { text: 'Searched the web for next.js image cache key', icon: 'i-lucide-search', suffix: '2 results' },
  { text: 'Read the Image component docs', icon: 'i-lucide-globe', to: 'https://nextjs.org/docs/app/api-reference/components/image', target: '_blank' }
]
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatChainOfThought"
      description="A summary that opens into the steps the agent took before it answered. Both panels render the same markup, one forced light and one forced dark."
      class="py-0 pb-6"
    >
      <template #links>
        <UButton
          label="Replay"
          icon="i-lucide-rotate-ccw"
          color="neutral"
          variant="subtle"
          :disabled="busy"
          @click="replay"
        />
      </template>
    </UPageHeader>

    <ThemePanels>
      <ExampleBlock title="Streaming: open while the steps run, closed once the reply starts">
        <div class="flex max-w-sm flex-col gap-4 text-sm">
          <UChatTrace>
            <UChatChainOfThought :steps="steps" :streaming="streaming">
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
                    variant="subtle"
                    class="font-mono"
                  />
                </div>
                <template v-else>
                  {{ step.content }}
                </template>
              </template>
            </UChatChainOfThought>
          </UChatTrace>
          <p v-if="text">
            {{ text }}
          </p>
        </div>
      </ExampleBlock>

      <ExampleBlock title="Running" static="the state is fixed, the lines still open and close">
        <UChatTrace class="max-w-sm">
          <UChatChainOfThought :steps="runningSteps" streaming />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Stopped: the running step shows as failed" static="the state is fixed, the lines still open and close">
        <UChatTrace class="max-w-sm">
          <UChatChainOfThought :steps="runningSteps" default-open />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Failed step: counted in the title, with its reason inside">
        <UChatTrace class="max-w-sm">
          <UChatChainOfThought :steps="failedSteps" default-open />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Done, with a suffix, step icons and a link">
        <UChatTrace class="max-w-sm">
          <UChatChainOfThought :steps="linkSteps" suffix="6s" default-open />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="One step: the title is in the singular">
        <UChatTrace class="max-w-sm">
          <UChatChainOfThought :steps="failedSteps.slice(0, 1)" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="The words of the source: custom labels">
        <UChatTrace class="max-w-sm">
          <UChatChainOfThought
            :steps="failedSteps"
            done-label="Researched in {count} step | Researched in {count} steps"
            failed-label="Researched in {count} steps, {failed} failed"
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="autoOpen off: stays closed while it runs" static="the state is fixed, the lines still open and close">
        <UChatTrace class="max-w-sm">
          <UChatChainOfThought :steps="runningSteps" streaming :auto-open="false" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Custom icon and leading chevron">
        <UChatTrace class="max-w-sm">
          <UChatChainOfThought :steps="finished" icon="i-lucide-brain" chevron="leading" />
        </UChatTrace>
      </ExampleBlock>
    </ThemePanels>
  </div>
</template>
