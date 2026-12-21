<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig, IconProps } from '@nuxt/ui'
import theme from '#build/agent-ui/chat-test-results'
import type { ChatTraceLineEmits, ChatTraceLineProps } from './ChatTraceLine.vue'

type ChatTestResults = ComponentConfig<typeof theme, AppConfig, 'chatTestResults'>

export interface ChatTest {
  /**
   * The name of the test.
   */
  name: string
  status: 'passed' | 'failed' | 'skipped'
  /**
   * The error of a failed test. A failed test with an error expands onto it.
   */
  error?: string
  /**
   * The suffix text displayed after the name, for example a duration.
   */
  suffix?: string
}

export interface ChatTestSuite {
  /**
   * The name of the suite, usually its file.
   */
  name: string
  tests?: ChatTest[]
}

export interface ChatTestResultsProps extends Pick<ChatTraceLineProps, 'open' | 'defaultOpen' | 'disabled' | 'unmountOnHide' | 'variant' | 'chevron' | 'chevronIcon' | 'shimmer'> {
  /**
   * The suites of the run, each with its tests.
   */
  suites?: ChatTestSuite[]
  /**
   * The tests of a run that has no suites. Displayed after `suites` when both are given.
   */
  tests?: ChatTest[]
  /**
   * The command, placed into the text while the tests run and when they could not be run.
   */
  command?: string
  /**
   * The text content to display. Replaces the text built from the label props.
   */
  text?: string
  /**
   * The suffix text displayed after the main text.
   */
  suffix?: string
  /**
   * Whether the tests are running.
   * @defaultValue false
   */
  streaming?: boolean
  /**
   * Whether the tests could not be run.
   * @defaultValue false
   */
  error?: boolean
  /**
   * Whether to automatically open when a test failed.
   * @defaultValue true
   */
  autoOpen?: boolean
  /**
   * The icon displayed next to the trigger. It is kept when a test failed.
   * @defaultValue appConfig.ui.icons.tests
   * @IconifyIcon
   */
  icon?: IconProps['name']
  /**
   * The icon of a suite.
   * @defaultValue appConfig.ui.icons.testSuite
   * @IconifyIcon
   */
  suiteIcon?: IconProps['name']
  /**
   * The icon of a test that passed.
   * @defaultValue appConfig.ui.icons.check
   * @IconifyIcon
   */
  passedIcon?: IconProps['name']
  /**
   * The icon of a test that failed.
   * @defaultValue appConfig.ui.icons.close
   * @IconifyIcon
   */
  failedIcon?: IconProps['name']
  /**
   * The icon of a test that was skipped.
   * @defaultValue appConfig.ui.icons.testSkipped
   * @IconifyIcon
   */
  skippedIcon?: IconProps['name']
  /**
   * The text while the tests run. `{command}` is replaced.
   * @defaultValue 'Running {command}'
   */
  runningLabel?: string
  /**
   * The text once the tests ran. `{counts}` is replaced with the counts, such as "5 tests, 1 failed".
   * @defaultValue 'Ran {counts}'
   */
  ranLabel?: string
  /**
   * The text when the tests could not be run. `{command}` is replaced.
   * @defaultValue 'Failed to run {command}'
   */
  failedLabel?: string
  /**
   * The text of a suite. `{name}` and `{counts}` are replaced.
   * @defaultValue '{name}, {counts}'
   */
  suiteLabel?: string
  /**
   * The number of tests, the first of the counts. `{count}` is replaced.
   * Holds a singular and a plural form, separated by ` | `.
   * @defaultValue '{count} test | {count} tests'
   */
  countLabel?: string
  /**
   * The number of failed tests, added to the counts when it is not zero. `{count}` is replaced.
   * @defaultValue '{count} failed'
   */
  failedCountLabel?: string
  /**
   * The number of skipped tests, added to the counts when it is not zero. `{count}` is replaced.
   * @defaultValue '{count} skipped'
   */
  skippedCountLabel?: string
  /**
   * The text announced to screen readers after a test that passed, which only its icon shows.
   * @defaultValue '(passed)'
   */
  testPassedLabel?: string
  /**
   * The text announced to screen readers after a test that failed.
   * @defaultValue '(failed)'
   */
  testFailedLabel?: string
  /**
   * The text of a skipped test. `{name}` is replaced.
   * @defaultValue 'Skipped {name}'
   */
  testSkippedLabel?: string
  /**
   * The accessible name of an error block when it scrolls and can take focus. `{name}` is replaced with the test.
   * @defaultValue 'Error of {name}'
   */
  testErrorLabel?: string
  class?: any
  ui?: ChatTestResults['slots'] & {
    /**
     * The `ui` of the line of each suite.
     */
    suiteLine?: ChatTraceLineProps['ui']
    /**
     * The `ui` of the line of each test.
     */
    testLine?: ChatTraceLineProps['ui']
  }
}

