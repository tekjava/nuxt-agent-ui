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

// One questionnaire, as an AI SDK tool part would carry it: the questions, then the output
function example(questions: ChatQuestionnaireQuestion[]) {
  return reactive({
    questions,
    answers: {} as ChatQuestionnaireAnswers,
    loading: false,
    answered: false,
    dismissed: false,
    sent: undefined as string | undefined
  })
}

type Example = ReturnType<typeof example>

function send(target: Example, answers: ChatQuestionnaireAnswers) {
  target.answers = answers
  target.answered = true
  target.sent = JSON.stringify({ answers })
}

function dismiss(target: Example) {
  target.dismissed = true
  target.sent = JSON.stringify({ dismissed: true })
}

// What binds an example to the component: its state in, the reader's answer out
function bind(target: Example) {
  return {
    'questions': target.questions,
    'modelValue': target.answers,
    'loading': target.loading,
    'answered': target.answered,
    'dismissed': target.dismissed,
    'onUpdate:modelValue': (answers: ChatQuestionnaireAnswers) => {
      target.answers = answers
    },
    'onSubmit': (answers: ChatQuestionnaireAnswers) => send(target, answers),
    'onDismiss': () => dismiss(target)
  }
}

const all = [approach, context]

const scripted = { form: example(all), buttons: example([timing]) }
const examples = {
  form: example(all),
  buttons: example([timing]),
  optional: example([{ ...timing, required: false, description: 'Optional: send with nothing chosen for an empty answer.' }]),
  slot: example([timing]),
  retry: example([timing])
}

const formAnswers: ChatQuestionnaireAnswers = { approach: 'Refactor one module at a time', context: ['source', 'tests'] }
const buttonAnswers: ChatQuestionnaireAnswers = { timing: 'Next cycle' }

send(scripted.form, formAnswers)
send(scripted.buttons, buttonAnswers)

// The failed example: the first answer is lost, and Try again asks anew
const failed = ref(true)
examples.retry.answers = { timing: 'Start now' }

function retry() {
  failed.value = false
  Object.assign(examples.retry, example([timing]))
}

const replaying = ref(false)

let timers: ReturnType<typeof setTimeout>[] = []

// Replay: the questions stream in and the script answers, unless the reader answered first
function replay() {
  timers.forEach(clearTimeout)
  replaying.value = true

  Object.assign(scripted.form, example([]), { loading: true })
  Object.assign(scripted.buttons, example([]), { loading: true })

  const { form, buttons } = scripted
  const unless = (target: Example, run: () => void) => () => {
    if (!target.answered && !target.dismissed) run()
  }

  const steps: [number, () => void][] = [
    [500, () => {
      form.questions = [approach]
      buttons.questions = [timing]
    }],
    [1000, () => {
      form.questions = all
    }],
    [1400, () => {
      form.loading = false
      buttons.loading = false
    }],
    [2600, unless(form, () => {
      form.answers = { approach: 'Refactor one module at a time' }
    })],
    [3200, unless(form, () => {
      form.answers = { ...form.answers, context: ['source'] }
    })],
    [3600, unless(form, () => {
      form.answers = formAnswers
    })],
    [4400, () => {
      unless(form, () => send(form, formAnswers))()
      unless(buttons, () => send(buttons, buttonAnswers))()
      replaying.value = false
    }]
  ]

  timers = steps.map(([delay, run]) => setTimeout(run, delay))
}

function reset() {
  for (const target of Object.values(examples)) {
    Object.assign(target, example(target.questions))
  }

  failed.value = true
  examples.retry.answers = { timing: 'Start now' }
}

const isAnswered = computed(() => !failed.value || Object.values(examples).some(target => target.answered || target.dismissed))

onBeforeUnmount(() => timers.forEach(clearTimeout))
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatQuestionnaire"
      description="Questions with options, answered once and then locked. Both panels render the same markup, one forced light and one forced dark. Every example answers to its controls unless it says it is static."
      class="py-0 pb-6"
    >
      <template #links>
        <UButton
          label="Reset answers"
          color="neutral"
          variant="subtle"
          :disabled="!isAnswered"
          @click="reset"
        />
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
      <ExampleBlock title="Replay: the questions stream in, are answered, and lock with the answers marked. Answer first if you are faster">
        <UChatQuestionnaire v-bind="bind(scripted.form)" class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="Replay, buttons: one single choice question, answered with one click">
        <UChatQuestionnaire variant="buttons" v-bind="bind(scripted.buttons)" class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="Try it: single choice, multiple choice, a free text option and Skip">
        <UChatQuestionnaire v-bind="bind(examples.form)" dismissible class="max-w-sm" />
        <pre class="text-xs text-muted">{{ examples.form.sent ?? examples.form.answers }}</pre>
      </ExampleBlock>

      <ExampleBlock title="Try it, buttons: the click is the answer">
        <UChatQuestionnaire variant="buttons" v-bind="bind(examples.buttons)" dismissible class="max-w-sm" />
        <pre v-if="examples.buttons.sent" class="text-xs text-muted">{{ examples.buttons.sent }}</pre>
      </ExampleBlock>

      <ExampleBlock title="An optional question and a custom submit label">
        <UChatQuestionnaire v-bind="bind(examples.optional)" submit-label="Send answer" class="max-w-sm" />
        <pre v-if="examples.optional.sent" class="text-xs text-muted">{{ examples.optional.sent }}</pre>
      </ExampleBlock>

      <ExampleBlock title="Actions slot, with submit, dismiss and valid from the slot props">
        <UChatQuestionnaire v-bind="bind(examples.slot)" class="max-w-sm">
          <template #actions="{ submit, dismiss: skip, valid }">
            <UButton
              size="xs"
              color="neutral"
              variant="ghost"
              label="Not now"
              @click="skip"
            />
            <UButton
              size="xs"
              label="Send"
              icon="i-lucide-send"
              :disabled="!valid"
              @click="submit"
            />
          </template>
        </UChatQuestionnaire>
        <pre v-if="examples.slot.sent" class="text-xs text-muted">{{ examples.slot.sent }}</pre>
      </ExampleBlock>

      <ExampleBlock title="The answer could not be sent: locked, until the app asks again">
        <UChatQuestionnaire v-bind="bind(examples.retry)" :error="failed" class="max-w-sm" />
        <UButton
          v-if="failed"
          label="Try again"
          size="xs"
          color="neutral"
          variant="subtle"
          class="self-start"
          @click="retry"
        />
        <pre v-else-if="examples.retry.sent" class="text-xs text-muted">{{ examples.retry.sent }}</pre>
      </ExampleBlock>

      <ExampleBlock title="Answered with a typed answer, restored from the stored answers alone" static="already answered">
        <UChatQuestionnaire :questions="[approach]" :model-value="{ approach: 'Ask me before touching each file' }" answered class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="Skipped" static="already skipped">
        <UChatQuestionnaire :questions="[timing]" dismissed class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="Disabled" static="the controls and the buttons are disabled">
        <UChatQuestionnaire :questions="[timing]" disabled dismissible class="max-w-sm" />
      </ExampleBlock>
    </ThemePanels>
  </div>
</template>
