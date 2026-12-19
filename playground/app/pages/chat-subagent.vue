<script setup lang="ts">
import type { ChatTraceItem } from 'nuxt-agent-ui'

const steps = [{
  command: 'grep -rn cacheKey scripts',
  output: 'scripts/optimize-images.ts:14:  const cacheKey = process.env.COMMIT_SHA'
}, {
  command: 'sed -n 13,15p scripts/optimize-images.ts',
  output: 'const cacheDir = ".nuxt/cache/images"\nconst cacheKey = process.env.COMMIT_SHA\nconst cached = await restoreCache(cacheDir, cacheKey)'
}, {
  command: 'ls public/images | wc -l',
  output: '1240'
}]

const prompt = 'Find out why image optimization reruns on every deploy.'
const report = 'The cache is keyed on the commit SHA, so every deploy misses it and optimizes all 1,240 images again.'

// How many commands have finished. The next one is running until the subagent reports
const done = ref(steps.length)
const streaming = ref(false)
const started = computed(() => steps.slice(0, streaming.value ? done.value + 1 : done.value))

let timer: ReturnType<typeof setInterval> | undefined

function replay() {
  clearInterval(timer)
  done.value = 0
  streaming.value = true

  timer = setInterval(() => {
    done.value++

    if (done.value >= steps.length) {
      clearInterval(timer)
      streaming.value = false
    }
  }, 1000)
}

onBeforeUnmount(() => clearInterval(timer))

// Items are for tool calls other than commands. Commands go in the default slot as terminals
const items: ChatTraceItem[] = [
  { text: 'Searched for cacheKey', icon: 'i-lucide-search', suffix: '3 results' },
  { text: 'Read scripts/optimize-images.ts', icon: 'i-lucide-file-text', suffix: '86 lines' },
  { text: 'Fetched the build cache docs', icon: 'i-lucide-globe', to: 'https://nuxt.com/docs', target: '_blank' }
]

const notedItems: ChatTraceItem[] = [
  { ...items[0]!, content: 'Three matches in two files, all in scripts.' },
  { ...items[1]!, content: 'The cache key is read from COMMIT_SHA on line 14.' },
  items[2]!
]
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatSubagent"
      description="A subagent run, with its tool calls and result. Both panels render the same markup, one forced light and one forced dark."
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
      <ExampleBlock title="Streaming, with terminals in the default slot">
        <UChatTrace class="max-w-sm">
          <UChatSubagent
            :text="streaming ? 'Running the research agent' : 'Ran the research agent'"
            :loading="streaming"
            :streaming="streaming"
            :result="streaming ? undefined : report"
          >
            <UChatTerminal
              v-for="(step, index) in started"
              :key="step.command"
              :command="step.command"
              :output="index < done ? step.output : undefined"
              :streaming="streaming && index === done"
              :exit-code="index < done ? 0 : undefined"
            />
          </UChatSubagent>
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Done, from items: search, read and fetch calls">
        <UChatTrace class="max-w-sm">
          <UChatSubagent text="Ran the research agent" :items="items" :result="report" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Running">
        <UChatTrace class="max-w-sm">
          <UChatSubagent text="Running the research agent" loading streaming>
            <UChatTerminal :command="steps[0]!.command" :output="steps[0]!.output" :exit-code="0" />
            <UChatTerminal :command="steps[1]!.command" streaming />
          </UChatSubagent>
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Started, nothing to show yet">
        <UChatTrace class="max-w-sm">
          <UChatSubagent text="Running the research agent" loading streaming />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Details: model, tools, prompt and duration">
        <UChatTrace class="max-w-sm">
          <UChatSubagent
            text="Ran the research agent"
            suffix="48s"
            model="anthropic/claude-sonnet-4.5"
            :tools="['runCommand']"
            :prompt="prompt"
            :items="items"
            result="The cache is keyed on the commit SHA."
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Failed">
        <UChatTrace class="max-w-sm">
          <UChatSubagent
            text="Failed to run the research agent"
            error
            :items="[items[0]!, { text: 'Failed to read scripts/optimize-images.ts', icon: 'i-lucide-file-text', error: true }]"
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Closed by default, custom icon, slots">
        <UChatTrace class="max-w-sm">
          <UChatSubagent
            text="Ran the research agent"
            icon="i-lucide-bot"
            chevron="leading"
            :default-open="false"
            :items="notedItems"
          >
            <template #prompt>
              <span class="text-default">Task.</span> {{ prompt }}
            </template>
            <template #content="{ item, index }">
              <span class="text-dimmed">Call {{ index + 1 }}.</span> {{ item.content }}
            </template>
            <template #result>
              <span class="text-default">{{ report }}</span>
            </template>
          </UChatSubagent>
        </UChatTrace>
      </ExampleBlock>
    </ThemePanels>
  </div>
</template>
