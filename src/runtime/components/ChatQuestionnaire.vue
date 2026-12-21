<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ButtonProps, ComponentConfig } from '@nuxt/ui'
import theme from '#build/agent-ui/chat-questionnaire'

type ChatQuestionnaire = ComponentConfig<typeof theme, AppConfig, 'chatQuestionnaire'>

export interface ChatQuestionnaireOption {
  label: string
  /**
   * The answer this option gives.
   * @defaultValue `label`
   */
  value?: string
  description?: string
  disabled?: boolean
}

export interface ChatQuestionnaireQuestion {
  /**
   * The key of this question in the answers.
   */
  name: string
  /**
   * The question.
   */
  text: string
  description?: string
  /**
   * The options to choose from. A string is both the label and the answer.
   */
  options?: (string | ChatQuestionnaireOption)[]
  /**
   * Whether several options can be chosen. The answer is then an array.
   * @defaultValue false
   */
  multiple?: boolean
  /**
   * Whether the reader can type an answer of their own, in an input under the options.
   * @defaultValue false
   */
  other?: boolean
  /**
   * Whether the question must be answered before the answers can be sent.
   * @defaultValue true
   */
  required?: boolean
}

export type ChatQuestionnaireAnswers = Record<string, string | string[]>

export interface ChatQuestionnaireProps {
  /**
   * The questions, in order.
   */
  questions?: ChatQuestionnaireQuestion[]
  /**
   * The answers, keyed by question `name`. Can be bound with `v-model`.
   */
  modelValue?: ChatQuestionnaireAnswers
  /**
   * The answers when initially rendered. Use when you do not need to control them.
   */
  defaultValue?: ChatQuestionnaireAnswers
  /**
   * The `name` of the question that shows, when there are several. Can be bound with `v-model:item`.
   */
  item?: string
  /**
   * The `name` of the question that shows when initially rendered. Use when you do not need to control it.
   * @defaultValue the first question
   */
  defaultItem?: string
  /**
   * `form` has a submit button. `buttons` renders the options of one single choice question as buttons that answer on click, and falls back to `form` for anything else.
   * @defaultValue 'form'
   */
  variant?: ChatQuestionnaire['variants']['variant']
  /**
   * Gives each enabled option of the question that shows a key that chooses it: `A` to `Z`, or `1` to `9`. Not in the `buttons` variant, where a choice cannot be taken back.
   */
  shortcuts?: 'letters' | 'numbers'
  /**
   * Whether the answers were sent. Locks the controls and keeps the chosen options marked.
   * @defaultValue false
   */
  answered?: boolean
  /**
   * Whether the reader skipped the questions. Locks the controls.
   * @defaultValue false
   */
  dismissed?: boolean
  /**
   * Whether the questions are still streaming in. Locks the controls.
   * @defaultValue false
   */
  loading?: boolean
  /**
   * Whether the answers could not be delivered. Locks the controls and shows `errorLabel`.
   * @defaultValue false
   */
  error?: boolean
  /**
   * Whether the controls and buttons are disabled, without changing the state.
   * @defaultValue false
   */
  disabled?: boolean
  /**
   * Whether to show the button that skips the questions.
   * @defaultValue false
   */
  dismissible?: boolean
  /**
   * The text of the button that sends the answers.
   * @defaultValue 'Submit'
   */
  submitLabel?: string
  /**
   * The text of the button that goes back one question.
   * @defaultValue 'Previous'
   */
  previousLabel?: string
  /**
   * The text of the button that goes on to the next question.
   * @defaultValue 'Next'
   */
  nextLabel?: string
  /**
   * The text above the question when there are several. `{current}` and `{total}` are replaced.
   * @defaultValue 'Question {current} of {total}'
   */
  progressLabel?: string
  /**
   * The text displayed under a required question when the reader goes on without an answer.
   * @defaultValue 'Choose an answer to continue.'
   */
  requiredLabel?: string
  /**
   * The text of the button that skips the questions, displayed with `dismissible`.
   * @defaultValue 'Skip'
   */
  dismissLabel?: string
  /**
   * The accessible name of the input for a typed answer. It is not displayed.
   * @defaultValue 'Other'
   */
  otherLabel?: string
  /**
   * The placeholder of the input for a typed answer.
   * @defaultValue 'Type your answer'
   */
  otherPlaceholder?: string
  /**
   * The text for screen readers once the answers were sent. It is not displayed.
   * @defaultValue 'Answered'
   */
  answeredLabel?: string
  /**
   * The text displayed once the questions were skipped.
   * @defaultValue 'Skipped'
   */
  dismissedLabel?: string
  /**
   * The text displayed when the answers could not be delivered.
   * @defaultValue 'The answer could not be sent'
   */
  errorLabel?: string
  /**
   * The color of the controls and of the submit button. Not set, each takes the default of its own theme.
   */
  color?: ButtonProps['color']
  /**
   * The size of the controls and of the buttons. Not set, each takes the default of its own theme.
   */
  size?: ButtonProps['size']
  class?: any
  ui?: ChatQuestionnaire['slots']
}

