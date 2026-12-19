<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import type { ChatChainOfThoughtStep, ChatPlanStep, ChatQuestionnaireAnswers, ChatQuestionnaireQuestion, ChatQueueItem, ChatSource, ChatTaskStep, ChatTestSuite } from 'nuxt-agent-ui'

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

// One more line of output for each step that is done
const output = computed(() => steps.value.filter(step => step.status === 'done').map(step => ` ✓ ${step.text}`).join('\n'))

// A confirmation waits for the reader, then follows the replay like the other examples
const approved = ref<boolean>()
const confirmation = computed(() => {
  if (approved.value === undefined) return { text: 'Run pnpm migrate?', description: 'The command runs in this project.' }
  if (!approved.value) return { text: 'Denied pnpm migrate' }

  return streaming.value ? { text: 'Running pnpm migrate', streaming: true } : { text: 'Ran pnpm migrate' }
})

function respond(value: boolean) {
  approved.value = value

  if (value) replay()
}

const questions: ChatQuestionnaireQuestion[] = [{
  name: 'scope',
  text: 'Which dialogs should I migrate?',
  options: ['Only this one', 'Every dialog in the app'],
  other: true
}, {
  name: 'checks',
  text: 'What should I run afterwards?',
  multiple: true,
  options: ['Type checker', 'Unit tests', 'Linter']
}]

// A chain lists the steps taken so far, and a step that is done opens onto its detail
const thoughts = computed<ChatChainOfThoughtStep[]>(() => taken.value.map(step => step.status === 'done' ? { ...step, content: `Done: ${step.text}` } : step))

// The command fails once the replay ends, and its line becomes a stack trace
const stack = `TypeError: Cannot read properties of undefined (reading 'email')
    at seedUsers (prisma/seed.ts:27:34)
    at main (prisma/seed.ts:51:9)
    at Module._compile (node:internal/modules/cjs/loader:1554:14)
    at Object.transformer (node_modules/tsx/dist/register.cjs:3:1104)`

// The results arrive when the replay ends, and the failure opens the run
const suites: ChatTestSuite[] = [{
  name: 'dialog.test.ts',
  tests: [
    { name: 'opens from the trigger', status: 'passed' },
    { name: 'closes on escape', status: 'failed', error: 'Expected the dialog to be closed\n\n  at Object.<anonymous> (src/dialog.test.ts:31:18)' },
    { name: 'traps the focus', status: 'skipped' }
  ]
}]

// The sources arrive one by one, and the repeated address is shown once
const cited: ChatSource[] = [
  { url: 'https://base-ui.com/react/components/dialog', title: 'Dialog' },
  { url: 'https://base-ui.com/react/overview/quick-start' },
  { url: 'https://base-ui.com/react/components/dialog', title: 'Dialog' },
  { url: 'https://www.radix-ui.com/primitives/docs/components/dialog', title: 'Radix Dialog' }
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
      <UChatQueue :items="todos" :streaming="streaming" />
    </UPageCard>

    <UPageCard title="ChatTerminal" variant="subtle">
      <UChatTrace>
        <UChatTerminal command="pnpm migrate" :output="output" :streaming="streaming" :exit-code="streaming ? undefined : 0" />
        <UChatTerminal command="pnpm lint" output="2 problems (2 errors, 0 warnings)" :exit-code="1" />
      </UChatTrace>
    </UPageCard>

    <UPageCard title="ChatSubagent" variant="subtle">
      <UChatTrace>
        <UChatSubagent
          :text="streaming ? 'Running the migration agent' : 'Ran the migration agent'"
          :loading="streaming"
          :streaming="streaming"
          model="anthropic/claude-sonnet-4.5"
          :tools="['runCommand']"
          prompt="Migrate the dialog to Base UI."
          :result="streaming ? undefined : 'The dialog now uses Base UI and the type checker passes.'"
        >
          <UChatTerminal command="pnpm migrate" :output="output" :streaming="streaming" :exit-code="streaming ? undefined : 0" />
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
        :questions="[{ name: 'start', text: 'Start the migration now?', options: ['Yes', 'After the release'] }]"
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
        <UChatTerminal v-if="streaming" command="pnpm prisma db seed" streaming />
        <UChatStackTrace v-else :stack="stack" :frame-to="frame => frame.file ? `#${frame.file}:${frame.line}` : undefined" />
      </UChatTrace>
    </UPageCard>

    <UPageCard title="ChatTestResults" variant="subtle">
      <UChatTrace>
        <UChatTestResults command="pnpm test dialog" :suites="streaming ? [] : suites" :streaming="streaming" />
      </UChatTrace>
    </UPageCard>

    <UPageCard title="ChatSources" variant="subtle">
      <UChatTrace>
        <UChatSources :sources="sources" />
      </UChatTrace>
    </UPageCard>

    <UPageCard title="ChatTask" variant="subtle">
      <UChatTrace>
        <UChatTask :text="streaming ? 'Migrating the dialog' : 'Migrated the dialog'" :steps="taken" :streaming="streaming" />
      </UChatTrace>
    </UPageCard>
  </div>
</template>
