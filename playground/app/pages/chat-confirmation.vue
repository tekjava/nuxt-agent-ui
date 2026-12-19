<script setup lang="ts">
// One request, as an AI SDK tool part would carry it: asked, answered, then run
type Request = { asked: boolean, approved?: boolean, running: boolean }

const request = (asked = true): Request => reactive({ asked, approved: undefined, running: false })

const timers = new Map<Request, ReturnType<typeof setTimeout>[]>()

function later(target: Request, delay: number, run: () => void) {
  timers.set(target, [...(timers.get(target) ?? []), setTimeout(run, delay)])
}

function cancel(target: Request) {
  timers.get(target)?.forEach(clearTimeout)
  timers.delete(target)
}

// The reader's answer, or the script's. An approved tool runs for a moment
function answer(target: Request, approved: boolean) {
  cancel(target)
  target.asked = true
  target.approved = approved
  target.running = approved

  if (approved) {
    later(target, 1500, () => {
      target.running = false
    })
  }
}

// The caller writes every text: the component adds no verb of its own, so each state is a whole sentence
type Texts = { ask: string, running: string, done: string, denied: string, checking?: string }

const command = (name: string): Texts => ({ ask: `Run ${name}?`, running: `Running ${name}`, done: `Ran ${name}`, denied: `Denied ${name}`, checking: `Checking ${name}` })

const texts = {
  clean: command('rm -rf dist'),
  push: command('git push --force'),
  email: { ask: 'Send the email to the team?', running: 'Sending the email to the team', done: 'Sent the email to the team', denied: 'Did not send the email to the team' },
  files: { ask: 'Delete 3 files?', running: 'Deleting 3 files', done: 'Deleted 3 files', denied: 'Kept the 3 files' },
  config: { ask: 'Read ~/.gitconfig?', running: 'Reading ~/.gitconfig', done: 'Read ~/.gitconfig', denied: 'Did not read ~/.gitconfig' },
  install: { ask: 'Install lodash?', running: 'Installing lodash', done: 'Installed lodash', denied: 'Did not install lodash' }
} satisfies Record<string, Texts>

function lineProps(target: Request, text: Texts) {
  if (!target.asked) return { text: text.checking ?? text.ask, loading: true }
  if (target.approved === undefined) return { text: text.ask }
  if (!target.approved) return { text: text.denied, approved: false }
  if (target.running) return { text: text.running, approved: true, streaming: true }

  return { text: text.done, approved: true }
}

const scripted = { approve: request(), deny: request() }
const examples = {
  live: request(),
  bare: request(),
  labels: request(),
  actions: request(),
  slot: request()
}

answer(scripted.approve, true)
answer(scripted.deny, false)
cancel(scripted.approve)
scripted.approve.running = false

const replaying = ref(false)

// Replay: the agent asks, and the script answers after two seconds unless the reader was faster
function replay() {
  replaying.value = true

  for (const [target, approved] of [[scripted.approve, true], [scripted.deny, false]] as const) {
    cancel(target)
    Object.assign(target, { asked: false, approved: undefined, running: false })

    later(target, 800, () => {
      target.asked = true
    })
    later(target, 2800, () => answer(target, approved))
  }

  setTimeout(() => {
    replaying.value = false
  }, 4400)
}

function reset() {
  for (const target of Object.values(examples)) {
    cancel(target)
    Object.assign(target, { asked: true, approved: undefined, running: false })
  }
}

const isAnswered = computed(() => Object.values(examples).some(target => target.approved !== undefined))

onBeforeUnmount(() => [...timers.keys()].forEach(cancel))
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatConfirmation"
      description="A yes or no the agent asks for before a tool runs. Both panels render the same markup, one forced light and one forced dark. Every example answers to its buttons unless it says it is static."
      class="py-0 pb-6"
    >
      <template #links>
        <UButton
          label="Reset answers"
          color="neutral"
          variant="subtle"
          :disabled="!isAnswered"
          @click="reset"
        />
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
      <ExampleBlock title="Replay: asked, approved after two seconds, then a plain line. Answer first if you are faster">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Thought for 3 seconds" icon="i-lucide-brain" />
          <UChatConfirmation
            icon="i-lucide-terminal"
            description="The command runs in this project."
            v-bind="lineProps(scripted.approve, texts.clean)"
            @respond="answer(scripted.approve, $event)"
          >
            <span>$ rm -rf dist</span>
          </UChatConfirmation>
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Replay: asked, then denied after two seconds">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation
            icon="i-lucide-terminal"
            description="The command runs in this project."
            v-bind="lineProps(scripted.deny, texts.push)"
            @respond="answer(scripted.deny, $event)"
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Try it: answer, and the buttons are gone for good">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation
            icon="i-lucide-terminal"
            description="The command runs in this project."
            v-bind="lineProps(examples.live, texts.clean)"
            @respond="answer(examples.live, $event)"
          >
            <span>$ rm -rf dist</span>
          </UChatConfirmation>
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="With no description and no detail">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation icon="i-lucide-mail" v-bind="lineProps(examples.bare, texts.email)" @respond="answer(examples.bare, $event)" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Custom labels">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation
            icon="i-lucide-trash"
            approve-label="Delete"
            deny-label="Keep"
            description="This cannot be undone."
            v-bind="lineProps(examples.labels, texts.files)"
            @respond="answer(examples.labels, $event)"
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Custom actions: each button brings its own click handler">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation
            icon="i-lucide-file-text"
            v-bind="lineProps(examples.actions, texts.config)"
            :actions="[
              { label: 'Always allow', onClick: () => answer(examples.actions, true) },
              { label: 'Allow once', color: 'neutral', variant: 'soft', onClick: () => answer(examples.actions, true) },
              { label: 'Deny', color: 'neutral', variant: 'ghost', onClick: () => answer(examples.actions, false) }
            ]"
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Actions slot, with approve and deny from the slot props">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation icon="i-lucide-package" v-bind="lineProps(examples.slot, texts.install)" @respond="answer(examples.slot, $event)">
            <template #actions="{ approve, deny }">
              <UButton
                size="xs"
                color="neutral"
                variant="outline"
                label="No"
                @click="deny"
              />
              <UButton
                size="xs"
                label="Yes, install"
                icon="i-lucide-download"
                @click="approve"
              />
            </template>
          </UChatConfirmation>
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Answered, denied and failed" static="already answered, only the lines with a detail expand">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation text="Ran rm -rf dist" icon="i-lucide-terminal" approved />
          <UChatConfirmation text="Denied git push --force" icon="i-lucide-terminal" :approved="false">
            <span>Not on the main branch.</span>
          </UChatConfirmation>
          <UChatConfirmation text="Failed to run pnpm deploy" icon="i-lucide-terminal" approved error>
            <span>spawn pnpm ENOENT</span>
          </UChatConfirmation>
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Decided by the server" static="loading, so there are no buttons">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation text="Checking rm -rf /tmp/cache" icon="i-lucide-terminal" loading />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Disabled" static="the buttons are disabled">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation text="Run pnpm publish?" icon="i-lucide-terminal" disabled />
        </UChatTrace>
      </ExampleBlock>
    </ThemePanels>
  </div>
</template>
