<script setup lang="ts">
import type { ChatQuestionnaireAnswers, ChatQuestionnaireQuestion } from 'nuxt-agent-ui'

const headline: ChatQuestionnaireQuestion = {
  name: 'headline',
  text: 'Which change leads the release notes?',
  description: 'Pick one, or write your own.',
  options: [
    { label: 'Offline drafts', value: 'offline-drafts', description: 'Notes are saved on the device and sent when it is online again.' },
    { label: 'Shared folders', value: 'shared-folders', description: 'A folder can be opened to a whole team at once.' },
    { label: 'Faster search', value: 'faster-search', description: 'Results show while you type, also in long notes.' }
  ],
  other: true
}

const sections: ChatQuestionnaireQuestion = {
  name: 'sections',
  text: 'Which sections go in the notes?',
  description: 'Pick any number of them, or none.',
  multiple: true,
  required: false,
  options: [
    { label: 'Fixes', value: 'fixes' },
    { label: 'Breaking changes', value: 'breaking' },
    { label: 'Upgrade steps', value: 'upgrade' },
    { label: 'Thanks', value: 'thanks' }
  ]
}

const day: ChatQuestionnaireQuestion = {
  name: 'day',
  text: 'When does it ship?',
  description: 'The tag is created on the day you pick.',
  options: [
    { label: 'Today', value: 'today' },
    { label: 'On Monday', value: 'monday' },
    { label: 'After the next fix', value: 'after-fix' }
  ]
}

const version: ChatQuestionnaireQuestion = {
  name: 'version',
  text: 'Which version number does this release get?',
  description: 'Pick the kind of release, or type the number yourself.',
  options: [
    { label: 'A patch, 1.4.1', value: 'patch' },
    { label: 'A minor, 1.5.0', value: 'minor' },
    { label: 'A major, 2.0.0', value: 'major' }
  ],
  other: true
}

const rollout: ChatQuestionnaireQuestion[] = [{
  name: 'audience',
  text: 'Who gets the release first?',
  description: 'The others follow a day later.',
  options: [{ label: 'The team', value: 'team' }, { label: 'Beta testers', value: 'beta' }, { label: 'Everyone', value: 'everyone' }]
}, {
  name: 'holds',
  text: 'Does anything hold the release back?',
  description: 'Pick one if it applies, or leave it empty.',
  required: false,
  options: [
    { label: 'A review is still open', value: 'open-review' },
    { label: 'The docs are not updated', value: 'docs' },
    { label: 'A dependency is not out yet', value: 'dependency' }
  ],
  other: true
}, {
  name: 'announcement',
  text: 'Where is it announced?',
  description: 'The post links to the release notes.',
  options: [{ label: 'On the blog', value: 'blog' }, { label: 'In the newsletter', value: 'newsletter' }, { label: 'Blog and newsletter', value: 'both' }]
}]

const first: ChatQuestionnaireQuestion = {
  name: 'first',
  text: 'What comes first?',
  description: 'Press the key next to an option, or move with the arrow keys.',
  options: [
    { label: 'Write the release notes', value: 'notes' },
    { label: 'Run the checks', value: 'checks' },
    { label: 'Create the tag', value: 'tag' }
  ]
}

const checklist: ChatQuestionnaireQuestion[] = [{
  name: 'branch',
  text: 'Which branch is released?',
  description: 'The page keeps the name of the question that shows, and prints its title above.',
  options: [
    { label: 'main', value: 'main' },
    { label: 'The release branch', value: 'release' },
    { label: 'A fix branch', value: 'fix' }
  ]
}, {
  name: 'checks',
  text: 'Which checks run before the tag?',
  options: [
    { label: 'Lint and types', value: 'static' },
    { label: 'Lint, types and tests', value: 'tests' },
    { label: 'Everything, with the build', value: 'all' }
  ]
}, {
  name: 'after',
  text: 'What happens after the tag?',
  options: [
    { label: 'Nothing more', value: 'nothing' },
    { label: 'Publish the package', value: 'publish' },
    { label: 'Publish and deploy the docs', value: 'publish-docs' }
  ]
}]

const stages: Record<string, string> = { branch: 'Branch', checks: 'Checks', after: 'After the tag' }

const release = [headline, sections, day]

