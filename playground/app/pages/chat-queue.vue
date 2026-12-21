<script setup lang="ts">
import type { ChatQueueItem, ChatQueueSection } from 'nuxt-agent-ui'

const titles = [
  'Add an Export button to the reports toolbar',
  'Build the CSV on the server',
  'Send a large report in pieces',
  'Name the file after the report and the date'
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
  { text: 'Write the release note', status: 'done', description: 'Say which columns are exported, and in what order.' },
  { text: 'Add an entry to the changelog', status: 'done' },
  { text: 'Quote the cells that hold a comma', status: 'pending', description: 'A customer name with a comma splits its row in two today.' },
  { text: 'Update the help page of the reports', status: 'pending' },
  { text: 'Add tests for an empty report', status: 'pending', description: 'No rows, one row, and a row with empty cells.' }
]

const usageItems: ChatQueueItem[] = [
  { text: 'Update the help page of the reports', status: 'pending' },
  { text: 'Add tests for an empty report', status: 'pending' },
  { text: 'Add an entry to the changelog', status: 'done' }
]
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatQueue"
      description="The agent's todo list, split into what is left and what is done."
      class="py-0 pb-6"
    />

    <div class="flex flex-col gap-10">
      <ExampleBlock title="Replay: a todo is finished every 1.4 seconds and moves to Completed, and the reply follows" :replaying="streaming" @replay="replay">
        <div class="flex max-w-sm flex-col gap-4 text-sm">
          <UChatMessage
            id="question"
            role="user"
            side="right"
            variant="soft"
            :parts="[]"
            content="Add a CSV export to the reports page."
          />
          <UChatQueue :items="items" :streaming="streaming" />
          <UChatMessage
            v-if="!streaming"
            id="reply"
            role="assistant"
            side="left"
            variant="naked"
            :parts="[]"
            content="The export is in. Every report has the button in its toolbar."
          />
        </div>
      </ExampleBlock>

      <ExampleBlock title="Running: one todo done, the second in progress">
        <UChatQueue :items="itemsAt(1)" streaming class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="Stopped: the running todo shows as pending">
        <UChatQueue :items="itemsAt(1)" class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="default-value: both sections start open">
        <UChatQueue :items="usageItems" :default-value="['todo', 'completed']" class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="Descriptions: a todo with a description opens to show it">
        <UChatQueue :items="describedItems" class="max-w-sm" />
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
          <UChatTraceLine text="Read app/pages/reports/index.vue" icon="i-lucide-file-text" />
          <UChatQueue :items="itemsAt(2)" streaming />
          <UChatTraceLine text="Ran pnpm test" icon="i-lucide-terminal" />
        </UChatTrace>
      </ExampleBlock>
    </div>
  </div>
</template>