export interface ChatTestResultsEmits extends ChatTraceLineEmits {}

export interface ChatTestResultsSlots {
  /**
   * Render the error of each failed test that has an `error`.
   */
  'test-error'?(props: { test: ChatTest, suite?: ChatTestSuite }): VNode[]
  /**
   * Buttons displayed under the line, as the `actions` slot of `UChatTraceLine`.
   */
  'actions'?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { useEmitAsProps } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps } from '@nuxt/ui/composables/useComponentProps'
import { tv } from '@nuxt/ui/utils/tv'
import { useAutoOpen } from '../composables/useAutoOpen'
import { fillLabel } from '../utils/label'
import { lineUi } from '../utils/lineUi'
import UChatTestResultsTest from './ChatTestResultsTest.vue'
import UChatTrace from './ChatTrace.vue'
import UChatTraceLine from './ChatTraceLine.vue'

const _props = withDefaults(defineProps<ChatTestResultsProps>(), {
  open: undefined,
  defaultOpen: undefined,
  autoOpen: true,
  streaming: false,
  error: false,
  unmountOnHide: false,
  chevron: 'trailing',
  runningLabel: 'Running {command}',
  ranLabel: 'Ran {counts}',
  failedLabel: 'Failed to run {command}',
  suiteLabel: '{name}, {counts}',
  countLabel: '{count} test | {count} tests',
  failedCountLabel: '{count} failed',
  skippedCountLabel: '{count} skipped',
  testPassedLabel: '(passed)',
  testFailedLabel: '(failed)',
  testSkippedLabel: 'Skipped {name}',
  testErrorLabel: 'Error of {name}'
})
const emits = defineEmits<ChatTestResultsEmits>()
const slots = defineSlots<ChatTestResultsSlots>()

const props = useComponentProps('chatTestResults', _props)
const listeners = useEmitAsProps(emits)

