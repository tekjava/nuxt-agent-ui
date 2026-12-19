<script setup lang="ts">
import type { ChatQuestionnaireAnswers, ChatQuestionnaireQuestion } from 'nuxt-agent-ui'

const approach: ChatQuestionnaireQuestion = {
  name: 'approach',
  text: 'How should I approach this refactor?',
  description: 'Choose a strategy or write a more specific instruction.',
  options: ['Make the smallest safe change', 'Refactor one module at a time', 'Replace the implementation'],
  other: true
}

const context: ChatQuestionnaireQuestion = {
  name: 'context',
  text: 'What should I read first?',
  description: 'Select all that apply.',
  multiple: true,
  options: [
    { label: 'Relevant source files', value: 'source' },
    { label: 'Existing tests', value: 'tests', description: 'The specs next to each component.' },
    { label: 'Architecture docs', value: 'docs' }
  ]
}

const timing: ChatQuestionnaireQuestion = {
  name: 'timing',
  text: 'When should the work begin?',
  options: ['Start now', 'Next cycle', 'Add it to the backlog']
}

const questions = [approach, context]

// Replay: the questions stream in, the script answers, and the form locks. The same for the buttons
type Scripted = { questions: ChatQuestionnaireQuestion[], answers: ChatQuestionnaireAnswers, loading: boolean, answered: boolean }

const formAnswers: ChatQuestionnaireAnswers = { approach: 'Refactor one module at a time', context: ['source', 'tests'] }
const buttonAnswers: ChatQuestionnaireAnswers = { timing: 'Next cycle' }

const form = reactive<Scripted>({ questions, answers: formAnswers, loading: false, answered: true })
const buttons = reactive<Scripted>({ questions: [timing], answers: buttonAnswers, loading: false, answered: true })
const replaying = ref(false)

let timers: ReturnType<typeof setTimeout>[] = []

function replay() {
  timers.forEach(clearTimeout)
  replaying.value = true

  Object.assign(form, { questions: [], answers: {}, loading: true, answered: false })
  Object.assign(buttons, { questions: [], answers: {}, loading: true, answered: false })

  const steps: [number, () => void][] = [
    [500, () => {
      form.questions = [approach]
      buttons.questions = [timing]
    }],
    [1000, () => {
      form.questions = questions
    }],
    [1400, () => {
      form.loading = false
      buttons.loading = false
    }],
    [2400, () => {
      form.answers = { approach: 'Refactor one module at a time' }
    }],
    [3000, () => {
      form.answers = { ...form.answers, context: ['source'] }
    }],
    [3400, () => {
      form.answers = formAnswers
    }],
    [4200, () => {
      form.answered = true
      buttons.answers = buttonAnswers
      buttons.answered = true
      replaying.value = false
    }]
  ]

  timers = steps.map(([delay, run]) => setTimeout(run, delay))
}

// Try it: the reader answers
const live = reactive({ answers: {} as ChatQuestionnaireAnswers, answered: false, dismissed: false })
const liveButtons = reactive({ answers: {} as ChatQuestionnaireAnswers, answered: false })

// One example that the reader answers: what it holds and what it sent
function example() {
  return reactive({ answers: {} as ChatQuestionnaireAnswers, answered: false, dismissed: false, sent: undefined as ChatQuestionnaireAnswers | undefined })
}

type Example = ReturnType<typeof example>

function send(target: Example, answers: ChatQuestionnaireAnswers) {
  target.sent = answers
  target.answered = true
}

const optional = example()

function reset() {
  Object.assign(optional, example())

  Object.assign(live, { answers: {}, answered: false, dismissed: false })
  Object.assign(liveButtons, { answers: {}, answered: false })
}

onBeforeUnmount(() => timers.forEach(clearTimeout))
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatQuestionnaire"
      description="Questions with options, answered once and then locked. Both panels render the same markup, one forced light and one forced dark."
      class="py-0 pb-6"
    >
      <template #links>
        <UButton
          label="Replay"
          icon="i-lucide-rotate-ccw"
          color="neutral"
          variant="subtle"
          :disabled="replaying"
          @click="replay"
        />
      </template>
    </UPageHeader>

    <ThemePanels>
      <ExampleBlock title="Replay: the questions stream in, are answered, and lock with the answers marked">
        <UChatQuestionnaire
          :questions="form.questions"
          :model-value="form.answers"
          :loading="form.loading"
          :answered="form.answered"
          class="max-w-sm"
        />
      </ExampleBlock>

      <ExampleBlock title="Replay, buttons: one single choice question, answered with one click">
        <UChatQuestionnaire
          variant="buttons"
          :questions="buttons.questions"
          :model-value="buttons.answers"
          :loading="buttons.loading"
          :answered="buttons.answered"
          class="max-w-sm"
        />
      </ExampleBlock>

      <ExampleBlock title="Try it: single choice, multiple choice and a free text option">
        <UChatQuestionnaire
          v-model="live.answers"
          :questions="questions"
          :answered="live.answered"
          :dismissed="live.dismissed"
          dismissible
          class="max-w-sm"
          @submit="live.answered = true"
          @dismiss="live.dismissed = true"
        />
        <pre class="text-xs text-muted">{{ live.dismissed ? '{ dismissed: true }' : live.answers }}</pre>
      </ExampleBlock>

      <ExampleBlock title="Try it, buttons: the click is the answer">
        <UChatQuestionnaire
          v-model="liveButtons.answers"
          variant="buttons"
          :questions="[timing]"
          :answered="liveButtons.answered"
          class="max-w-sm"
          @submit="liveButtons.answered = true"
        />
        <UButton
          label="Reset both"
          size="xs"
          color="neutral"
          variant="subtle"
          class="self-start"
          @click="reset"
        />
      </ExampleBlock>

      <ExampleBlock title="Answered with a typed answer, restored from the stored answers alone">
        <UChatQuestionnaire :questions="[approach]" :model-value="{ approach: 'Ask me before touching each file' }" answered class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="Skipped">
        <UChatQuestionnaire :questions="[timing]" dismissed class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="The answer could not be sent">
        <UChatQuestionnaire :questions="[timing]" :model-value="{ timing: 'Start now' }" error class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="An optional question, custom labels and the actions slot">
        <UChatQuestionnaire
          v-model="optional.answers"
          :questions="[{ ...timing, required: false, description: 'Optional: send with nothing chosen for an empty answer.' }]"
          :answered="optional.answered"
          submit-label="Send answer"
          class="max-w-sm"
          @submit="send(optional, $event)"
        />
        <pre v-if="optional.sent" class="text-xs text-muted">submit: {{ optional.sent }}</pre>
        <UChatQuestionnaire :questions="[timing]" class="max-w-sm">
          <template #actions="{ submit, dismiss, valid }">
            <UButton size="xs" color="neutral" variant="ghost" label="Not now" @click="dismiss" />
            <UButton size="xs" label="Send" icon="i-lucide-send" :disabled="!valid" @click="submit" />
          </template>
        </UChatQuestionnaire>
      </ExampleBlock>

      <ExampleBlock title="Disabled">
        <UChatQuestionnaire :questions="[timing]" disabled dismissible class="max-w-sm" />
      </ExampleBlock>
    </ThemePanels>
  </div>
</template>
