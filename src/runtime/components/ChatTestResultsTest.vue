<script lang="ts">
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig } from '@nuxt/ui'
import type theme from '#build/agent-ui/chat-test-results'
import type { ChatTraceLineProps } from './ChatTraceLine.vue'
import type { ChatTest, ChatTestSuite, ChatTestResultsSlots } from './ChatTestResults.vue'

type ChatTestResults = ComponentConfig<typeof theme, AppConfig, 'chatTestResults'>

/**
 * One test of `UChatTestResults`. An internal part, as `UDropdownMenuContent` is of `UDropdownMenu`:
 * it takes the theme of its parent through `ui` and is not meant to be used by itself.
 */
export interface ChatTestResultsTestProps {
  test: ChatTest
  /**
   * The suite the test is in, passed on to the `test-error` slot.
   */
  suite?: ChatTestSuite
  /**
   * The props of the line, built by `UChatTestResults` from the test and its labels.
   */
  line: ChatTraceLineProps
  /**
   * The accessible name of the error block when it scrolls and can take focus.
   */
  testErrorLabel: string
  ui: ChatTestResults['ui']
  uiOverride?: ChatTestResults['slots']
}

export type ChatTestResultsTestSlots = Pick<ChatTestResultsSlots, 'test-error'>
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { useScrollBlock } from '../composables/useScrollBlock'
import UChatTraceLine from './ChatTraceLine.vue'

const props = defineProps<ChatTestResultsTestProps>()
defineSlots<ChatTestResultsTestSlots>()

const errorRef = useTemplateRef<HTMLElement>('errorRef')
const { style: scrollShadowStyle, attrs: scrollAttrs } = useScrollBlock(errorRef, () => props.testErrorLabel)
</script>

<template>
  <UChatTraceLine v-bind="props.line" data-slot="test" :class="props.ui.test({ class: props.uiOverride?.test })">
    <template v-if="props.test.status === 'failed' && props.test.error !== undefined" #default>
      <div data-slot="testError" :class="props.ui.testError({ class: props.uiOverride?.testError })">
        <pre
          ref="errorRef"
          data-slot="testErrorBody"
          dir="ltr"
          v-bind="scrollAttrs"
          :class="props.ui.testErrorBody({ class: props.uiOverride?.testErrorBody })"
          :style="scrollShadowStyle"
        ><slot name="test-error" :test="props.test" :suite="props.suite">{{ props.test.error }}</slot></pre>
      </div>
    </template>
  </UChatTraceLine>
</template>
