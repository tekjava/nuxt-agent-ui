<script setup lang="ts">
const commands = [{
  id: 'lint',
  command: 'pnpm lint',
  output: ['> acme-chat@0.1.0 lint', '> eslint .']
}, {
  id: 'test',
  command: 'pnpm test',
  output: [
    '> acme-chat@0.1.0 test',
    '> vitest run',
    '',
    ' ✓ lib/ai.test.ts (6 tests) 41ms',
    ' ✓ components/chat.test.tsx (9 tests) 212ms',
    '',
    ' Test Files  2 passed (2)',
    '      Tests  15 passed (15)'
  ]
}, {
  id: 'build',
  command: 'pnpm build',
  output: [
    '> acme-chat@0.1.0 build',
    '> nuxt build',
    '',
    ' ✓ Client built in 4.2s',
    ' ✓ Server built in 1.9s',
    ' ✓ Generated public .output/public',
    '',
    ' Σ Total size: 2.1 MB (512 kB gzip)'
  ]
}]

type Run = { id: string, command: string, output: string, streaming: boolean, exitCode?: number }

const finished: Run[] = commands.map(({ id, command, output }) => ({ id, command, output: output.join('\n'), streaming: false, exitCode: 0 }))

const runs = ref<Run[]>(finished)
const streaming = ref(false)

let timer: ReturnType<typeof setInterval> | undefined

function replay() {
  clearInterval(timer)

  // One frame when a command starts, one per line of output, one when it exits
  const frames = commands.flatMap(({ id, command, output }, index) => [
    ...Array.from({ length: output.length + 1 }, (_, lines) => [
      ...finished.slice(0, index),
      { id, command, output: output.slice(0, lines).join('\n'), streaming: true }
    ]),
    finished.slice(0, index + 1)
  ])

  let frame = 0
  runs.value = frames[0]!
  streaming.value = true

  timer = setInterval(() => {
    frame++

    if (frame >= frames.length) {
      clearInterval(timer)
      streaming.value = false
      return
    }

    runs.value = frames[frame]!
  }, 250)
}

// A run long enough to outgrow the block, one line at a time
const testLines = [
  '> acme-chat@0.1.0 test',
  '> vitest run',
  '',
  ...Array.from({ length: 36 }, (_, index) => ` ✓ test/components/case-${index + 1}.spec.ts (4 tests) ${12 + index}ms`),
  '',
  ' Test Files  36 passed (36)',
  '      Tests  144 passed (144)'
]

const shown = ref(testLines.length)
const testing = ref(false)
const testOutput = computed(() => testLines.slice(0, shown.value).join('\n'))

let testTimer: ReturnType<typeof setInterval> | undefined

function replayTests() {
  clearInterval(testTimer)
  shown.value = 0
  testing.value = true

  testTimer = setInterval(() => {
    shown.value++

    if (shown.value >= testLines.length) {
      clearInterval(testTimer)
      testing.value = false
    }
  }, 200)
}

function replayAll() {
  replay()
  replayTests()
}

onBeforeUnmount(() => {
  clearInterval(timer)
  clearInterval(testTimer)
})

const lintOutput = `> acme-chat@0.1.0 lint
> eslint .

app/api/chat/route.ts
  14:7  error  'model' is assigned a value but never used  no-unused-vars

components/chat.tsx
  42:5  error  React Hook useEffect has a missing dependency: 'messages'  react-hooks/exhaustive-deps

✖ 2 problems (2 errors, 0 warnings)

 ELIFECYCLE  Command failed with exit code 1.`

const longOutput = Array.from({ length: 40 }, (_, index) => ` ✓ test/components/case-${index + 1}.spec.ts (4 tests) ${12 + index}ms`).join('\n')
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatTerminal"
      description="A command the agent runs, with its output as it streams. Both panels render the same markup, one forced light and one forced dark."
      class="py-0 pb-6"
    >
      <template #links>
        <UButton
          label="Replay"
          icon="i-lucide-rotate-ccw"
          color="neutral"
          variant="subtle"
          :disabled="streaming || testing"
          @click="replayAll"
        />
      </template>
    </UPageHeader>

    <ThemePanels>
      <ExampleBlock title="Streaming: opens on the first output and closes after the command">
        <UChatTrace class="max-w-sm">
          <UChatTerminal
            v-for="run in runs"
            :key="run.id"
            :command="run.command"
            :output="run.output"
            :streaming="run.streaming"
            :exit-code="run.exitCode"
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Streaming 42 lines: follows the newest line, and stops following when you scroll up">
        <UChatTrace class="max-w-sm">
          <UChatTerminal
            command="pnpm test"
            :output="testOutput"
            :streaming="testing"
            :exit-code="testing ? undefined : 0"
            :auto-close-delay="0"
            default-open
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Running, with output so far">
        <UChatTrace class="max-w-sm">
          <UChatTerminal command="pnpm test" :output="commands[1]!.output.slice(0, 4).join('\n')" streaming />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Running, no output yet">
        <UChatTrace class="max-w-sm">
          <UChatTerminal command="pnpm build" streaming />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Exit code">
        <UChatTrace class="max-w-sm">
          <UChatTerminal command="pnpm install" :exit-code="0" />
          <UChatTerminal command="pnpm lint" :output="lintOutput" :exit-code="1" default-open />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Could not be run">
        <UChatTrace class="max-w-sm">
          <UChatTerminal command="pnpm deploy" output="spawn pnpm ENOENT" error default-open />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Long output scrolls inside the block">
        <UChatTrace class="max-w-sm">
          <UChatTerminal command="pnpm test" suffix="9s" :output="longOutput" :exit-code="0" default-open />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Custom text, icon, labels and output slot">
        <UChatTrace class="max-w-sm">
          <UChatTerminal text="Checked the Node version" icon="i-lucide-square-terminal" chevron="leading" default-open><span class="text-dimmed">$ node --version</span>{{ '\nv24.18.0' }}</UChatTerminal>
          <UChatTerminal command="pnpm lint" :exit-code="1" exited-label="{command} stopped with code {code}" />
        </UChatTrace>
      </ExampleBlock>
    </ThemePanels>
  </div>
</template>
