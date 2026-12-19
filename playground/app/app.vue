<template>
  <UApp>
    <UHeader title="nuxt-agent-ui" :toggle="false">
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
