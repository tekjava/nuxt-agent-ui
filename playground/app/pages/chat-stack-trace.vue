<script setup lang="ts">
import type { ChatStackTraceFrame } from 'nuxt-agent-ui'

const stack = `TypeError: Cannot read properties of undefined (reading 'email')
    at seedUsers (prisma/seed.ts:27:34)
    at main (prisma/seed.ts:51:9)
    at Module._compile (node:internal/modules/cjs/loader:1554:14)
    at Object.transformer (node_modules/tsx/dist/register.cjs:3:1104)
    at Module.load (node:internal/modules/cjs/loader:1289:32)
    at process.processTicksAndRejections (node:internal/process/task_queues:105:5)`

const migrated = `Database reset successful

The following migrations have been applied:

migrations/
  20260912_init/
  20260920_add_profiles/`

// A recursion that never ends: more frames than the component reads
const deepStack = `RangeError: Maximum call stack size exceeded
${Array.from({ length: 1250 }, () => '    at walk (src/tree.ts:14:10)').join('\n')}`

// Two commands: the first succeeds, the second throws
type Call = { id: string, command: string, state: 'running' | 'done' | 'error' }

const done: Call[] = [
  { id: 'reset', command: 'pnpm prisma migrate reset --skip-seed', state: 'done' },
  { id: 'seed', command: 'pnpm prisma db seed', state: 'error' }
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
  { text: 'File "app/seed.py", line 27, in seed_users', name: 'seed_users', file: 'app/seed.py', line: 27 },
  { text: 'File "app/seed.py", line 51, in main', name: 'main', file: 'app/seed.py', line: 51 },
  { text: 'File "site-packages/sqlalchemy/orm/session.py", line 2262, in execute', internal: true },
  { text: 'File "site-packages/sqlalchemy/engine/base.py", line 1416, in execute', internal: true }
]

const messageOnly = 'ERR_PNPM_OUTDATED_LOCKFILE  Cannot install with "frozen-lockfile" because pnpm-lock.yaml is not up to date with package.json'
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatStackTrace"
      description="A failed tool call and its stack frames. Both panels render the same markup, one forced light and one forced dark."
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
      <ExampleBlock title="Streaming: the second command throws and its line becomes a stack trace">
        <UChatTrace class="max-w-sm">
          <template v-for="call in calls" :key="call.id">
            <UChatStackTrace v-if="call.state === 'error'" :stack="stack" />
            <UChatTerminal
              v-else
              :command="call.command"
              :output="call.state === 'done' ? migrated : undefined"
              :streaming="call.state === 'running'"
              :exit-code="call.state === 'done' ? 0 : undefined"
            />
          </template>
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
            message="KeyError: 'email'"
            :frames="pythonFrames"
            internal-label="{count} library frame | {count} library frames"
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Custom text, suffix, icons and leading chevron">
        <UChatTrace class="max-w-sm">
          <UChatStackTrace
            :stack="stack"
            text="Failed to run pnpm prisma db seed"
            suffix="1.2s"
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
    </ThemePanels>
  </div>
</template>