// One questionnaire, as an AI SDK tool part would carry it: the questions, then the output
function example(questions: ChatQuestionnaireQuestion[]) {
  return reactive({
    questions,
    answers: {} as ChatQuestionnaireAnswers,
    // The question that shows, for the examples that bind it with v-model:item
    item: questions[0]?.name,
    loading: false,
    answered: false,
    dismissed: false,
    sent: undefined as string | undefined,
    // Whether the reader clicked or pressed a key in it
    touched: false,
    // Counts the restarts: as the key of the component, a new one starts it again from its first question
    run: 0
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

const timers = new Map<Example, ReturnType<typeof setTimeout>[]>()

// The examples a replay is playing, until its script ends or the reader takes over
const playing = reactive(new Set<Example>())

function stop(target: Example) {
  timers.get(target)?.forEach(clearTimeout)
  timers.delete(target)
  playing.delete(target)
}

// An answer, a step, a click or a key in the questionnaire is the reader acting: from then on the script leaves it alone.
// The script writes to the example itself, so it never comes through here
function touch(target: Example) {
  if (target.loading) return

  target.touched = true
  stop(target)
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
      touch(target)
      target.answers = answers
    },
    'onUpdate:item': () => touch(target),
    'onSubmit': (answers: ChatQuestionnaireAnswers) => send(target, answers),
    'onDismiss': () => dismiss(target),
    // A press on Next or Submit with nothing chosen emits nothing, and a radio keeps its click to itself
    'onClick': () => touch(target),
    'onKeydown': () => touch(target)
  }
}

const scripted = { form: example(release), buttons: example([day]) }
const examples = {
  form: example(release),
  buttons: example([day]),
  required: example([version]),
  skip: example(rollout),
  controlled: example(checklist),
  shortcuts: example([first]),
  slot: example([day]),
  retry: example([day])
}

// What the script does in the form, one step at a time: choose, go on, choose
const formScript: Partial<Example>[] = [
  { answers: { headline: 'shared-folders' } },
  { item: 'sections' },
  { answers: { headline: 'shared-folders', sections: ['fixes'] } },
  { answers: { headline: 'shared-folders', sections: ['fixes', 'upgrade'] } },
  { item: 'day' },
  { answers: { headline: 'shared-folders', sections: ['fixes', 'upgrade'], day: 'monday' } }
]
const buttonsScript: Partial<Example>[] = [{ answers: { day: 'monday' } }]

send(scripted.form, formScript.at(-1)!.answers!)
send(scripted.buttons, buttonsScript.at(-1)!.answers!)

// Replay: the questions stream in, then the script answers and sends, unless the reader acts first
function replay(target: Example, questions: ChatQuestionnaireQuestion[], script: Partial<Example>[]) {
  stop(target)
  playing.add(target)
  Object.assign(target, example([]), { loading: true, run: target.run + 1 })

  const asked = 500 * questions.length + 400
  const steps: [number, () => void][] = [
    ...questions.map((_, index): [number, () => void] => [500 * (index + 1), () => {
      target.questions = questions.slice(0, index + 1)
    }]),
    [asked, () => {
      target.loading = false
    }],
    ...script.map((state, index): [number, () => void] => [asked + 1000 + 600 * index, () => {
      Object.assign(target, state)
    }]),
    [asked + 1200 + 600 * script.length, () => {
      send(target, target.answers)
      stop(target)
    }]
  ]

  timers.set(target, steps.map(([delay, run]) => setTimeout(run, delay)))
}

// Whether the example differs from how it started: a click, a key or an answer counts, sent or not
function isChanged(target: Example) {
  return target.touched || target.answered || target.dismissed || Object.keys(target.answers).length > 0
}

// Reset: the example asks again, in a new component, so the step, the required message and a typed text go too
function reset(target: Example) {
  Object.assign(target, example(target.questions), { run: target.run + 1 })
}

// The failed example: the first answer is lost, and Try again asks anew
const failed = ref(true)
examples.retry.answers = { day: 'today' }

function retry() {
  failed.value = false
  Object.assign(examples.retry, example([day]), { run: examples.retry.run + 1 })
}

function resetRetry() {
  reset(examples.retry)
  failed.value = true
  examples.retry.answers = { day: 'today' }
}

const shortcuts = ref<'none' | 'letters' | 'numbers'>('letters')
const shortcutStyles = [
  { label: 'No shortcuts', value: 'none' },
  { label: 'Letters', value: 'letters' },
  { label: 'Numbers', value: 'numbers' }
]

onBeforeUnmount(() => [...timers.keys()].forEach(stop))
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatQuestionnaire"
      description="Questions with options, answered once and then locked. Every example answers to its controls unless it says it is static."
      class="py-0 pb-6"
    />

    <div class="flex flex-col gap-10">
      <ExampleBlock title="Replay: the questions stream in, are answered one step at a time, and lock with the answers marked. Answer first if you are faster" :replaying="playing.has(scripted.form)" @replay="replay(scripted.form, release, formScript)">
        <UChatQuestionnaire
          :key="scripted.form.run"
          v-model:item="scripted.form.item"
          v-bind="bind(scripted.form)"
          shortcuts="letters"
          submit-label="Plan the release"
          other-label="A different change"
          other-placeholder="Name the change"
          class="max-w-md"
        />
      </ExampleBlock>

      <ExampleBlock title="Replay, buttons: one single choice question, answered with one click" :replaying="playing.has(scripted.buttons)" @replay="replay(scripted.buttons, [day], buttonsScript)">
        <UChatQuestionnaire :key="scripted.buttons.run" variant="buttons" v-bind="bind(scripted.buttons)" class="max-w-md" />
      </ExampleBlock>

      <ExampleBlock title="Try it: letter shortcuts, a single choice with a typed answer, an optional multiple choice, then a single choice" :reset-disabled="!isChanged(examples.form)" @reset="reset(examples.form)">
        <UChatQuestionnaire
          :key="examples.form.run"
          v-bind="bind(examples.form)"
          shortcuts="letters"
          submit-label="Plan the release"
          other-label="A different change"
          other-placeholder="Name the change"
          class="max-w-md"
        />
        <pre v-if="examples.form.sent" class="text-xs text-muted">{{ examples.form.sent }}</pre>
      </ExampleBlock>

      <ExampleBlock title="Try it, buttons: the click is the answer" :reset-disabled="!isChanged(examples.buttons)" @reset="reset(examples.buttons)">
        <UChatQuestionnaire :key="examples.buttons.run" variant="buttons" v-bind="bind(examples.buttons)" class="max-w-md" />
        <pre v-if="examples.buttons.sent" class="text-xs text-muted">{{ examples.buttons.sent }}</pre>
      </ExampleBlock>

      <ExampleBlock title="The required message: press the button with nothing chosen" :reset-disabled="!isChanged(examples.required)" @reset="reset(examples.required)">
        <UChatQuestionnaire
          :key="examples.required.run"
          v-bind="bind(examples.required)"
          submit-label="Set the version"
          required-label="Pick a kind of release or type a number first."
          other-label="A number of my own"
          other-placeholder="For example 1.5.0-beta.1"
          class="max-w-md"
        />
        <pre v-if="examples.required.sent" class="text-xs text-muted">{{ examples.required.sent }}</pre>
      </ExampleBlock>

      <ExampleBlock title="Skip: dismissible adds the button, and it skips every question" :reset-disabled="!isChanged(examples.skip)" @reset="reset(examples.skip)">
        <UChatQuestionnaire
          :key="examples.skip.run"
          v-bind="bind(examples.skip)"
          dismissible
          submit-label="Start the rollout"
          other-label="Something else"
          other-placeholder="Say what holds it back"
          class="max-w-md"
        />
        <pre v-if="examples.skip.sent" class="text-xs text-muted">{{ examples.skip.sent }}</pre>
      </ExampleBlock>

      <ExampleBlock title="v-model:item: the page holds the question that shows" :reset-disabled="!isChanged(examples.controlled)" @reset="reset(examples.controlled)">
        <div class="flex max-w-md flex-col gap-3">
          <p role="status" class="self-end text-sm text-muted">
            Showing: {{ stages[examples.controlled.item ?? 'branch'] }}
          </p>
          <UChatQuestionnaire
            :key="examples.controlled.run"
            v-model:item="examples.controlled.item"
            v-bind="bind(examples.controlled)"
            submit-label="Save the checklist"
            class="max-w-md"
          />
        </div>
        <pre v-if="examples.controlled.sent" class="text-xs text-muted">{{ examples.controlled.sent }}</pre>
      </ExampleBlock>

      <ExampleBlock title="Shortcuts: letters, numbers or none" :reset-disabled="!isChanged(examples.shortcuts)" @reset="reset(examples.shortcuts)">
        <div class="flex max-w-md flex-col gap-3">
          <USelect v-model="shortcuts" :items="shortcutStyles" aria-label="Shortcut style" class="w-40 self-end" />
          <UChatQuestionnaire
            :key="examples.shortcuts.run"
            v-bind="bind(examples.shortcuts)"
            :shortcuts="shortcuts === 'none' ? undefined : shortcuts"
            submit-label="Go"
            class="max-w-md"
          />
        </div>
        <pre v-if="examples.shortcuts.sent" class="text-xs text-muted">{{ examples.shortcuts.sent }}</pre>
      </ExampleBlock>

      <ExampleBlock title="Actions slot, with submit, dismiss and valid from the slot props" :reset-disabled="!isChanged(examples.slot)" @reset="reset(examples.slot)">
        <UChatQuestionnaire :key="examples.slot.run" v-bind="bind(examples.slot)" class="max-w-md">
          <template #actions="{ submit, dismiss: skip, valid }">
            <UButton
              size="xs"
              color="neutral"
              variant="ghost"
              label="Later"
              @click="skip"
            />
            <UButton
              size="xs"
              label="Set the day"
              icon="i-lucide-calendar-check"
              :disabled="!valid"
              @click="submit"
            />
          </template>
        </UChatQuestionnaire>
        <pre v-if="examples.slot.sent" class="text-xs text-muted">{{ examples.slot.sent }}</pre>
      </ExampleBlock>

      <ExampleBlock title="The answer could not be sent: locked, until the app asks again" :reset-disabled="failed" @reset="resetRetry">
        <UChatQuestionnaire :key="examples.retry.run" v-bind="bind(examples.retry)" :error="failed" class="max-w-md" />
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
        <UChatQuestionnaire :questions="[version]" :model-value="{ version: '1.5.0-beta.1' }" answered class="max-w-md" />
      </ExampleBlock>

      <ExampleBlock title="Skipped" static="already skipped">
        <UChatQuestionnaire :questions="[day]" dismissed class="max-w-md" />
      </ExampleBlock>

      <ExampleBlock title="Disabled" static="the controls and the buttons are disabled">
        <UChatQuestionnaire :questions="[day]" disabled class="max-w-md" />
      </ExampleBlock>
    </div>
  </div>
</template>
