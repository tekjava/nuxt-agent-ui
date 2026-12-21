<script setup lang="ts">
import type { ChatStackTraceFrame } from 'nuxt-agent-ui'

const stack = `TypeError: Cannot read properties of null (reading 'toFixed')
    at formatTotal (server/utils/invoice.ts:42:23)
    at exportInvoices (scripts/export-invoices.ts:18:15)
    at ModuleJob.run (node:internal/modules/esm/module_job:271:25)
    at async onImport.tracePromise.__proto__ (node:internal/modules/esm/loader:547:26)
    at async asyncRunEntryPointWithESMLoader (node:internal/modules/run_main:116:5)
    at process.processTicksAndRejections (node:internal/process/task_queues:105:5)`

const fetched = `Fetched 312 invoices from the billing service

  paid       287
  open        21
  draft        4

Saved to .data/invoices.json`

const reply = 'The invoices were fetched, but the export stopped in formatTotal. A draft invoice has no total yet, so there is nothing to format.'

// The same error from a workspace: the first path is too long for the row and is cut to its last parts after .../
const longStack = `TypeError: Cannot read properties of null (reading 'toFixed')
    at formatTotal (packages/billing/server/utils/invoices/formatTotal.ts:42:23)
    at exportInvoices (scripts/export-invoices.ts:18:15)
    at ModuleJob.run (node:internal/modules/esm/module_job:271:25)`

// A recursion that never ends: more frames than the component reads
const deepStack = `RangeError: Maximum call stack size exceeded
${Array.from({ length: 1250 }, () => '    at walk (src/tree.ts:14:10)').join('\n')}`

// Two commands: the first succeeds, the second throws
type Call = { id: string, command: string, state: 'running' | 'done' | 'error' }

const done: Call[] = [
  { id: 'fetch', command: 'pnpm run invoices:fetch', state: 'done' },
  { id: 'export', command: 'pnpm run invoices:export', state: 'error' }
]

const calls = ref<Call[]>(done)
const streaming = ref(false)

let timer: ReturnType<typeof setInterval> | undefined

function replay() {
  clearInterval(timer)

  const frames: Call[][] = [
    [{ ...done[0]!, state: 'running' }],
    [done[0]!, { ...done[1]!, state: 'running' }],
    done
  ]
  let frame = 0

  calls.value = frames[0]!
  streaming.value = true

  timer = setInterval(() => {
    frame++

    if (frame >= frames.length) {
      clearInterval(timer)
      streaming.value = false
      return
    }

    calls.value = frames[frame]!
  }, 1200)
}

onBeforeUnmount(() => clearInterval(timer))

// What `frameTo` would open in an editor: here it only records the frame the reader chose
const chosen = ref<string>()

function frameTo(frame: ChatStackTraceFrame) {
  return frame.file ? `#${frame.file}:${frame.line}` : undefined
}

const pythonFrames: ChatStackTraceFrame[] = [
  { text: 'File "billing/export.py", line 42, in format_total', name: 'format_total', file: 'billing/export.py', line: 42 },
  { text: 'File "billing/export.py", line 18, in main', name: 'main', file: 'billing/export.py', line: 18 },
  { text: 'File "site-packages/click/core.py", line 1157, in __call__', internal: true },
  { text: 'File "site-packages/click/core.py", line 783, in invoke', internal: true }
]

const messageOnly = 'The billing service answered 503 for GET /invoices?status=draft after 3 attempts'
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatStackTrace"
      description="A failed tool call and its stack frames."
      class="py-0 pb-6"
    />

    <div class="flex flex-col gap-10">
      <ExampleBlock title="Replay: the second command throws and its line becomes a stack trace, and the reply follows" :replaying="streaming" @replay="replay">
        <div class="flex max-w-sm flex-col gap-4 text-sm">
          <UChatMessage
            id="question"
            role="user"
            side="right"
            variant="soft"
            :parts="[]"
            content="Fetch the invoices and export them."
          />
          <UChatTrace>
            <template v-for="call in calls" :key="call.id">
              <UChatStackTrace v-if="call.state === 'error'" :stack="stack" />
              <UChatTerminal
                v-else
                :command="call.command"
                :output="call.state === 'done' ? fetched : undefined"
                :streaming="call.state === 'running'"
                :exit-code="call.state === 'done' ? 0 : undefined"
              />
            </template>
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

      <ExampleBlock title="A long path is shortened: the first frame is cut to its last parts after .../, with the whole place in its tooltip">
        <UChatTrace class="max-w-sm">
          <UChatStackTrace :stack="longStack" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Frame links: frameTo gives each of your frames a target">
        <div class="flex max-w-sm flex-col gap-3">
          <UChatTrace @click="chosen = ($event.target as HTMLElement).closest('a')?.getAttribute('href') ?? chosen">
            <UChatStackTrace :stack="stack" :frame-to="frameTo" />
          </UChatTrace>
          <p class="text-xs text-dimmed">
            {{ chosen ? `Last frame followed: ${chosen.slice(1)}` : 'Follow a frame to see its target here.' }}
          </p>
        </div>
      </ExampleBlock>

      <ExampleBlock title="Closed from the start">
        <UChatTrace class="max-w-sm">
          <UChatStackTrace :stack="stack" :default-open="false" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="More frames than are read: the first 1000, then a line that counts the other 250">
        <UChatTrace class="max-w-sm">
          <UChatStackTrace :stack="deepStack" :default-open="false" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Only a message: what the AI SDK sends by default">
        <UChatTrace class="max-w-sm">
          <UChatStackTrace :stack="messageOnly" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Another format: message and frames given as props">
        <UChatTrace class="max-w-sm">
          <UChatStackTrace
            message="TypeError: unsupported format string passed to NoneType.__format__"
            :frames="pythonFrames"
            internal-label="{count} library frame | {count} library frames"
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Custom text, suffix, icons and leading chevron">
        <UChatTrace class="max-w-sm">
          <UChatStackTrace
            :stack="stack"
            text="Could not run pnpm run invoices:export"
            icon="i-lucide-terminal"
            frame-icon="i-lucide-file"
            internal-icon="i-lucide-package"
            chevron="leading"
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Disabled" static="a disabled line does not open or close">
        <UChatTrace class="max-w-sm">
          <UChatStackTrace :stack="stack" disabled />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Card variant">
        <UChatTrace class="max-w-sm">
          <UChatStackTrace variant="card" :stack="stack" />
        </UChatTrace>
      </ExampleBlock>
    </div>
  </div>
</template>
