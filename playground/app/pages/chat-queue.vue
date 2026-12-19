<script setup lang="ts">
import type { ChatQueueItem, ChatQueueSection } from 'nuxt-agent-ui'

const titles = [
  'Add a dark variant to the theme tokens',
  'Read the theme from a cookie',
  'Add a toggle to the settings page',
  'Check contrast on the charts'
]

function itemsAt(current: number): ChatQueueItem[] {
  return titles.map((text, index) => ({
    text,
    status: index < current ? 'done' : index === current ? 'running' : 'pending'
  }))
}

const current = ref(titles.length)
const streaming = ref(false)
const items = computed(() => itemsAt(current.value))

let timer: ReturnType<typeof setInterval> | undefined

function replay() {
  clearInterval(timer)
  current.value = 0
  streaming.value = true

  timer = setInterval(() => {
    current.value++

    if (current.value >= titles.length) {
      clearInterval(timer)
      streaming.value = false
    }
  }, 1400)
}

onBeforeUnmount(() => clearInterval(timer))

const open = ref<ChatQueueSection[]>(['completed'])

const describedItems: ChatQueueItem[] = [
  { text: 'Write the migration guide', status: 'done', description: 'Cover the renamed props and the new data attributes.' },
  { text: 'Add a changeset', status: 'done' },
  { text: 'Fix the focus ring on the select trigger', status: 'pending', description: 'It is clipped by overflow-hidden on the field.' },
  { text: 'Update the registry snapshots', status: 'pending' },
  { text: 'Add tests for the combobox', status: 'pending', description: 'Typing, clearing and keyboard selection.', suffix: '3 cases' }
]
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatQueue"
      description="The agent's todo list, split into what is left and what is done. Both panels render the same markup, one forced light and one forced dark."
      class="py-0 pb-6"
    >
      <template #links>
        <UButton
          label="Replay"
          icon="i-lucide-rotate-ccw"
          color="neutral"
          variant="subtle"
          :disabled="streaming"
          @click="replay"
        />
      </template>
    </UPageHeader>

    <ThemePanels>
      <ExampleBlock title="Streaming">
        <UChatQueue :items="items" :streaming="streaming" class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="In progress">
        <UChatQueue :items="itemsAt(1)" streaming class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="Stopped: the running todo shows as pending">
        <UChatQueue :items="itemsAt(1)" class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="Descriptions">
        <UChatQueue :items="describedItems" class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="default-value: both sections start open">
        <UChatQueue :items="describedItems" :default-value="['todo', 'completed']" class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock :title="`v-model: ${open.length ? open.join(', ') : 'none'} open`">
        <UChatQueue v-model="open" :items="describedItems" class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="Description slot">
        <UChatQueue :items="describedItems" class="max-w-sm">
          <template #description="{ item, index }">
            <span class="text-default">Todo {{ index + 1 }}.</span> {{ item.description }}
          </template>
        </UChatQueue>
      </ExampleBlock>

      <ExampleBlock title="Only one section">
        <UChatQueue :items="itemsAt(0)" class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="Custom labels, icons and leading chevron">
        <UChatQueue
          :items="itemsAt(2)"
          streaming
          todo-label="{count} remaining"
          completed-label="{count} finished"
          todo-icon="i-lucide-list"
          completed-icon="i-lucide-check-check"
          pending-icon="i-lucide-minus"
          running-icon="i-lucide-play"
          done-icon="i-lucide-check"
          chevron="leading"
          class="max-w-sm"
        />
      </ExampleBlock>

      <ExampleBlock title="Inside a turn">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Read app/settings/page.tsx" icon="i-lucide-file-text" />
          <UChatQueue :items="itemsAt(2)" streaming />
          <UChatTraceLine text="Ran pnpm test" icon="i-lucide-terminal" suffix="9s">15 tests passed</UChatTraceLine>
        </UChatTrace>
      </ExampleBlock>
    </ThemePanels>
  </div>
</template>
