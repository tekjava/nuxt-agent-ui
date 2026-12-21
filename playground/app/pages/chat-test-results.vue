<script setup lang="ts">
import type { ChatTest, ChatTestSuite } from 'nuxt-agent-ui'

const suites: ChatTestSuite[] = [{
  name: 'stock.spec.ts',
  tests: [
    { name: 'counts the units on hand', status: 'passed' },
    { name: 'reserves units for an order', status: 'passed' },
    { name: 'releases a cancelled reservation', status: 'passed' }
  ]
}, {
  name: 'reorder.spec.ts',
  tests: [
    { name: 'suggests an order below the minimum', status: 'passed' },
    { name: 'leaves out an item that is on order', status: 'failed', error: 'expected [ \'bolt-m6\' ] to deeply equal []\n\n  at test/inventory/reorder.spec.ts:37:24' }
  ]
}]

const reply = 'One test does not pass. The reorder list still holds an item that already has an open order, so it would be ordered twice.'

const passing: ChatTestSuite[] = [suites[0]!, { name: 'reorder.spec.ts', tests: [suites[1]!.tests![0]!] }]

// The tool reports each suite as it finishes, then the run ends
const streamed = ref<ChatTestSuite[]>(suites)
const streaming = ref(false)
const fixed = ref(false)

// The switch is disabled while the run streams, so this shows the other result at once
watch(fixed, () => {
  streamed.value = fixed.value ? passing : suites
})

let timer: ReturnType<typeof setInterval> | undefined

function replay() {
  clearInterval(timer)

  const result = fixed.value ? passing : suites
  let frame = 0

  streamed.value = []
  streaming.value = true

  timer = setInterval(() => {
    frame++

    if (frame > result.length) {
      clearInterval(timer)
      streaming.value = false
      return
    }

    streamed.value = result.slice(0, frame)
  }, 1200)
}

onBeforeUnmount(() => clearInterval(timer))

const flat: ChatTest[] = [
  { name: 'creates a warehouse', status: 'passed' },
  { name: 'renames a warehouse', status: 'failed', error: 'expected 200, received 409' }
]

const timed: ChatTest[] = [{ ...flat[0]!, suffix: '14ms' }, { ...flat[1]!, suffix: '187ms' }]

// Three suites: one passes, one has a failed and a skipped test, one has a failed test
const apiSuites: ChatTestSuite[] = [{
  name: 'locations.spec.ts',
  tests: [
    { name: 'lists the warehouses', status: 'passed' },
    { name: 'refuses a name that is taken', status: 'passed' },
    { name: 'sorts the warehouses by distance', status: 'passed' }
  ]
}, {
  name: 'transfers.spec.ts',
  tests: [
    { name: 'moves units between two warehouses', status: 'passed' },
    { name: 'refuses to move more than is on hand', status: 'failed', error: 'expected 422, received 200\n\n  at test/inventory/transfers.spec.ts:31:10' },
    { name: 'moves a whole pallet', status: 'skipped' }
  ]
}, {
  name: 'import.spec.ts',
  tests: [
    { name: 'reads a file of items', status: 'passed' },
    { name: 'stops a file that is too large', status: 'failed', error: 'Test timed out in 5000ms.\n\n  at test/inventory/import.spec.ts:19:3' }
  ]
}]

const long: ChatTest[] = [{
  name: 'renders the stock table',
  status: 'failed',
  error: `Snapshot mismatch\n\n${Array.from({ length: 30 }, (_, index) => `${index % 2 ? '+' : '-'} <tr><td>Item ${1000 + index}</td><td>${index * 12} units</td></tr>`).join('\n')}`
}]
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatTestResults"
      description="A test run by the agent, with its suites and failures."
      class="py-0 pb-6"
    />

    <div class="flex flex-col gap-10">
      <ExampleBlock title="Replay: the suites arrive one by one, the first failure opens the run, and the reply follows" :replaying="streaming" @replay="replay">
        <div class="flex max-w-xl flex-col gap-4 text-sm">
          <UChatMessage
            id="question"
            role="user"
            side="right"
            variant="soft"
            :parts="[]"
            content="Run the inventory tests."
          />
          <UChatTrace>
            <UChatTestResults command="pnpm test inventory" :suites="streamed" :streaming="streaming" />
          </UChatTrace>
          <UChatMessage
            v-if="!streaming && !fixed"
            id="reply"
            role="assistant"
            side="left"
            variant="naked"
            :parts="[]"
            :content="reply"
          />
        </div>
        <USwitch v-model="fixed" label="Every test passes" :disabled="streaming" class="mt-4" />
      </ExampleBlock>

      <ExampleBlock title="A failure: the run, its suite and the failed test start open">
        <UChatTrace class="max-w-xl">
          <UChatTestResults command="pnpm test inventory" :suites="suites" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Every test passed: closed, open it to see the suites">
        <UChatTrace class="max-w-xl">
          <UChatTestResults command="pnpm test inventory" :suites="passing" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="No suites: the tests sit under the run">
        <UChatTrace class="max-w-xl">
          <UChatTestResults :tests="flat" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Suites: only those with a failure start open, and a skipped test says so">
        <UChatTrace class="max-w-xl">
          <UChatTestResults :suites="apiSuites" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Durations: a suffix on the run and on each test">
        <UChatTrace class="max-w-xl">
          <UChatTestResults :tests="timed" suffix="0.4s" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="A long error: the block scrolls and can take focus">
        <UChatTrace class="max-w-xl">
          <UChatTestResults :tests="long" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Running" static="the state is fixed and there is nothing to open yet">
        <UChatTrace class="max-w-xl">
          <UChatTestResults command="pnpm test inventory" streaming />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="The command could not be run" static="the state is fixed and there is nothing to open">
        <UChatTrace class="max-w-xl">
          <UChatTestResults command="pnpm test inventory" error />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="autoOpen off: a failed run stays closed">
        <UChatTrace class="max-w-xl">
          <UChatTestResults command="pnpm test inventory" :suites="suites" :auto-open="false" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Custom labels, icons and leading chevron">
        <UChatTrace class="max-w-xl">
          <UChatTestResults
            :suites="apiSuites"
            ran-label="Tests: {counts}"
            suite-label="{name} ({counts})"
            icon="i-lucide-test-tube"
            suite-icon="i-lucide-file"
            passed-icon="i-lucide-circle-check"
            failed-icon="i-lucide-circle-x"
            chevron="leading"
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Card variant">
        <UChatTrace class="max-w-xl">
          <UChatTestResults variant="card" command="pnpm test inventory" :suites="suites" />
        </UChatTrace>
      </ExampleBlock>
    </div>
  </div>
</template>
