<template>
  <div class="grid gap-6 lg:grid-cols-2">
    <section
      v-for="mode in ['light', 'dark']"
      :key="mode"
      :class="[mode, mode === 'dark' ? 'scheme-dark' : 'scheme-light']"
      class="rounded-lg bg-default p-6 text-default ring ring-default"
    >
      <p class="mb-6 text-xs font-medium tracking-wide text-dimmed uppercase">
        {{ mode }}
      </p>

      <div class="flex flex-col gap-8">
        <slot />
      </div>
    </section>
  </div>
</template>
