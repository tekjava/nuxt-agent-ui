<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import type { ChatChainOfThoughtStep, ChatPlanStep, ChatQuestionnaireAnswers, ChatQuestionnaireQuestion, ChatQueueItem, ChatSource, ChatTaskStep, ChatTestSuite } from 'nuxt-agent-ui'

const titles = [
  'Add the dark color tokens',
  'Read the saved theme on load',
  'Add the theme switch to the header',
  'Check the contrast of each page'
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

// One more line of output for each step that is done
const output = computed(() => steps.value.filter(step => step.status === 'done').map(step => ` ✓ ${step.text}`).join('\n'))

// A confirmation waits for the reader, then follows the replay like the other examples
const approved = ref<boolean>()
const confirmation = computed(() => {
  if (approved.value === undefined) return { text: 'Run pnpm theme:build?', description: 'This writes the color tokens to the CSS file.' }
  if (!approved.value) return { text: 'Denied pnpm theme:build' }

  return streaming.value ? { text: 'Running pnpm theme:build', streaming: true } : { text: 'Ran pnpm theme:build' }
})

function respond(value: boolean) {
  approved.value = value

  if (value) replay()
}

const questions: ChatQuestionnaireQuestion[] = [{
  name: 'default',
  text: 'Which theme does a new visitor get?',
  options: ['The one their system uses', 'Always light'],
  other: true
}, {
  name: 'pages',
  text: 'Which pages get the switch?',
  multiple: true,
  options: ['The app', 'The docs', 'The sign in page']
}]

// A chain lists the steps taken so far, and a step that is done opens onto its detail
const thoughts = computed<ChatChainOfThoughtStep[]>(() => taken.value.map(step => step.status === 'done' ? { ...step, content: `Done: ${step.text}` } : step))

// The command fails once the replay ends, and its line becomes a stack trace
const stack = `RangeError: The contrast of "muted" on "background" is 3.1, below 4.5
    at assertContrast (scripts/contrast.ts:22:11)
    at checkTheme (scripts/contrast.ts:40:5)
    at ModuleJob.run (node:internal/modules/esm/module_job:271:25)
    at process.processTicksAndRejections (node:internal/process/task_queues:105:5)`

// The results arrive when the replay ends, and the failure opens the run
const suites: ChatTestSuite[] = [{
  name: 'theme.spec.ts',
  tests: [
    { name: 'follows the system theme at first', status: 'passed' },
    { name: 'keeps the chosen theme after a reload', status: 'failed', error: 'expected \'light\' to be \'dark\'\n\n  at test/theme.spec.ts:28:16' },
    { name: 'changes with the keyboard shortcut', status: 'skipped' }
  ]
}]

// The sources arrive one by one, and the repeated address is shown once
const cited: ChatSource[] = [
  { url: 'https://ui.nuxt.com/docs/getting-started/theme/design-system', title: 'Design system' },
  { url: 'https://tailwindcss.com/docs/dark-mode' },
  { url: 'https://ui.nuxt.com/docs/getting-started/theme/design-system', title: 'Design system' },
  { url: 'https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html', title: 'Contrast (Minimum)' }
]
const sources = computed(() => cited.slice(0, current.value))

const answers = ref<ChatQuestionnaireAnswers>({})
const answered = ref(false)
const choice = ref<ChatQuestionnaireAnswers>({})
const chosen = ref(false)

function askAgain() {
  answers.value = {}
  answered.value = false
  choice.value = {}
  chosen.value = false
}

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
      description="The components in a Vue app built with Vite and no Nuxt, through the @nuxt/ui/vite and nuxt-agent-ui/vite plugins. Replay streams the examples again."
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
        <UChatTraceLine text="Searched for useColorMode" icon="i-lucide-search" suffix="5 matches" />
        <UChatTraceLine text="Ran git branch --show-current" icon="i-lucide-terminal">feat/dark-theme</UChatTraceLine>
        <UChatTraceLine text="Running pnpm build" icon="i-lucide-terminal" loading streaming />
        <UChatTraceLine text="Could not run pnpm lint" error />
        <UChatTraceLine text="Run pnpm test" icon="i-lucide-circle" pending />
        <UChatTraceLine text="Read the dark mode guide" icon="i-lucide-globe" to="https://tailwindcss.com/docs/dark-mode" target="_blank" />
      </UChatTrace>
    </UPageCard>

    <UPageCard title="ChatPlan" variant="subtle">
      <UChatTrace>
        <UChatPlan text="Plan for the dark theme" :steps="steps" :streaming="streaming" />
      </UChatTrace>
    </UPageCard>

    <UPageCard title="ChatQueue" variant="subtle">
      <UChatQueue :items="todos" :streaming="streaming" />
    </UPageCard>

    <UPageCard title="ChatTerminal" variant="subtle">
      <UChatTrace>
        <UChatTerminal command="pnpm theme:build" :output="output" :streaming="streaming" :exit-code="streaming ? undefined : 0" />
        <UChatTerminal command="pnpm lint" output="✖ 1 problem (1 error, 0 warnings)" :exit-code="1" />
      </UChatTrace>
    </UPageCard>

    <UPageCard title="ChatSubagent" variant="subtle">
      <UChatTrace>
        <UChatSubagent
          :text="streaming ? 'Running the theme builder' : 'Ran the theme builder'"
          :loading="streaming"
          :streaming="streaming"
          model="anthropic/claude-haiku-5-5"
          :tools="['shell']"
          prompt="Build the dark color tokens and report what changed."
          :result="streaming ? undefined : 'The dark tokens are in main.css, and every page reads them.'"
        >
          <UChatTerminal command="pnpm theme:build" :output="output" :streaming="streaming" :exit-code="streaming ? undefined : 0" />
        </UChatSubagent>
      </UChatTrace>
    </UPageCard>

    <UPageCard title="ChatConfirmation" variant="subtle">
      <UChatTrace>
        <UChatConfirmation icon="i-lucide-terminal" :approved="approved" v-bind="confirmation" @respond="respond" />
      </UChatTrace>
      <UButton
        label="Ask again"
        size="xs"
        color="neutral"
        variant="subtle"
        class="self-start"
        :disabled="approved === undefined || streaming"
        @click="approved = undefined"
      />
    </UPageCard>

    <UPageCard title="ChatQuestionnaire" variant="subtle">
      <UChatQuestionnaire v-model="answers" :questions="questions" :answered="answered" @submit="answered = true" />
      <UChatQuestionnaire
        v-model="choice"
        variant="buttons"
        :questions="[{ name: 'start', text: 'Turn the dark theme on for everyone?', options: ['Yes, today', 'Only for the team'] }]"
        :answered="chosen"
        @submit="chosen = true"
      />
      <UButton
        label="Ask again"
        size="xs"
        color="neutral"
        variant="subtle"
        class="self-start"
        :disabled="!answered && !chosen"
        @click="askAgain"
      />
    </UPageCard>

    <UPageCard title="ChatChainOfThought" variant="subtle">
      <UChatTrace>
        <UChatChainOfThought :steps="thoughts" :streaming="streaming" />
      </UChatTrace>
    </UPageCard>

    <UPageCard title="ChatStackTrace" variant="subtle">
      <UChatTrace>
        <UChatTerminal v-if="streaming" command="pnpm theme:contrast" streaming />
        <UChatStackTrace v-else :stack="stack" :frame-to="frame => frame.file ? `#${frame.file}:${frame.line}` : undefined" />
      </UChatTrace>
    </UPageCard>

    <UPageCard title="ChatTestResults" variant="subtle">
      <UChatTrace>
        <UChatTestResults command="pnpm test theme" :suites="streaming ? [] : suites" :streaming="streaming" />
      </UChatTrace>
    </UPageCard>

    <UPageCard title="ChatSources" variant="subtle">
      <UChatTrace>
        <UChatSources :sources="sources" />
      </UChatTrace>
    </UPageCard>

    <UPageCard title="ChatTask" variant="subtle">
      <UChatTrace>
        <UChatTask :text="streaming ? 'Adding the dark theme' : 'Added the dark theme'" :steps="taken" :streaming="streaming" />
      </UChatTrace>
    </UPageCard>
  </div>
</template>