const appConfig = useAppConfig() as ChatTestResults['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.chatTestResults || {}) })())

function count(tests: ChatTest[] = []) {
  return {
    total: tests.length,
    failed: tests.filter(test => test.status === 'failed').length,
    skipped: tests.filter(test => test.status === 'skipped').length
  }
}

function formatCounts({ total, failed, skipped }: ReturnType<typeof count>) {
  return [
    fillLabel(props.countLabel, { count: total }, total),
    failed > 0 && fillLabel(props.failedCountLabel, { count: failed }, failed),
    skipped > 0 && fillLabel(props.skippedCountLabel, { count: skipped }, skipped)
  ].filter(Boolean).join(', ')
}

const suiteIconName = computed(() => props.suiteIcon || appConfig.ui.icons?.testSuite)

const suiteLines = computed(() => {
  const seen = new Map<string, number>()

  return (props.suites ?? []).map((suite) => {
    const counts = count(suite.tests)
    // A suite is known by its name. Two suites with one name get a number, so each keeps a key of its own
    const repeats = seen.get(suite.name) ?? 0
    seen.set(suite.name, repeats + 1)

    return {
      suite,
      key: repeats ? `${suite.name} ${repeats}` : suite.name,
      failed: counts.failed > 0,
      line: {
        text: fillLabel(props.suiteLabel, { name: suite.name, counts: formatCounts(counts) }),
        icon: suiteIconName.value,
        error: counts.failed > 0,
        errorIcon: suiteIconName.value
      } satisfies ChatTraceLineProps
    }
  })
})

// The open state of each suite is held here, by key, so a suite never has to be mounted again to open.
// As in `useAutoOpen`: a suite opens when its first failure arrives, nothing closes it by itself,
// and the reader's toggle ends the automatic opening for the life of the component
const suiteStates = reactive(new Map<string, { open: boolean, failed: boolean, toggled: boolean }>())

watch(suiteLines, (lines) => {
  for (const { key, failed } of lines) {
    const state = suiteStates.get(key)

    if (!state) {
      suiteStates.set(key, { open: failed, failed, toggled: false })
    } else if (state.failed !== failed) {
      if (failed && !state.toggled) state.open = true

      state.failed = failed
    }
  }
}, { immediate: true })

function isSuiteOpen(key: string) {
  return suiteStates.get(key)?.open ?? false
}

function setSuiteOpen(key: string, value: boolean) {
  const state = suiteStates.get(key)

  if (state) {
    state.open = value
    state.toggled = true
  }
}

const summary = computed(() => count([...(props.suites ?? []).flatMap(suite => suite.tests ?? []), ...(props.tests ?? [])]))

const hasResults = computed(() => !!props.suites?.length || !!props.tests?.length)
const hasFailed = computed(() => summary.value.failed > 0)
const isError = computed(() => !props.streaming && (props.error || hasFailed.value))

const resolvedText = computed(() => {
  if (props.text !== undefined) return props.text
  if (props.streaming) return fillLabel(props.runningLabel, { command: props.command ?? '' }).trim()
  if (props.error) return fillLabel(props.failedLabel, { command: props.command ?? '' }).trim()

  return fillLabel(props.ranLabel, { counts: formatCounts(summary.value) })
})

const resolvedIcon = computed(() => props.icon || appConfig.ui.icons?.tests)
const passedIconName = computed(() => props.passedIcon || appConfig.ui.icons?.check)
const failedIconName = computed(() => props.failedIcon || appConfig.ui.icons?.close)
const skippedIconName = computed(() => props.skippedIcon || appConfig.ui.icons?.testSkipped)

function getTestLine(test: ChatTest): ChatTraceLineProps {
  if (test.status === 'failed') {
    return { text: test.name, suffix: test.suffix, error: true, errorIcon: failedIconName.value, statusLabel: props.testFailedLabel, defaultOpen: true }
  }
  if (test.status === 'skipped') {
    return { text: fillLabel(props.testSkippedLabel, { name: test.name }), suffix: test.suffix, icon: skippedIconName.value }
  }

  return { text: test.name, suffix: test.suffix, icon: passedIconName.value, statusLabel: props.testPassedLabel }
}

// The props of one test, the same under a suite and for the tests that have none
function getTestProps(test: ChatTest, suite?: ChatTestSuite) {
  return {
    test,
    suite,
    line: { ...getTestLine(test), disabled: props.disabled, unmountOnHide: props.unmountOnHide, chevron: props.chevron, chevronIcon: props.chevronIcon, ui: props.ui?.testLine },
    testErrorLabel: fillLabel(props.testErrorLabel, { name: test.name }),
    ui: ui.value,
    uiOverride: props.ui
  }
}

// There is no run to follow here: only the failure rule of `useAutoOpen` is used.
// Unlike a task or a terminal, a run that is mounted with a failed test starts open: the failure is the result
const { open, onUpdateOpen } = useAutoOpen({
  get open() {
    return props.open
  },
  defaultOpen: props.defaultOpen ?? (props.autoOpen && hasFailed.value),
  get autoOpen() {
    return props.autoOpen
  },
  autoCloseDelay: 0
}, () => false, value => listeners['onUpdate:open']?.(value), () => hasFailed.value)
</script>

<template>
  <UChatTraceLine
    :text="resolvedText"
    :suffix="props.suffix"
    :icon="resolvedIcon"
    :error="isError"
    :error-icon="resolvedIcon"
    :streaming="props.streaming"
    :open="open"
    :disabled="props.disabled"
    :unmount-on-hide="props.unmountOnHide"
    :variant="props.variant"
    :chevron="props.chevron"
    :chevron-icon="props.chevronIcon"
    :shimmer="props.shimmer"
    :class="ui.root({ class: [props.ui?.root, props.class] })"
    :ui="lineUi(ui, props.ui)"
    @update:open="onUpdateOpen"
  >
    <template v-if="hasResults" #default>
      <UChatTrace data-slot="suites" :class="ui.suites({ class: props.ui?.suites })">
        <UChatTraceLine
          v-for="{ suite, key, line } in suiteLines"
          :key="key"
          v-bind="line"
          :open="isSuiteOpen(key)"
          :disabled="props.disabled"
          :unmount-on-hide="props.unmountOnHide"
          :chevron="props.chevron"
          :chevron-icon="props.chevronIcon"
          data-slot="suite"
          :class="ui.suite({ class: props.ui?.suite })"
          :ui="props.ui?.suiteLine"
          @update:open="setSuiteOpen(key, $event)"
        >
          <template v-if="suite.tests?.length" #default>
            <UChatTrace data-slot="tests" :class="ui.tests({ class: props.ui?.tests })">
              <UChatTestResultsTest v-for="(test, index) in suite.tests" :key="index" v-bind="getTestProps(test, suite)">
                <template v-if="slots['test-error']" #test-error="slotProps">
                  <slot name="test-error" v-bind="slotProps" />
                </template>
              </UChatTestResultsTest>
            </UChatTrace>
          </template>
        </UChatTraceLine>

        <UChatTestResultsTest v-for="(test, index) in props.tests" :key="index" v-bind="getTestProps(test)">
          <template v-if="slots['test-error']" #test-error="slotProps">
            <slot name="test-error" v-bind="slotProps" />
          </template>
        </UChatTestResultsTest>
      </UChatTrace>
    </template>

    <template v-if="slots.actions" #actions>
      <slot name="actions" />
    </template>
  </UChatTraceLine>
</template>
