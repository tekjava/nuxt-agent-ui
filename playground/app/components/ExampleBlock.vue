<script setup lang="ts">
defineProps<{
  title: string
}>()
</script>

<template>
  <div class="flex flex-col gap-3">
    <h2 class="text-sm font-semibold text-highlighted">
      {{ title }}
    </h2>

    <slot />
  </div>
</template>
