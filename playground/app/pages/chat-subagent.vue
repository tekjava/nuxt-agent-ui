<script setup lang="ts">
import type { ChatTraceItem } from 'nuxt-agent-ui'

const steps = [{
  command: 'grep -rn sendDigest server',
  output: 'server/tasks/digest.ts:21:  await sendDigest(row.email, row.topic)'
}, {
  command: 'sed -n 19,21p server/tasks/digest.ts',
  output: 'const rows = await db.select().from(subscriptions)\nfor (const row of rows) {\n  await sendDigest(row.email, row.topic)'
}, {
  command: 'grep -c "digest sent" logs/nightly.log',
  output: '3186'
}]

const prompt = 'Find out why the nightly digest reaches some people twice.'
const report = 'The job loops over subscriptions and not over people, so someone with two topics gets two emails. Last night it sent 3,186.'

// How many commands have finished. The next one is running until the subagent reports
const done = ref(steps.length)
const streaming = ref(false)
const started = computed(() => steps.slice(0, streaming.value ? done.value + 1 : done.value))

let timer: ReturnType<typeof setInterval> | undefined

function replay() {
  clearInterval(timer)
  done.value = 0
  streaming.value = true

  timer = setInterval(() => {
    done.value++

    if (done.value >= steps.length) {
      clearInterval(timer)
      streaming.value = false
    }
  }, 1000)
}

onBeforeUnmount(() => clearInterval(timer))

// A tool call of the subagent is a plain line: a spinner while it runs, the check once it is done
const ran = (command: string): ChatTraceItem => ({ text: `Ran ${command}`, icon: 'i-lucide-circle-check' })
const running = (command: string): ChatTraceItem => ({ text: `Running ${command}`, loading: true, streaming: true })

const ranItems = steps.slice(0, 2).map(step => ran(step.command))
const runningItems = [ran(steps[0]!.command), running(steps[1]!.command)]
const failedItems: ChatTraceItem[] = [ran(steps[0]!.command), { text: `Failed to run ${steps[1]!.command}`, error: true }]
const notedItems = steps.map(step => ({ ...ran(step.command), content: step.output }))
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatSubagent"
      description="A subagent run, with its tool calls and result."
      class="py-0 pb-6"
    />

    <div class="flex flex-col gap-10">
      <ExampleBlock title="Replay: a command every second, a spinner on the one that runs and a check on each one done, then the result and the reply" :replaying="streaming" @replay="replay">
        <div class="flex max-w-sm flex-col gap-4 text-sm">
          <UChatMessage
            id="question"
            role="user"
            side="right"
            variant="soft"
            :parts="[]"
            content="Why do some people get the nightly digest twice?"
          />
          <UChatTrace>
            <UChatSubagent
              :text="streaming ? 'Running the log reader' : 'Ran the log reader'"
              :loading="streaming"
              :streaming="streaming"
              :result="streaming ? undefined : report"
            >
              <template v-for="(step, index) in started" :key="step.command">
                <UChatTerminal
                  v-if="index < done"
                  :command="step.command"
                  :output="step.output"
                  :exit-code="0"
                  icon="i-lucide-circle-check"
                />
                <UChatTraceLine v-else :text="`Running ${step.command}`" loading streaming />
              </template>
            </UChatSubagent>
          </UChatTrace>
          <UChatMessage
            v-if="!streaming"
            id="reply"
            role="assistant"
            side="left"
            variant="naked"
            :parts="[]"
            content="The digest job sends one email for each subscription. Group the rows by address first, and each person gets a single digest with all of their topics."
          />
        </div>
      </ExampleBlock>

      <ExampleBlock title="Done: one tool call, a plain line with the check">
        <UChatTrace class="max-w-sm">
          <UChatSubagent text="Ran the log reader" :items="[ranItems[0]!]" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Running: the tool calls so far, the last one with a spinner">
        <UChatTrace class="max-w-sm">
          <UChatSubagent text="Running the log reader" loading streaming :items="runningItems" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Started, nothing to show yet">
        <UChatTrace class="max-w-sm">
          <UChatSubagent text="Running the log reader" loading streaming />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Details: model, tools, prompt and duration">
        <UChatTrace class="max-w-sm">
          <UChatSubagent
            text="Ran the log reader"
            suffix="36s"
            model="anthropic/claude-haiku-5-5"
            :tools="['shell']"
            :prompt="prompt"
            :items="ranItems"
            result="One email goes out for each subscription."
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Failed: the tool call that failed has the error icon">
        <UChatTrace class="max-w-sm">
          <UChatSubagent text="The log reader stopped" error :items="failedItems" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Closed by default, custom icon, slots">
        <UChatTrace class="max-w-sm">
          <UChatSubagent
            text="Ran the log reader"
            icon="i-lucide-bot"
            chevron="leading"
            :default-open="false"
            :items="notedItems"
          >
            <template #prompt>
              <span class="text-default">Task.</span> {{ prompt }}
            </template>
            <template #content="{ item, index }">
              <span class="text-dimmed">Call {{ index + 1 }}.</span> {{ item.content }}
            </template>
            <template #result>
              <span class="text-default">{{ report }}</span>
            </template>
          </UChatSubagent>
        </UChatTrace>
      </ExampleBlock>
    </div>
  </div>
</template>
