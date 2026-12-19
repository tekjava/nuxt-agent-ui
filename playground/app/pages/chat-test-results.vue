<script setup lang="ts">
import type { ChatTest, ChatTestSuite } from 'nuxt-agent-ui'

const suites: ChatTestSuite[] = [{
  name: 'cart.test.ts',
  tests: [
    { name: 'adds an item', status: 'passed' },
    { name: 'removes an item', status: 'passed' },
    { name: 'applies a discount code', status: 'passed' }
  ]
}, {
  name: 'payment.test.ts',
  tests: [
    { name: 'charges the saved card', status: 'passed' },
    { name: 'retries a declined card', status: 'failed', error: 'Expected 2 charge attempts, received 1\n\n  at Object.<anonymous> (src/payment.test.ts:58:22)' },
    { name: 'refunds a charge', status: 'skipped' }
  ]
}]

const passing: ChatTestSuite[] = [suites[0]!, { name: 'payment.test.ts', tests: [suites[1]!.tests![0]!] }]

// The tool reports each suite as it finishes, then the run ends
const streamed = ref<ChatTestSuite[]>(suites)
const streaming = ref(false)
const fixed = ref(false)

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
  { name: 'creates a user', status: 'passed', suffix: '18ms' },
  { name: 'updates a user profile', status: 'failed', error: 'Expected status 200, received 500', suffix: '204ms' },
  { name: 'deletes a user', status: 'skipped' }
]

const long: ChatTest[] = [{
  name: 'renders the invoice table',
  status: 'failed',
  error: `Snapshot mismatch\n\n${Array.from({ length: 30 }, (_, index) => `${index % 2 ? '+' : '-'} <tr><td>Invoice ${1000 + index}</td><td>${index * 12}.00</td></tr>`).join('\n')}`
}]
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatTestResults"
      description="A test run by the agent, with its suites and failures. Both panels render the same markup, one forced light and one forced dark."
      class="py-0 pb-6"
    >
      <template #links>
        <USwitch v-model="fixed" label="Every test passes" :disabled="streaming" />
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
      <ExampleBlock title="Streaming: the suites arrive one by one, and the first failure opens the run">
        <UChatTrace class="max-w-sm">
          <UChatTestResults command="pnpm test checkout" :suites="streamed" :streaming="streaming" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="A failure: the run, its suite and the failed test start open">
        <UChatTrace class="max-w-sm">
          <UChatTestResults command="pnpm test checkout" :suites="suites" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Every test passed: closed, open it to see the suites">
        <UChatTrace class="max-w-sm">
          <UChatTestResults command="pnpm test checkout" :suites="passing" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="No suites, with durations">
        <UChatTrace class="max-w-sm">
          <UChatTestResults :tests="flat" suffix="0.4s" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="A long error: the block scrolls and can take focus">
        <UChatTrace class="max-w-sm">
          <UChatTestResults :tests="long" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Running" static="the state is fixed and there is nothing to open yet">
        <UChatTrace class="max-w-sm">
          <UChatTestResults command="pnpm test checkout" streaming />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="The command could not be run" static="the state is fixed and there is nothing to open">
        <UChatTrace class="max-w-sm">
          <UChatTestResults command="pnpm test checkout" error />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="autoOpen off: a failed run stays closed">
        <UChatTrace class="max-w-sm">
          <UChatTestResults command="pnpm test checkout" :suites="suites" :auto-open="false" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Custom labels, icons and leading chevron">
        <UChatTrace class="max-w-sm">
          <UChatTestResults
            :suites="suites"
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
    </ThemePanels>
  </div>
</template>
