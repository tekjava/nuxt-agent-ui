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
   * @defaultValue 'Submit'
   */
  submitLabel?: string
  /**
   * @defaultValue 'Skip'
   */
  dismissLabel?: string
  /**
   * The label of the option that lets the reader type an answer.
   * @defaultValue 'Other'
   */
  otherLabel?: string
  /**
   * @defaultValue 'Type your answer'
   */
  otherPlaceholder?: string
  /**
   * The text announced to screen readers, once, when the answers are sent.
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
   * @defaultValue 'primary'
   */
  color?: ButtonProps['color']
  /**
   * @defaultValue 'md'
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
import { computed, nextTick, onBeforeUnmount, ref, useId, useTemplateRef, watch } from 'vue'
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
  errorLabel: 'The answer could not be sent',
  color: 'primary',
  size: 'md'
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

// What is chosen in each group, `OTHER` included, and what is typed in each free text input
const selection = ref<Record<string, string | string[] | undefined>>({})
const typed = ref<Record<string, string>>({})

function read(value: ChatQuestionnaireAnswers | undefined) {
  // A skipped questionnaire has no answer, whatever was chosen before the skip
  if (props.dismissed) value = undefined

  const nextSelection: typeof selection.value = {}
  const nextTyped: typeof typed.value = {}

  for (const question of list.value) {
    const values = optionsOf(question).map(option => option.value)
    const answer = value?.[question.name]
    const answers = answer === undefined ? [] : Array.isArray(answer) ? answer : [answer]
    const known = answers.filter(item => values.includes(item))
    // An answer that is none of the options is what the reader typed
    const other = question.other ? answers.find(item => !values.includes(item)) : undefined

    if (other !== undefined) nextTyped[question.name] = other

    if (question.multiple) {
      nextSelection[question.name] = other !== undefined ? [...known, OTHER] : known
    } else {
      nextSelection[question.name] = other !== undefined ? OTHER : known[0]
    }
  }

  selection.value = nextSelection
  typed.value = nextTyped
}

function answerOf(question: ChatQuestionnaireQuestion): string | string[] | undefined {
  const chosen = selection.value[question.name]
  const other = typed.value[question.name]?.trim()

  if (question.multiple) {
    const list = Array.isArray(chosen) ? chosen : []
    const answer = optionsOf(question).map(option => option.value).filter(value => list.includes(value))

    if (list.includes(OTHER) && other) answer.push(other)

    return answer.length ? answer : undefined
  }

  if (chosen === OTHER) return other || undefined

  return typeof chosen === 'string' ? chosen : undefined
}

const answers = computed(() => {
  const result: ChatQuestionnaireAnswers = {}

  for (const question of list.value) {
    const answer = answerOf(question)

    if (answer !== undefined) result[question.name] = answer
  }

  return result
})

const isValid = computed(() => list.value.length > 0 && list.value.every(question => question.required === false || answers.value[question.name] !== undefined))

const isSame = (a: ChatQuestionnaireAnswers | undefined, b: ChatQuestionnaireAnswers) => JSON.stringify(a ?? {}) === JSON.stringify(b)

read(props.modelValue ?? props.defaultValue)

// Follow the answers given from outside, and the questions as they stream in
watch(() => props.modelValue, (value) => {
  if (value !== undefined && !isSame(value, answers.value)) read(value)
}, { deep: true })
// Once locked, what is marked is the answer that was sent and nothing else,
// so the form looks the same right after the answer as when the message is loaded again
watch(() => props.dismissed, () => read(props.modelValue ?? props.defaultValue))
watch(() => props.answered, (answered) => {
  if (answered) read(props.modelValue ?? answers.value)
})
watch(() => list.value.length, () => read(props.modelValue ?? (isSame(undefined, answers.value) ? props.defaultValue : answers.value)))

function update() {
  emits('update:modelValue', answers.value)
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
  const before = selection.value[question.name]
  const hadOther = Array.isArray(before) ? before.includes(OTHER) : before === OTHER

  selection.value = { ...selection.value, [question.name]: value as string | string[] }
  update()

  const hasOther = Array.isArray(value) ? value.includes(OTHER) : value === OTHER

  if (hasOther && !hadOther && !byKeyboard) {
    nextTick(() => root.value?.querySelector<HTMLElement>(`[data-question="${CSS.escape(question.name)}"] input[data-slot="base"][type="text"]`)?.focus())
  }
}

function type(question: ChatQuestionnaireQuestion, value: unknown) {
  const text = String(value ?? '')
  const chosen = selection.value[question.name]

  typed.value = { ...typed.value, [question.name]: text }

  // Typing chooses the option, so the reader does not have to
  if (text) {
    if (question.multiple) {
      const list = Array.isArray(chosen) ? chosen : []

      if (!list.includes(OTHER)) selection.value = { ...selection.value, [question.name]: [...list, OTHER] }
    } else if (chosen !== OTHER) {
      selection.value = { ...selection.value, [question.name]: OTHER }
    }
  }

  update()
}

function submit() {
  if (isDisabled.value || !isValid.value) return

  emits('submit', answers.value)
}

function dismiss() {
  if (isDisabled.value) return

  emits('dismiss')
}

function choose(question: ChatQuestionnaireQuestion, value: string) {
  if (isDisabled.value) return

  selection.value = { ...selection.value, [question.name]: value }
  update()
  emits('submit', answers.value)
}

const isChosen = (question: ChatQuestionnaireQuestion, value: string) => {
  const chosen = selection.value[question.name]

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

const STATUS_DURATION = 3000

const announcement = ref('')

let statusTimer: ReturnType<typeof setTimeout> | undefined

// Announced once when the answers are sent, then removed, so it is not read again with the page.
// A questionnaire that mounts already answered has nothing to announce
watch(() => props.answered, (answered) => {
  clearTimeout(statusTimer)
  announcement.value = ''

  if (!answered) return

  announcement.value = props.answeredLabel
  statusTimer = setTimeout(() => {
    announcement.value = ''
  }, STATUS_DURATION)
})

onBeforeUnmount(() => clearTimeout(statusTimer))

// Skipped and failed are states the reader has to see, so their text stays
const status = computed(() => {
  if (props.error) return props.errorLabel
  if (props.dismissed) return props.dismissedLabel

  return announcement.value
})

const root = useTemplateRef<HTMLFormElement>('root')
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
  <form
    ref="root"
    data-slot="root"
    novalidate
    :aria-label="list[0]?.text"
    :tabindex="isFocusable ? -1 : undefined"
    :class="ui.root({ class: [props.ui?.root, props.class] })"
    @submit.prevent="submit"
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
        :data-question="question.name"
        data-slot="question"
        :class="ui.question({ class: props.ui?.question })"
      >
        <component
          :is="question.multiple ? UCheckboxGroup : URadioGroup"
          :model-value="selection[question.name] ?? (question.multiple ? [] : undefined)"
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
          :model-value="typed[question.name] ?? ''"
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
        />
      </div>
    </template>

    <div v-if="!isLocked && (!isButtons || props.dismissible || !!slots.actions)" data-slot="actions" :class="ui.actions({ class: props.ui?.actions })">
      <slot name="actions" :submit="submit" :dismiss="dismiss" :valid="isValid">
        <UButton
          v-if="!isButtons"
          type="submit"
          :label="props.submitLabel"
          :color="props.color"
          :size="props.size"
          :disabled="props.disabled || !isValid"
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

    <p role="status" data-slot="status" :class="ui.status({ class: props.ui?.status })">
      {{ status }}
    </p>
  </form>
</template>
