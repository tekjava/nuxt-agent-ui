<script setup lang="ts">
defineProps<{
  title: string
  /**
   * Says why nothing in the example responds to a click.
   */
  static?: string
}>()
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

    <slot />
  </div>
</template>
