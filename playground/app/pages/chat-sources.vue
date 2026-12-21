<script setup lang="ts">
import type { ChatSource } from 'nuxt-agent-ui'

const reply = 'Install @nuxt/ui, add it to the modules of nuxt.config.ts, then import tailwindcss and @nuxt/ui in your main CSS file.'

// The agent cites the installation page twice, as `source-url` parts arrive
const parts = [
  { type: 'source-url' as const, sourceId: 'source-1', url: 'https://ui.nuxt.com/docs/getting-started/installation/nuxt', title: 'Installation' },
  { type: 'source-url' as const, sourceId: 'source-2', url: 'https://www.npmjs.com/package/@nuxt/ui', title: '@nuxt/ui' },
  { type: 'source-url' as const, sourceId: 'source-3', url: 'https://ui.nuxt.com/docs/getting-started/installation/nuxt', title: 'Installation' },
  { type: 'source-url' as const, sourceId: 'source-4', url: 'https://nuxt.com/docs/getting-started/styling', title: 'Styling' }
]

const streamed = ref<ChatSource[]>(parts)
const streaming = ref(false)

let timer: ReturnType<typeof setInterval> | undefined

function replay() {
  clearInterval(timer)

  let frame = 0

  streamed.value = []
  streaming.value = true

  timer = setInterval(() => {
    frame++
    streamed.value = parts.slice(0, frame)

    if (frame >= parts.length) {
      clearInterval(timer)
      streaming.value = false
    }
  }, 600)
}

onBeforeUnmount(() => clearInterval(timer))

const open = ref(true)

// The same page written twice: with and without the slash after the host
const slashed: ChatSource[] = [
  { url: 'https://ui.nuxt.com', title: 'Nuxt UI' },
  { url: 'https://ui.nuxt.com/', title: 'Nuxt UI' }
]

const mixed: ChatSource[] = [
  { url: 'https://ui.nuxt.com/docs/getting-started/installation/nuxt', title: 'Installation' },
  { url: 'https://nuxt.com/docs/getting-started/styling' },
  { title: 'Design notes', suffix: 'design-notes.pdf', icon: 'i-lucide-file-text' },
  { url: 'javascript:alert(1)', title: 'An address with the javascript: scheme, which stays text' },
  { url: '/chat-trace', title: 'A relative address, which is a link' }
]
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatSources"
      description="The links the agent used for a reply."
      class="py-0 pb-6"
    />

    <div class="flex flex-col gap-10">
      <ExampleBlock title="Replay: a source every 0.6 seconds, the page cited twice is shown once, and the reply follows" :replaying="streaming" @replay="replay">
        <div class="flex max-w-sm flex-col gap-4 text-sm">
          <UChatMessage
            id="question"
            role="user"
            side="right"
            variant="soft"
            :parts="[]"
            content="How do I add Nuxt UI to a Nuxt app?"
          />
          <UChatTrace>
            <UChatSources :sources="streamed" default-open />
          </UChatTrace>
          <UChatMessage
            v-if="!streaming"
            id="reply"
            role="assistant"
            side="left"
            variant="naked"
            :parts="[]"
            :content="reply"
          />
        </div>
      </ExampleBlock>

      <ExampleBlock title="Closed, the default">
        <UChatTrace class="max-w-sm">
          <UChatSources :sources="parts" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Two addresses that differ only by a trailing slash are one source">
        <UChatTrace class="max-w-sm">
          <UChatSources :sources="slashed" default-open />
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

      <ExampleBlock title="A source with no title, a document, an address that is not http or https, and a relative one">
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
    </div>
  </div>
</template>