export interface ChatQuestionnaireEmits {
  'update:modelValue': [value: ChatQuestionnaireAnswers]
  'update:item': [name: string]
  'submit': [answers: ChatQuestionnaireAnswers]
  'dismiss': []
}

export interface ChatQuestionnaireSlots {
  description?(props: { question: ChatQuestionnaireQuestion, index: number }): VNode[]
  actions?(props: { submit: () => void, dismiss: () => void, previous: () => void, next: () => void, valid: boolean, index: number, total: number }): VNode[]
}
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUpdated, ref, useId, useTemplateRef, watch } from 'vue'
import { useAppConfig } from '#imports'
import { useComponentProps } from '@nuxt/ui/composables/useComponentProps'
import { tv } from '@nuxt/ui/utils/tv'
import UButton from '@nuxt/ui/components/Button.vue'
import UCheckboxGroup from '@nuxt/ui/components/CheckboxGroup.vue'
import UFormField from '@nuxt/ui/components/FormField.vue'
import UInput from '@nuxt/ui/components/Input.vue'
import UKbd from '@nuxt/ui/components/Kbd.vue'
import URadioGroup from '@nuxt/ui/components/RadioGroup.vue'

const _props = withDefaults(defineProps<ChatQuestionnaireProps>(), {
  variant: 'form',
  answered: false,
  dismissed: false,
  loading: false,
  error: false,
  disabled: false,
  dismissible: false,
  submitLabel: 'Submit',
  previousLabel: 'Previous',
  nextLabel: 'Next',
  progressLabel: 'Question {current} of {total}',
  requiredLabel: 'Choose an answer to continue.',
  dismissLabel: 'Skip',
  otherLabel: 'Other',
  otherPlaceholder: 'Type your answer',
  answeredLabel: 'Answered',
  dismissedLabel: 'Skipped',
  errorLabel: 'The answer could not be sent'
})
const emits = defineEmits<ChatQuestionnaireEmits>()
const slots = defineSlots<ChatQuestionnaireSlots>()

const props = useComponentProps('chatQuestionnaire', _props)

const appConfig = useAppConfig() as ChatQuestionnaire['AppConfig']

const list = computed(() => props.questions ?? [])
const isLocked = computed(() => props.answered || props.dismissed || props.loading || props.error)
const isDisabled = computed(() => isLocked.value || props.disabled)

// One single choice question with nothing to type can be answered with one click
const isButtons = computed(() => {
  const [question, ...rest] = list.value

  return props.variant === 'buttons' && !!question && !rest.length && !question.multiple && !question.other
})

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.chatQuestionnaire || {}) })({
  variant: isButtons.value ? 'buttons' : 'form',
  shortcuts: !!props.shortcuts,
  dismissed: props.dismissed && !props.error,
  error: props.error
}))

function optionsOf(question: ChatQuestionnaireQuestion) {
  return (question.options ?? []).map(option => typeof option === 'string'
    ? { label: option, value: option }
    : { ...option, value: option.value ?? option.label })
}

