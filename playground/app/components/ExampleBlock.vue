<script setup lang="ts">
import examples from 'virtual:playground-examples'

const props = defineProps<{
  title: string
  /**
   * Says why nothing in the example responds to a click.
   */
  static?: string
  /**
   * Restarts the example. Given by an example that streams or animates, and it adds the Replay button.
   */
  onReplay?: () => void
  /**
   * Whether the example is still playing, which disables the Replay button.
   */
  replaying?: boolean
  /**
   * Puts the example back as it was before the reader answered. Given by an example that takes an answer, and it adds the Reset button.
   */
  onReset?: () => void
  /**
   * Whether there is nothing to reset yet, which disables the Reset button. The code view shows this condition as it is written.
   */
  resetDisabled?: boolean
}>()

const route = useRoute()

const code = computed(() => examples[String(route.name)]?.[props.title])

const preview = useTemplateRef<HTMLElement>('preview')

const focusable = ':is(button, a[href], input, textarea, select, [tabindex]):not([disabled], [tabindex="-1"])'

// Reset disables its own button, so focus goes to the first control of the component that was reset and is not lost to the page.
// That component is the one that asks again: a Confirmation or a Questionnaire, whose root is a named group while it waits.
// A line above it in the example is not what was reset. With no such control, the first one of the example takes the focus
async function reset() {
  props.onReset?.()

  await nextTick()

  const asked = preview.value?.querySelector('[data-slot="root"][role="group"]')

  ;(asked?.querySelector<HTMLElement>(focusable) ?? preview.value?.querySelector<HTMLElement>(focusable))?.focus()
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <h2 class="flex flex-wrap items-center gap-2 text-sm font-semibold text-highlighted">
      {{ title }}
      <UBadge
        v-if="static"
        :label="`Static: ${static}`"
        color="neutral"
        variant="subtle"
        size="sm"
      />
    </h2>

    <div class="overflow-hidden rounded-md border border-muted">
      <div class="p-4 sm:p-6">
        <div ref="preview">
          <slot />
        </div>

        <div v-if="onReplay || onReset" class="mt-4 flex gap-2">
          <UButton
            v-if="onReplay"
            label="Replay"
            icon="i-lucide-rotate-ccw"
            color="neutral"
            variant="outline"
            size="xs"
            :disabled="replaying"
            @click="onReplay()"
          />
          <UButton
            v-if="onReset"
            label="Reset"
            icon="i-lucide-undo-2"
            color="neutral"
            variant="outline"
            size="xs"
            :disabled="resetDisabled"
            @click="reset"
          />
        </div>
      </div>

      <UCollapsible v-if="code" class="border-t border-muted">
        <UButton
          label="Code"
          icon="i-lucide-code"
          trailing-icon="i-lucide-chevron-down"
          color="neutral"
          variant="ghost"
          size="sm"
          block
          class="group justify-start rounded-none"
          :ui="{ trailingIcon: 'ms-auto transition-transform group-data-[state=open]:rotate-180' }"
        />

        <template #content>
          <pre class="overflow-x-auto border-t border-muted bg-muted p-4 font-mono text-xs/relaxed text-default"><code>{{ code }}</code></pre>
        </template>
      </UCollapsible>
    </div>
  </div>
</template>
