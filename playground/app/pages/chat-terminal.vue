<script setup lang="ts">
const commands = [{
  id: 'typecheck',
  command: 'pnpm typecheck',
  output: ['> field-notes@1.4.0 typecheck', '> vue-tsc --noEmit']
}, {
  id: 'test',
  command: 'pnpm test',
  output: [
    '> field-notes@1.4.0 test',
    '> vitest run',
    '',
    ' ✓ test/utils/slug.spec.ts (5 tests) 18ms',
    ' ✓ test/components/NoteCard.spec.ts (7 tests) 164ms',
    '',
    ' Test Files  2 passed (2)',
    '      Tests  12 passed (12)'
  ]
}, {
  id: 'build',
  command: 'pnpm build',
  output: [
    '> field-notes@1.4.0 build',
    '> nuxt build',
    '',
    'ℹ Building client...',
    '✔ Client built in 3812ms',
    'ℹ Building server...',
    '✔ Server built in 2140ms',
    '✔ Generated public .output/public',
    '',
    'Σ Total size: 2.31 MB (571 kB gzip)',
    '✔ You can preview this build using node .output/server/index.mjs'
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
  }, 200)
}

// A run long enough to outgrow the block, one line at a time
const testLines = [
  '> field-notes@1.4.0 test',
  '> vitest run',
  '',
  ...Array.from({ length: 36 }, (_, index) => ` ✓ test/notes/note-${index + 1}.spec.ts (4 tests) ${12 + index}ms`),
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

onBeforeUnmount(() => {
  clearInterval(timer)
  clearInterval(testTimer)
})

const lintOutput = `> field-notes@1.4.0 lint
> eslint .

server/api/notes.get.ts
  9:9  error  'limit' is assigned a value but never used  @typescript-eslint/no-unused-vars

app/components/NoteCard.vue
  31:7  error  Elements in iteration expect to have 'v-bind:key' directives  vue/require-v-for-key

✖ 2 problems (2 errors, 0 warnings)

 ELIFECYCLE  Command failed with exit code 1.`

const longOutput = Array.from({ length: 40 }, (_, index) => ` ✓ test/notes/note-${index + 1}.spec.ts (4 tests) ${12 + index}ms`).join('\n')
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatTerminal"
      description="A command the agent runs, with its output as it streams."
      class="py-0 pb-6"
    />

    <div class="flex flex-col gap-10">
      <ExampleBlock title="Replay: each command opens on its first output and closes after it exits, and the reply follows" :replaying="streaming" @replay="replay">
        <div class="flex max-w-xl flex-col gap-4 text-sm">
          <UChatMessage
            id="question"
            role="user"
            side="right"
            variant="soft"
            :parts="[]"
            content="Check the types, run the tests and build the app."
          />
          <UChatTrace>
            <UChatTerminal
              v-for="run in runs"
              :key="run.id"
              :command="run.command"
              :output="run.output"
              :streaming="run.streaming"
              :exit-code="run.exitCode"
            />
          </UChatTrace>
          <UChatMessage
            v-if="!streaming"
            id="reply"
            role="assistant"
            side="left"
            variant="naked"
            :parts="[]"
            content="The types and all 12 tests pass, and the build is 2.31 MB."
          />
        </div>
      </ExampleBlock>

      <ExampleBlock title="Streaming 42 lines: follows the newest line, and stops following when you scroll up" :replaying="testing" @replay="replayTests">
        <UChatTrace class="max-w-xl">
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
        <UChatTrace class="max-w-xl">
          <UChatTerminal command="pnpm test" :output="commands[1]!.output.slice(0, 4).join('\n')" streaming />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Running, no output yet">
        <UChatTrace class="max-w-xl">
          <UChatTerminal command="pnpm build" streaming />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Exit code: any code other than 0 is a failure">
        <UChatTrace class="max-w-xl">
          <UChatTerminal command="pnpm install" :exit-code="0" />
          <UChatTerminal command="pnpm lint" :output="lintOutput" :exit-code="1" default-open />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Could not be run">
        <UChatTrace class="max-w-xl">
          <UChatTerminal command="pnpm release" output="spawn pnpm ENOENT" error default-open />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Long output scrolls inside the block">
        <UChatTrace class="max-w-xl">
          <UChatTerminal command="pnpm test" :output="longOutput" :exit-code="0" default-open />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Custom text, icon, labels and output slot">
        <UChatTrace class="max-w-xl">
          <UChatTerminal text="Read the pnpm version" icon="i-lucide-square-terminal" chevron="leading" default-open><span class="text-dimmed">$ pnpm --version</span>{{ '\n10.12.1' }}</UChatTerminal>
          <UChatTerminal command="pnpm lint" :exit-code="1" exited-label="{command} stopped with code {code}" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Card variant: the card body scrolls, and the block in it has no height limit">
        <UChatTrace class="max-w-xl">
          <UChatTerminal variant="card" command="pnpm test" :output="longOutput" :exit-code="0" default-open />
        </UChatTrace>
      </ExampleBlock>
    </div>
  </div>
</template>