const values = (question: ChatQuestionnaireQuestion) => optionsOf(question).map(option => option.value)

// The answers are a controlled model, as with `useVModel` in Nuxt UI:
// when `modelValue` is given only the caller changes them, and otherwise they are kept here
const local = ref<ChatQuestionnaireAnswers>(props.defaultValue ?? {})
const model = computed<ChatQuestionnaireAnswers>({
  get: () => props.modelValue !== undefined ? props.modelValue : local.value,
  set: (value) => {
    local.value = value
    emits('update:modelValue', value)
  }
})

// The text of each free text input as it is being typed, spaces included, which an answer does not hold
const drafts = ref<Record<string, string>>({})

// Once the answers are sent or skipped, what shows is the answer alone,
// so the form looks the same right after it locks as when the message is loaded again
const isSettled = computed(() => props.answered || props.dismissed)

function stateOf(question: ChatQuestionnaireQuestion) {
  const answer = props.dismissed ? undefined : model.value[question.name]
  const given = answer === undefined ? [] : Array.isArray(answer) ? answer : [answer]
  const known = values(question).filter(value => given.includes(value))
  // An answer that is none of the options is what the reader typed
  const sent = question.other ? given.find(item => !values(question).includes(item)) : undefined
  const draft = isSettled.value ? undefined : drafts.value[question.name]

  return {
    known: question.multiple ? known : known.slice(0, 1),
    sent,
    text: sent === undefined ? draft ?? '' : draft?.trim() === sent ? draft : sent
  }
}

const states = computed(() => Object.fromEntries(list.value.map(question => [question.name, stateOf(question)])))

// What is chosen in each group. A typed answer is none of the options
function selectionOf(question: ChatQuestionnaireQuestion) {
  const { known } = states.value[question.name]!

  // `null` and not `undefined`, which would hand the choice back to the group
  return question.multiple ? known : known[0] ?? null
}

// The answers the questions allow, in the order of the questions
const answers = computed(() => {
  const result: ChatQuestionnaireAnswers = {}

  for (const question of list.value) {
    const { known, sent } = states.value[question.name]!
    const answer = sent === undefined ? known : [...known, sent]

    if (answer.length) result[question.name] = question.multiple ? answer : answer.at(-1)!
  }

  return result
})

const isValid = computed(() => list.value.length > 0 && list.value.every(question => question.required === false || answers.value[question.name] !== undefined))

function answer(question: ChatQuestionnaireQuestion, known: string[], text: string) {
  const typed = text.trim()
  const next: ChatQuestionnaireAnswers = {}

  drafts.value = { ...drafts.value, [question.name]: text }

  for (const item of list.value) {
    if (item.name !== question.name) {
      if (answers.value[item.name] !== undefined) next[item.name] = answers.value[item.name]!
    } else if (question.multiple) {
      const chosen = typed ? [...known, typed] : known

      if (chosen.length) next[item.name] = chosen
    } else if (typed || known[0] !== undefined) {
      next[item.name] = typed || known[0]!
    }
  }

  model.value = next

  return next
}

// A single choice has one answer: choosing an option clears what was typed, and typing clears the option
function select(question: ChatQuestionnaireQuestion, value: unknown) {
  const chosen = (Array.isArray(value) ? value : [value]) as string[]

  answer(question, values(question).filter(item => chosen.includes(item)), question.multiple ? states.value[question.name]!.text : '')
}

function type(question: ChatQuestionnaireQuestion, value: unknown) {
  const text = String(value ?? '')

  answer(question, question.multiple || !text.trim() ? states.value[question.name]!.known : [], text)
}

// Several questions show one at a time, also while they stream in, so the height does not jump when the last one has come.
// Once the answers are sent, skipped or lost, every question shows, as a record
const isStepped = computed(() => list.value.length > 1 && !isSettled.value && !props.error)

const localItem = ref(props.defaultItem)
const index = computed(() => {
  const name = props.item !== undefined ? props.item : localItem.value

  return Math.max(0, list.value.findIndex(question => question.name === name))
})
const isLast = computed(() => index.value === list.value.length - 1)
const isHidden = (position: number) => isStepped.value && position !== index.value

