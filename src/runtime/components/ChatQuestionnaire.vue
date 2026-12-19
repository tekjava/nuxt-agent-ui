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
   * Whether the reader can type an answer of their own.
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
   * `form` has a submit button. `buttons` renders the options of one single choice question as buttons that answer on click, and falls back to `form` for anything else.
   * @defaultValue 'form'
   */
  variant?: ChatQuestionnaire['variants']['variant']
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
   * The text of the button that skips the questions, displayed with `dismissible`.
   * @defaultValue 'Skip'
   */
  dismissLabel?: string
  /**
   * The label of the option that lets the reader type an answer.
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
  'submit': [answers: ChatQuestionnaireAnswers]
  'dismiss': []
}

export interface ChatQuestionnaireSlots {
  description?(props: { question: ChatQuestionnaireQuestion, index: number }): VNode[]
  actions?(props: { submit: () => void, dismiss: () => void, valid: boolean }): VNode[]
}
</script>

<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import { useAppConfig } from '#imports'
import { useComponentProps } from '@nuxt/ui/composables/useComponentProps'
import { tv } from '@nuxt/ui/utils/tv'
import UButton from '@nuxt/ui/components/Button.vue'
import UCheckboxGroup from '@nuxt/ui/components/CheckboxGroup.vue'
import UInput from '@nuxt/ui/components/Input.vue'
import URadioGroup from '@nuxt/ui/components/RadioGroup.vue'

// The value of the option that stands for a typed answer. It never leaves the component
const OTHER = '__other__'

const _props = withDefaults(defineProps<ChatQuestionnaireProps>(), {
  variant: 'form',
  answered: false,
  dismissed: false,
  loading: false,
  error: false,
  disabled: false,
  dismissible: false,
  submitLabel: 'Submit',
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

// What no answer can hold: the free text option ticked with nothing typed yet, and the text as it is being typed
const drafts = ref<Record<string, { ticked: boolean, text: string }>>({})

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
    other: sent !== undefined || (!!draft?.ticked && !draft.text.trim()),
    text: sent === undefined ? draft?.text ?? '' : draft?.text.trim() === sent ? draft.text : sent
  }
}

const states = computed(() => Object.fromEntries(list.value.map(question => [question.name, stateOf(question)])))

// What is chosen in each group, `OTHER` included
function selectionOf(question: ChatQuestionnaireQuestion) {
  const { known, sent, other } = states.value[question.name]!

  if (question.multiple) return other ? [...known, OTHER] : known

  // `null` and not `undefined`, which would hand the choice back to the group
  return sent !== undefined ? OTHER : known[0] ?? (other ? OTHER : null)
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

function answer(question: ChatQuestionnaireQuestion, known: string[], other: boolean, text: string) {
  const typed = other ? text.trim() : ''
  const next: ChatQuestionnaireAnswers = {}

  drafts.value = { ...drafts.value, [question.name]: { ticked: other, text } }

  for (const item of list.value) {
    if (item.name !== question.name) {
      if (answers.value[item.name] !== undefined) next[item.name] = answers.value[item.name]!
    } else if (question.multiple) {
      const chosen = typed ? [...known, typed] : known

      if (chosen.length) next[item.name] = chosen
    } else if (typed || (!other && known[0] !== undefined)) {
      next[item.name] = typed || known[0]!
    }
  }

  model.value = next

  return next
}

// The free text input of each question, by question name
const inputs = new Map<string, { inputRef?: HTMLInputElement | null }>()

function setInput(name: string, input: unknown) {
  if (input) inputs.set(name, input as { inputRef?: HTMLInputElement | null })
  else inputs.delete(name)
}

// An arrow key in a radio group selects as it moves, and must not send the focus to the input
let byKeyboard = false

function onKeydown() {
  byKeyboard = true
}

function onPointerdown() {
  byKeyboard = false
}

function select(question: ChatQuestionnaireQuestion, value: unknown) {
  const chosen = (Array.isArray(value) ? value : [value]) as string[]
  const state = states.value[question.name]!
  const other = chosen.includes(OTHER)

  answer(question, values(question).filter(item => chosen.includes(item)), other, state.text)

  if (other && !state.other && !byKeyboard) {
    nextTick(() => inputs.get(question.name)?.inputRef?.focus())
  }
}

function type(question: ChatQuestionnaireQuestion, value: unknown) {
  const text = String(value ?? '')
  const state = states.value[question.name]!
  // Typing chooses the option, so the reader does not have to
  const other = !!text || state.other

  answer(question, question.multiple || !other ? state.known : [], other, text)
}

function submit() {
  if (isDisabled.value || !isValid.value) return

  emits('submit', answers.value)
}

// Enter in the free text input sends the answers, as it would in a form, which the root is not.
// Not while a composition is being confirmed
function onEnter(event: KeyboardEvent) {
  if (event.isComposing) return

  event.preventDefault()
  submit()
}

function dismiss() {
  if (isDisabled.value) return

  emits('dismiss')
}

function choose(question: ChatQuestionnaireQuestion, value: string) {
  if (isDisabled.value) return

  emits('submit', answer(question, [value], false, ''))
}

const isChosen = (question: ChatQuestionnaireQuestion, value: string) => {
  const chosen = selectionOf(question)

  return Array.isArray(chosen) ? chosen.includes(value) : chosen === value
}

const lockedAs = (question: ChatQuestionnaireQuestion, value: string) => isLocked.value ? (isChosen(question, value) ? 'chosen' : 'other') : undefined

function itemsOf(question: ChatQuestionnaireQuestion) {
  const items: { label: string, value: string, description?: string, disabled?: boolean, class?: string }[] = optionsOf(question)

  if (question.other) items.push({ label: props.otherLabel, value: OTHER })

  // Once locked every option is disabled, so the chosen ones are told apart by their contrast
  return items.map(item => ({
    ...item,
    class: ui.value.option({ class: props.ui?.option, locked: lockedAs(question, item.value) })
  }))
}

const id = useId()
const legendId = (index: number) => `${id}-legend-${index}`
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
    :aria-labelledby="list.length ? list.map((_, index) => legendId(index)).join(' ') : undefined"
    :tabindex="isFocusable ? -1 : undefined"
    :class="ui.root({ class: [props.ui?.root, props.class] })"
    @keydown.capture="onKeydown"
    @pointerdown.capture="onPointerdown"
    @blur="isFocusable = false"
  >
    <template v-if="isButtons">
      <div
        v-for="(question, index) in list"
        :key="question.name"
        role="group"
        :aria-labelledby="legendId(index)"
        data-slot="question"
        :class="ui.question({ class: props.ui?.question })"
      >
        <p :id="legendId(index)" data-slot="legend" :class="ui.legend({ class: props.ui?.legend })">
          {{ question.text }}
          <span v-if="hasDescription(question)" data-slot="description" :class="ui.description({ class: props.ui?.description })">
            <slot name="description" :question="question" :index="index">{{ question.description }}</slot>
          </span>
        </p>

        <div data-slot="options" :class="ui.options({ class: props.ui?.options })">
          <UButton
            v-for="option in optionsOf(question)"
            :key="option.value"
            :label="option.label"
            :color="isChosen(question, option.value) ? props.color : 'neutral'"
            :variant="isChosen(question, option.value) ? 'solid' : 'outline'"
            :size="props.size"
            :disabled="isDisabled || option.disabled"
            :aria-pressed="isLocked ? isChosen(question, option.value) : undefined"
            data-slot="option"
            :class="ui.option({ class: props.ui?.option, locked: lockedAs(question, option.value) })"
            @click="choose(question, option.value)"
          />
        </div>
      </div>
    </template>

    <template v-else>
      <div
        v-for="(question, index) in list"
        :key="question.name"
        data-slot="question"
        :class="ui.question({ class: props.ui?.question })"
      >
        <component
          :is="question.multiple ? UCheckboxGroup : URadioGroup"
          :model-value="selectionOf(question)"
          :items="itemsOf(question)"
          :disabled="isDisabled"
          :color="props.color"
          :size="props.size"
          data-slot="options"
          :class="ui.options({ class: props.ui?.options })"
          :ui="{ legend: ui.legend({ class: props.ui?.legend }) }"
          @update:model-value="select(question, $event)"
        >
          <template #legend>
            <span :id="legendId(index)">{{ question.text }}</span>
            <span v-if="hasDescription(question)" data-slot="description" :class="ui.description({ class: props.ui?.description })">
              <slot name="description" :question="question" :index="index">{{ question.description }}</slot>
            </span>
          </template>
        </component>

        <UInput
          v-if="question.other"
          :ref="input => setInput(question.name, input)"
          :model-value="states[question.name]!.text"
          :placeholder="props.otherPlaceholder"
          :aria-label="props.otherLabel"
          :aria-describedby="legendId(index)"
          :disabled="isDisabled"
          :color="props.color"
          :size="props.size"
          autocomplete="off"
          data-slot="other"
          :class="ui.other({ class: props.ui?.other })"
          @update:model-value="type(question, $event)"
          @keydown.enter="onEnter"
        />
      </div>
    </template>

    <div v-if="!isLocked && (!isButtons || props.dismissible || !!slots.actions)" data-slot="actions" :class="ui.actions({ class: props.ui?.actions })">
      <slot name="actions" :submit="submit" :dismiss="dismiss" :valid="isValid">
        <UButton
          v-if="!isButtons"
          :label="props.submitLabel"
          :color="props.color"
          :size="props.size"
          :disabled="props.disabled || !isValid"
          @click="submit"
        />
        <UButton
          v-if="props.dismissible"
          :label="props.dismissLabel"
          color="neutral"
          variant="soft"
          :size="props.size"
          :disabled="props.disabled"
          @click="dismiss"
        />
      </slot>
    </div>

    <p v-if="status" data-slot="status" :class="ui.status({ class: props.ui?.status })">
      {{ status }}
    </p>
  </div>
</template>
