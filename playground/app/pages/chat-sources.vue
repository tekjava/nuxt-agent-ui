<script setup lang="ts">
import type { ChatSource } from 'nuxt-agent-ui'

const reply = 'Run pnpm create astro@latest and follow the prompts. It scaffolds the project and installs the dependencies.'

// The agent cites the install page twice, as `source-url` parts arrive
const parts = [
  { type: 'source-url' as const, sourceId: 'source-1', url: 'https://docs.astro.build/en/install-and-setup/', title: 'Install Astro' },
  { type: 'source-url' as const, sourceId: 'source-2', url: 'https://www.npmjs.com/package/create-astro', title: 'create-astro' },
  { type: 'source-url' as const, sourceId: 'source-3', url: 'https://docs.astro.build/en/install-and-setup/', title: 'Install Astro' },
  { type: 'source-url' as const, sourceId: 'source-4', url: 'https://pnpm.io/cli/create' }
]

const text = ref(reply)
const streamed = ref<ChatSource[]>(parts)
const streaming = ref(false)

let timer: ReturnType<typeof setInterval> | undefined

function replay() {
  clearInterval(timer)

  const words = reply.split(' ')
  let frame = 0

  text.value = ''
  streamed.value = []
  streaming.value = true

  timer = setInterval(() => {
    frame++

    if (frame <= words.length) {
      text.value = words.slice(0, frame).join(' ')
    } else if (frame - words.length <= parts.length) {
      streamed.value = parts.slice(0, frame - words.length)
    } else {
      clearInterval(timer)
      streaming.value = false
    }
  }, 120)
}

onBeforeUnmount(() => clearInterval(timer))

const open = ref(true)

const mixed: ChatSource[] = [
  { url: 'https://docs.astro.build/en/install-and-setup/', title: 'Install Astro' },
  { title: 'Team handbook', suffix: 'handbook.pdf', icon: 'i-lucide-file-text' },
  { url: 'javascript:alert(1)', title: 'A javascript: address, shown as text' },
  { url: '/chat-trace', title: 'A relative address, linked' }
]
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatSources"
      description="The links the agent used for a reply. Both panels render the same markup, one forced light and one forced dark."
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
      <ExampleBlock title="Streaming: the sources arrive after the reply, and the repeated one is shown once">
        <div class="flex max-w-sm flex-col gap-4 text-sm">
          <p v-if="text">
            {{ text }}
          </p>
          <UChatTrace>
            <UChatSources :sources="streamed" />
          </UChatTrace>
        </div>
      </ExampleBlock>

      <ExampleBlock title="Open from the start">
        <UChatTrace class="max-w-sm">
          <UChatSources :sources="parts" default-open />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="One source: the title is in the singular">
        <UChatTrace class="max-w-sm">
          <UChatSources :sources="parts.slice(0, 1)" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Controlled with v-model:open">
        <div class="flex max-w-sm flex-col gap-3">
          <USwitch v-model="open" label="Open" />
          <UChatTrace>
            <UChatSources v-model:open="open" :sources="parts" />
          </UChatTrace>
        </div>
      </ExampleBlock>

      <ExampleBlock title="A document, an address that is not http or https, and a relative one">
        <UChatTrace class="max-w-sm">
          <UChatSources :sources="mixed" default-open />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Custom label, icon and suffix, links in the same tab">
        <UChatTrace class="max-w-sm">
          <UChatSources
            :sources="parts"
            label="Read {count} page | Read {count} pages"
            icon="i-lucide-book-open"
            suffix="2s"
            target="_self"
            chevron="leading"
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Disabled" static="a disabled line does not open">
        <UChatTrace class="max-w-sm">
          <UChatSources :sources="parts" disabled />
        </UChatTrace>
      </ExampleBlock>
    </ThemePanels>
  </div>
</template>
