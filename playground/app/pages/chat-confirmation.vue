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

// The requests a replay is playing, until the call is settled and the reply shows
const playing = reactive(new Set<Request>())

// The reader's answer, or the script's. An approved tool runs for a moment
function answer(target: Request, approved: boolean) {
  cancel(target)
  target.asked = true
  target.approved = approved
  target.running = approved

  if (approved) {
    later(target, 1500, () => {
      target.running = false
      playing.delete(target)
    })
  } else {
    playing.delete(target)
  }
}

const command = 'dropdb staging_copy'
const reasoning = 'Nothing reads staging_copy any more, but a dropped database does not come back. I will ask before I run the command.'

// The caller writes every text: the component adds no verb of its own, so each state is a whole sentence
function lineProps(target: Request) {
  if (!target.asked) return { text: `Checking ${command}`, loading: true }
  if (target.approved === undefined) return { text: `Run ${command}?` }
  if (!target.approved) return { text: `Denied ${command}`, approved: false }
  if (target.running) return { text: `Running ${command}`, approved: true, streaming: true }

  return { text: `Ran ${command}`, approved: true }
}

// What the agent says once the call is settled
function reply(target: Request) {
  if (target.approved === undefined || target.running) return undefined

  return target.approved ? 'The staging_copy database is gone.' : 'Understood. The staging_copy database is still there.'
}

const scripted = { approve: request(), deny: request() }
const examples = {
  live: request(),
  detail: request(),
  labels: request(),
  actions: request(),
  slot: request()
}

answer(scripted.approve, true)
answer(scripted.deny, false)
cancel(scripted.approve)
scripted.approve.running = false

// Replay: the agent asks, and the script answers after two seconds unless the reader was faster
function replay(target: Request, approved: boolean) {
  cancel(target)
  playing.add(target)
  Object.assign(target, { asked: false, approved: undefined, running: false })

  later(target, 800, () => {
    target.asked = true
  })
  later(target, 2800, () => answer(target, approved))
}

// Reset: the example asks again
function reset(target: Request) {
  cancel(target)
  Object.assign(target, { asked: true, approved: undefined, running: false })
}

