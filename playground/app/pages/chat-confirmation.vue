<script setup lang="ts">
// The states of an AI SDK tool part that asks for approval, in the order a chat goes through them
type State = 'input-available' | 'approval-requested' | 'approval-responded' | 'output-available' | 'output-denied'

const command = 'rm -rf dist'

function lineProps(state: State, approved?: boolean) {
  if (state === 'input-available') return { text: `Checking ${command}`, loading: true }
  if (state === 'approval-requested') return { text: `Run ${command}?`, description: 'The command runs in this project.' }
  if (state === 'output-denied' || approved === false) return { text: `Denied ${command}`, approved: false }
  if (state === 'approval-responded') return { text: `Running ${command}`, approved: true, streaming: true }

  return { text: `Ran ${command}`, approved: true }
}

// Replay: the agent asks, the script answers after a moment, and the request locks
const scripted = reactive({
  approve: { state: 'output-available' as State, approved: true as boolean | undefined },
  deny: { state: 'output-denied' as State, approved: false as boolean | undefined }
})
const replaying = ref(false)

let timers: ReturnType<typeof setTimeout>[] = []

function replay() {
  timers.forEach(clearTimeout)
  replaying.value = true

  scripted.approve = { state: 'input-available', approved: undefined }
  scripted.deny = { state: 'input-available', approved: undefined }

  const steps: [number, () => void][] = [
    [800, () => {
      scripted.approve.state = 'approval-requested'
      scripted.deny.state = 'approval-requested'
    }],
    [2800, () => {
      scripted.approve = { state: 'approval-responded', approved: true }
      scripted.deny = { state: 'output-denied', approved: false }
    }],
    [4300, () => {
      scripted.approve.state = 'output-available'
      replaying.value = false
    }]
  ]

  timers = steps.map(([delay, run]) => setTimeout(run, delay))
}

// Try it: the reader answers
const live = reactive({ state: 'approval-requested' as State, approved: undefined as boolean | undefined })

let liveTimer: ReturnType<typeof setTimeout> | undefined

function respond(approved: boolean) {
  live.approved = approved
  live.state = approved ? 'approval-responded' : 'output-denied'

  if (approved) {
    liveTimer = setTimeout(() => {
      live.state = 'output-available'
    }, 1500)
  }
}

function reset() {
  clearTimeout(liveTimer)
  live.state = 'approval-requested'
  live.approved = undefined
}

onBeforeUnmount(() => {
  timers.forEach(clearTimeout)
  clearTimeout(liveTimer)
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatConfirmation"
      description="A yes or no the agent asks for before a tool runs. Both panels render the same markup, one forced light and one forced dark."
      class="py-0 pb-6"
    >
      <template #links>
        <UButton
          label="Replay"
          icon="i-lucide-rotate-ccw"
          color="neutral"
          variant="subtle"
          :disabled="replaying"
          @click="replay"
        />
      </template>
    </UPageHeader>

    <ThemePanels>
      <ExampleBlock title="Replay: asked, approved after two seconds, then a plain line">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Thought for 3 seconds" icon="i-lucide-brain" />
          <UChatConfirmation icon="i-lucide-terminal" v-bind="lineProps(scripted.approve.state, scripted.approve.approved)">$ {{ command }}</UChatConfirmation>
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Replay: asked, then denied">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation icon="i-lucide-terminal" v-bind="lineProps(scripted.deny.state, scripted.deny.approved)" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Try it: answer, and the buttons are gone for good">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation icon="i-lucide-terminal" v-bind="lineProps(live.state, live.approved)" @respond="respond">$ {{ command }}</UChatConfirmation>
        </UChatTrace>
        <UButton
          label="Reset"
          size="xs"
          color="neutral"
          variant="subtle"
          class="self-start"
          :disabled="live.state === 'approval-requested'"
          @click="reset"
        />
      </ExampleBlock>

      <ExampleBlock title="Waiting, with no description and no detail">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation text="Send the email to the team?" icon="i-lucide-mail" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Answered, denied and failed">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation text="Ran rm -rf dist" icon="i-lucide-terminal" approved />
          <UChatConfirmation text="Denied git push --force" icon="i-lucide-terminal" :approved="false">Not on the main branch.</UChatConfirmation>
          <UChatConfirmation text="Failed to run pnpm deploy" icon="i-lucide-terminal" approved error>spawn pnpm ENOENT</UChatConfirmation>
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Decided by the server: loading, no buttons">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation text="Checking rm -rf /tmp/cache" icon="i-lucide-terminal" loading />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Custom labels, custom actions and the actions slot">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation text="Delete 3 files?" icon="i-lucide-trash" approve-label="Delete" deny-label="Keep" description="This cannot be undone." />
          <UChatConfirmation text="Read ~/.gitconfig?" icon="i-lucide-file-text" :actions="[{ label: 'Always allow' }, { label: 'Allow once', color: 'neutral', variant: 'soft' }, { label: 'Deny', color: 'neutral', variant: 'ghost' }]" />
          <UChatConfirmation text="Install lodash?" icon="i-lucide-package">
            <template #actions="{ approve, deny }">
              <UButton size="xs" color="neutral" variant="outline" label="No" @click="deny" />
              <UButton size="xs" label="Yes, install" icon="i-lucide-download" @click="approve" />
            </template>
          </UChatConfirmation>
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Disabled">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation text="Run pnpm publish?" icon="i-lucide-terminal" disabled />
        </UChatTrace>
      </ExampleBlock>
    </ThemePanels>
  </div>
</template>
