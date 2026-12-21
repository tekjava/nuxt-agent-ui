<script setup lang="ts">
const items = [
  { label: 'ChatTrace', to: '/chat-trace' },
  { label: 'ChatPlan', to: '/chat-plan' },
  { label: 'ChatQueue', to: '/chat-queue' },
  { label: 'ChatTask', to: '/chat-task' },
  { label: 'ChatTerminal', to: '/chat-terminal' },
  { label: 'ChatSubagent', to: '/chat-subagent' },
  { label: 'ChatConfirmation', to: '/chat-confirmation' },
  { label: 'ChatQuestionnaire', to: '/chat-questionnaire' },
  { label: 'ChatSources', to: '/chat-sources' },
  { label: 'ChatChainOfThought', to: '/chat-chain-of-thought' },
  { label: 'ChatStackTrace', to: '/chat-stack-trace' },
  { label: 'ChatTestResults', to: '/chat-test-results' }
]
</script>

<template>
  <UApp>
    <UHeader title="nuxt-agent-ui">
      <template #right>
        <UColorModeButton />
      </template>

      <template #body>
        <UNavigationMenu :items="items" orientation="vertical" class="-mx-2.5" />
      </template>
    </UHeader>

    <UMain>
      <UContainer>
        <UPage>
          <template #left>
            <UPageAside>
              <UNavigationMenu :items="items" orientation="vertical" highlight class="-mx-2.5" />
            </UPageAside>
          </template>

          <UPageBody>
            <NuxtPage />
          </UPageBody>
        </UPage>
      </UContainer>
    </UMain>
  </UApp>
</template>