const progress = computed(() => props.progressLabel.replace('{current}', String(index.value + 1)).replace('{total}', String(list.value.length)))

// The questions the reader tried to leave without an answer
const missed = ref<string[]>([])
const isMissing = (question: ChatQuestionnaireQuestion) => missed.value.includes(question.name) && isUnanswered(question)

// The element of each question, by question name
const elements = new Map<string, HTMLElement>()

function setElement(name: string, element: unknown) {
  if (element) elements.set(name, element as HTMLElement)
  else elements.delete(name)
}

// The caller may hold `item` where it was, so this says whether the question shows
async function show(position: number) {
  const question = list.value[position]

  if (!question) return false

  if (isStepped.value && position !== index.value) {
    localItem.value = question.name
    emits('update:item', question.name)
  }

  await nextTick()

  return !isHidden(position)
}

async function go(position: number) {
  if (isDisabled.value || !await show(position)) return

  // The fieldset belongs to the group, which has no way to make it focusable
  const fieldset = elements.get(list.value[position]!.name)?.querySelector('fieldset')

  fieldset?.setAttribute('tabindex', '-1')
  fieldset?.focus()
}

const isUnanswered = (question: ChatQuestionnaireQuestion) => question.required !== false && answers.value[question.name] === undefined

// Shows the question with its message, and puts the focus on its first control
async function ask(question: ChatQuestionnaireQuestion) {
  if (!missed.value.includes(question.name)) missed.value = [...missed.value, question.name]

  if (!await show(list.value.indexOf(question))) return

  elements.get(question.name)?.querySelector<HTMLElement>('[role="radio"]:not([disabled]), [role="checkbox"]:not([disabled]), input:not([disabled])')?.focus()
}

function previous() {
  go(index.value - 1)
}

function next() {
  const question = list.value[index.value]

  if (isDisabled.value || !question) return

  if (isUnanswered(question)) ask(question)
  else go(index.value + 1)
}

// Submit stays enabled, as Next does: with an answer missing it goes to the first question that lacks one
function submit() {
  if (isDisabled.value || !list.value.length) return

  const question = list.value.find(isUnanswered)

  if (question) ask(question)
  else emits('submit', answers.value)
}