onBeforeUnmount(() => [...timers.keys()].forEach(cancel))
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatConfirmation"
      description="A yes or no the agent asks for before a tool runs. Every example answers to its buttons unless it says it is static."
      class="py-0 pb-6"
    />

    <div class="flex flex-col gap-10">
      <ExampleBlock title="Replay: asked, approved after two seconds, run, then a plain line and the reply. Answer first if you are faster" :replaying="playing.has(scripted.approve)" @replay="replay(scripted.approve, true)">
        <div class="flex max-w-sm flex-col gap-4 text-sm">
          <UChatMessage
            id="question"
            role="user"
            side="right"
            variant="soft"
            :parts="[]"
            content="Remove the old copy of the staging database."
          />
          <UChatTrace>
            <UChatTraceLine
              :text="scripted.approve.asked ? 'Thought' : 'Thinking'"
              icon="i-lucide-circle-check"
              :loading="!scripted.approve.asked"
              :streaming="!scripted.approve.asked"
            >
              <span>{{ reasoning }}</span>
            </UChatTraceLine>
            <UChatConfirmation
              icon="i-lucide-terminal"
              description="This deletes the database and its data."
              v-bind="lineProps(scripted.approve)"
              @respond="answer(scripted.approve, $event)"
            />
          </UChatTrace>
          <UChatMessage
            v-if="reply(scripted.approve)"
            id="reply"
            role="assistant"
            side="left"
            variant="naked"
            :parts="[]"
            :content="reply(scripted.approve)"
          />
        </div>
      </ExampleBlock>

      <ExampleBlock title="Replay: asked, then denied after two seconds" :replaying="playing.has(scripted.deny)" @replay="replay(scripted.deny, false)">
        <div class="flex max-w-sm flex-col gap-4 text-sm">
          <UChatMessage
            id="question"
            role="user"
            side="right"
            variant="soft"
            :parts="[]"
            content="Remove the old copy of the staging database."
          />
          <UChatTrace>
            <UChatTraceLine
              :text="scripted.deny.asked ? 'Thought' : 'Thinking'"
              icon="i-lucide-circle-check"
              :loading="!scripted.deny.asked"
              :streaming="!scripted.deny.asked"
            >
              <span>{{ reasoning }}</span>
            </UChatTraceLine>
            <UChatConfirmation
              icon="i-lucide-terminal"
              description="This deletes the database and its data."
              v-bind="lineProps(scripted.deny)"
              @respond="answer(scripted.deny, $event)"
            />
          </UChatTrace>
          <UChatMessage
            v-if="reply(scripted.deny)"
            id="reply"
            role="assistant"
            side="left"
            variant="naked"
            :parts="[]"
            :content="reply(scripted.deny)"
          />
        </div>
      </ExampleBlock>

      <ExampleBlock title="Try it: answer, and the buttons are gone for good" :reset-disabled="examples.live.approved === undefined" @reset="reset(examples.live)">
        <div class="flex max-w-sm flex-col gap-4 text-sm">
          <UChatMessage
            id="question"
            role="user"
            side="right"
            variant="soft"
            :parts="[]"
            content="Remove the old copy of the staging database."
          />
          <UChatTrace>
            <UChatTraceLine
              :text="examples.live.asked ? 'Thought' : 'Thinking'"
              icon="i-lucide-circle-check"
              :loading="!examples.live.asked"
              :streaming="!examples.live.asked"
            >
              <span>{{ reasoning }}</span>
            </UChatTraceLine>
            <UChatConfirmation
              icon="i-lucide-terminal"
              description="This deletes the database and its data."
              v-bind="lineProps(examples.live)"
              @respond="answer(examples.live, $event)"
            />
          </UChatTrace>
          <UChatMessage
            v-if="reply(examples.live)"
            id="reply"
            role="assistant"
            side="left"
            variant="naked"
            :parts="[]"
            :content="reply(examples.live)"
          />
        </div>
      </ExampleBlock>

      <ExampleBlock title="With no description, and the command as a detail in the default slot" :reset-disabled="examples.detail.approved === undefined" @reset="reset(examples.detail)">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation icon="i-lucide-terminal" v-bind="lineProps(examples.detail)" @respond="answer(examples.detail, $event)">
            <pre>$ dropdb staging_copy</pre>
          </UChatConfirmation>
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Custom labels" :reset-disabled="examples.labels.approved === undefined" @reset="reset(examples.labels)">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation
            icon="i-lucide-terminal"
            approve-label="Drop it"
            deny-label="Keep it"
            description="This deletes the database and its data."
            v-bind="lineProps(examples.labels)"
            @respond="answer(examples.labels, $event)"
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Custom actions: each button brings its own click handler" :reset-disabled="examples.actions.approved === undefined" @reset="reset(examples.actions)">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation
            icon="i-lucide-terminal"
            v-bind="lineProps(examples.actions)"
            :actions="[
              { label: 'Run it', onClick: () => answer(examples.actions, true) },
              { label: 'Run it and stop asking', color: 'neutral', variant: 'soft', onClick: () => answer(examples.actions, true) },
              { label: 'Leave it', color: 'neutral', variant: 'ghost', onClick: () => answer(examples.actions, false) }
            ]"
          />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Actions slot, with approve and deny from the slot props" :reset-disabled="examples.slot.approved === undefined" @reset="reset(examples.slot)">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation icon="i-lucide-terminal" v-bind="lineProps(examples.slot)" @respond="answer(examples.slot, $event)">
            <template #actions="{ approve, deny }">
              <UButton
                size="xs"
                label="Drop the database"
                icon="i-lucide-play"
                @click="approve"
              />
              <UButton
                size="xs"
                color="neutral"
                variant="soft"
                label="Keep it"
                @click="deny"
              />
            </template>
          </UChatConfirmation>
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Answered: running, run and denied, each a plain line with the terminal icon" static="already answered, nothing to open">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation text="Running dropdb staging_copy" icon="i-lucide-terminal" approved streaming />
          <UChatConfirmation text="Ran dropdb staging_copy" icon="i-lucide-terminal" approved />
          <UChatConfirmation text="Denied dropdb staging_copy" icon="i-lucide-terminal" :approved="false" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Failed: the error icon, and the error as a detail" static="only the line expands">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation text="Could not run dropdb staging_copy" icon="i-lucide-terminal" approved error>
            <span>dropdb: error: database "staging_copy" is being accessed by other users</span>
          </UChatConfirmation>
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Decided by the server" static="loading, so there are no buttons">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation text="Checking dropdb staging_copy" icon="i-lucide-terminal" loading />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Disabled" static="the buttons are disabled">
        <UChatTrace class="max-w-sm">
          <UChatConfirmation text="Run dropdb staging_copy?" icon="i-lucide-terminal" description="This deletes the database and its data." disabled />
        </UChatTrace>
      </ExampleBlock>
    </div>
  </div>
</template>
