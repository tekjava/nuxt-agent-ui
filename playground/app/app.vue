<template>
  <UApp>
    <UHeader title="nuxt-agent-ui" :toggle="false">
      <UNavigationMenu :items="[{ label: 'Trace', to: '/trace' }, { label: 'Plan', to: '/plan' }]" />

      <template #right>
        <UColorModeButton />
      </template>
    </UHeader>

    <UMain>
      <UContainer class="py-8">
        <NuxtPage />
      </UContainer>
    </UMain>
  </UApp>
</template>