const KEYS = { letters: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', numbers: '123456789' }

// The keys of the question that shows, for its enabled options in order
const shortcut = computed(() => {
  const question = list.value[index.value]
  const keys = new Map<string, string>()

  if (!props.shortcuts || isDisabled.value || isButtons.value || !question) return { keys }

  optionsOf(question).filter(option => !option.disabled).slice(0, KEYS[props.shortcuts].length).forEach((option, position) => keys.set(option.value, KEYS[props.shortcuts!][position]!))

  return { question, keys }
})

const keyOf = (question: ChatQuestionnaireQuestion, value: string) => question === shortcut.value.question ? shortcut.value.keys.get(value) : undefined

// The item a group hands to its label slot is one of the items it was given
const asOption = (item: unknown) => item as { label: string, value: string }

function onShortcut(event: KeyboardEvent) {
  const { question, keys } = shortcut.value

  if (!question || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return
  // A key typed in a text field is text
  if ((event.target as HTMLElement).closest?.('input:not([type="checkbox"], [type="radio"]), textarea, select, [contenteditable]')) return

  const value = [...keys].find(([, key]) => key === event.key.toUpperCase())?.[0]

  if (value === undefined) return

  event.preventDefault()

  const { known } = states.value[question.name]!

  select(question, question.multiple ? (known.includes(value) ? known.filter(item => item !== value) : [...known, value]) : value)
}

// The radios and checkboxes belong to the groups, which take no attribute for them
function nameShortcuts() {
  for (const [name, element] of elements) {
    const question = list.value.find(item => item.name === name)
    const options = question ? optionsOf(question) : []

    element.querySelectorAll('[role="radio"], [role="checkbox"]').forEach((control, position) => {
      const key = question && options[position] ? keyOf(question, options[position].value) : undefined

      if (key) control.setAttribute('aria-keyshortcuts', key)
      else control.removeAttribute('aria-keyshortcuts')
    })
  }
}

onMounted(nameShortcuts)
onUpdated(nameShortcuts)

// Enter in the free text input moves on, and on the last question sends the answers, as it would in a form,
// which the root is not. Not while a composition is being confirmed
function onEnter(event: KeyboardEvent) {
  if (event.isComposing) return

  event.preventDefault()

  if (isStepped.value && !isLast.value) next()
  else submit()
}

function dismiss() {
  if (isDisabled.value) return

  emits('dismiss')
}

function choose(question: ChatQuestionnaireQuestion, value: string) {
  if (isDisabled.value) return

  emits('submit', answer(question, [value], ''))
}

const isChosen = (question: ChatQuestionnaireQuestion, value: string) => {
  const chosen = selectionOf(question)

  return Array.isArray(chosen) ? chosen.includes(value) : chosen === value
}

const lockedAs = (question: ChatQuestionnaireQuestion, value: string) => isLocked.value ? (isChosen(question, value) ? 'chosen' : 'other') : undefined

function itemsOf(question: ChatQuestionnaireQuestion) {
  // Once locked every option is disabled and dimmed by Nuxt UI. The chosen ones keep full contrast
  return optionsOf(question).map(item => ({
    ...item,
    class: ui.value.option({ class: props.ui?.option, locked: lockedAs(question, item.value) })
  }))
}

const id = useId()
const legendId = (position: number) => `${id}-legend-${position}`
const progressId = `${id}-progress`
const hasDescription = (question: ChatQuestionnaireQuestion) => !!question.description || !!slots.description

// Skipped and failed are states the reader has to see. Answered shows in the marked options, so its text is hidden
const status = computed(() => {
  if (props.error) return props.errorLabel
  if (props.dismissed) return props.dismissedLabel
  if (props.answered) return props.answeredLabel

  return ''
})

const root = useTemplateRef<HTMLElement>('root')
const isFocusable = ref(false)

// Locking disables or removes whatever had the focus. Keep the reader's place on the questions
watch(isLocked, async (locked) => {
  if (!locked || !root.value?.contains(document.activeElement)) return

  isFocusable.value = true
  await nextTick()
  root.value?.focus()
}, { flush: 'pre' })
</script>

<template>
  <div
    ref="root"
    data-slot="root"
    role="group"
    :aria-labelledby="list.length ? (isStepped ? legendId(index) : list.map((_, position) => legendId(position)).join(' ')) : undefined"
    :aria-describedby="isStepped ? progressId : undefined"
    :tabindex="isFocusable ? -1 : undefined"
    :class="ui.root({ class: [props.ui?.root, props.class] })"
    @keydown="onShortcut"
    @blur="isFocusable = false"
  >
    <p v-if="isStepped" :id="progressId" data-slot="progress" :class="ui.progress({ class: props.ui?.progress })">
      {{ progress }}
    </p>

    <template v-if="isButtons">
      <div
        v-for="(question, position) in list"
        :key="question.name"
        role="group"
        :aria-labelledby="legendId(position)"
        data-slot="question"
        :class="ui.question({ class: props.ui?.question })"
      >
        <p :id="legendId(position)" data-slot="legend" :class="ui.legend({ class: props.ui?.legend })">
          {{ question.text }}
          <span v-if="hasDescription(question)" data-slot="description" :class="ui.description({ class: props.ui?.description })">
            <slot name="description" :question="question" :index="position">{{ question.description }}</slot>
          </span>
        </p>

        <div data-slot="options" :class="ui.options({ class: props.ui?.options })">
          <UButton
            v-for="option in optionsOf(question)"
            :key="option.value"
            :color="isChosen(question, option.value) ? props.color : 'neutral'"
            :variant="isChosen(question, option.value) ? 'solid' : 'outline'"
            :size="props.size"
            :disabled="isDisabled || option.disabled"
            :aria-pressed="isLocked ? isChosen(question, option.value) : undefined"
            data-slot="option"
            :class="ui.option({ class: props.ui?.option, locked: lockedAs(question, option.value) })"
            @click="choose(question, option.value)"
          >
            <!-- Not the `label` prop, which is cut short on one line: a long label wraps -->
            {{ option.label }}
          </UButton>
        </div>
      </div>
    </template>

    <template v-else>
      <div
        v-for="(question, position) in list"
        :key="question.name"
        :ref="element => setElement(question.name, element)"
        :hidden="isHidden(position)"
        :inert="isHidden(position)"
        data-slot="question"
        :class="ui.question({ class: props.ui?.question })"
      >
        <UFormField :error="isMissing(question) ? props.requiredLabel : false" :size="props.size" :ui="{ error: ui.error({ class: props.ui?.error }) }">
          <component
            :is="question.multiple ? UCheckboxGroup : URadioGroup"
            :model-value="selectionOf(question)"
            :items="itemsOf(question)"
            :disabled="isDisabled"
            :color="props.color"
            :size="props.size"
            variant="card"
            data-slot="options"
            :class="ui.options({ class: props.ui?.options })"
            :ui="{ legend: ui.legend({ class: props.ui?.legend }), fieldset: ui.fieldset({ class: props.ui?.fieldset }), label: ui.label({ class: props.ui?.label }) }"
            @update:model-value="select(question, $event)"
          >
            <template #legend>
              <span :id="legendId(position)">{{ question.text }}</span>
              <span v-if="hasDescription(question)" data-slot="description" :class="ui.description({ class: props.ui?.description })">
                <slot name="description" :question="question" :index="position">{{ question.description }}</slot>
              </span>
            </template>

            <template v-if="shortcut.question === question" #label="{ item: entry }">
              {{ asOption(entry).label }}
              <UKbd v-if="keyOf(question, asOption(entry).value)" :value="keyOf(question, asOption(entry).value)" aria-hidden="true" data-slot="shortcut" :class="ui.shortcut({ class: props.ui?.shortcut })" />
            </template>
          </component>

          <UInput
            v-if="question.other"
            :model-value="states[question.name]!.text"
            :placeholder="props.otherPlaceholder"
            :aria-label="props.otherLabel"
            :aria-describedby="legendId(position)"
            :disabled="isDisabled"
            :color="props.color"
            :size="props.size"
            autocomplete="off"
            data-slot="other"
            :class="ui.other({ class: props.ui?.other })"
            @update:model-value="type(question, $event)"
            @keydown.enter="onEnter"
          />
        </UFormField>
      </div>
    </template>

    <div v-if="!isSettled && !props.error && (!isButtons || props.dismissible || !!slots.actions)" data-slot="actions" :class="ui.actions({ class: props.ui?.actions })">
      <slot
        name="actions"
        :submit="submit"
        :dismiss="dismiss"
        :previous="previous"
        :next="next"
        :valid="isValid"
        :index="index"
        :total="list.length"
      >
        <UButton
          v-if="isStepped && index > 0"
          :label="props.previousLabel"
          color="neutral"
          variant="soft"
          :size="props.size"
          :disabled="isDisabled"
          data-slot="previous"
          :class="ui.previous({ class: props.ui?.previous })"
          @click="previous"
        />
        <UButton
          v-if="isStepped && !isLast"
          :label="props.nextLabel"
          :color="props.color"
          :size="props.size"
          :disabled="isDisabled"
          @click="next"
        />
        <UButton
          v-else-if="!isButtons"
          :label="props.submitLabel"
          :color="props.color"
          :size="props.size"
          :disabled="isDisabled"
          @click="submit"
        />
        <UButton
          v-if="props.dismissible"
          :label="props.dismissLabel"
          color="neutral"
          variant="soft"
          :size="props.size"
          :disabled="isDisabled"
          @click="dismiss"
        />
      </slot>
    </div>

    <p v-if="status" data-slot="status" :class="ui.status({ class: props.ui?.status })">
      {{ status }}
    </p>
  </div>
</template>
