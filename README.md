# nuxt-agent-ui

Agent interface components for [Nuxt UI](https://ui.nuxt.com): traces, plans and the other steps an agent takes inside a chat turn. Each component is built and themed like a native Nuxt UI component, so it follows your `app.config.ts` and your color mode.

> [!WARNING]
> This is an unofficial community project. It is not affiliated with, endorsed by or maintained by Nuxt or NuxtLabs.

- [Online playground](https://stackblitz.com/github/tekjava/nuxt-agent-ui?file=playground%2Fapp%2Fpages%2Fchat-plan.vue)

The first load installs dependencies in the browser and can take a few minutes.

## Status

Early and unreleased. The package is not on npm yet, so install it from a tarball as shown below.

| Component | Status |
| --- | --- |
| `UChatTrace`, `UChatTraceLine` | Available |
| `UChatPlan` | Available |
| `UChatQueue` | Available |
| `UChatTask` | Available |
| `UChatTerminal` | Available |
| `UChatSubagent` | Available |
| `UChatConfirmation` | Available |
| `UChatQuestionnaire` | Available |
| `UChatSources` | Available |
| `UChatChainOfThought` | Available |
| `UChatStackTrace` | Available |
| `UChatTestResults` | Available |

## Install

Requires Nuxt UI 4.13 or later, below 5.0, in either a Nuxt app (Nuxt 4.1 or later) or a plain Vue app built with Vite.

### Before the npm release

Build a tarball from a checkout of this repository, then add it to your app by path. `pnpm pack` builds the module first, and the build needs the types that `pnpm dev:prepare` generates, so run that once in a fresh checkout. Without it the build stops with `File './.nuxt/tsconfig.json' not found`.

```bash
# in the nuxt-agent-ui checkout
pnpm install
pnpm dev:prepare
pnpm pack --pack-destination /tmp

# in your app
pnpm add /tmp/nuxt-agent-ui-0.0.0.tgz
```

### After the npm release

```bash
pnpm add nuxt-agent-ui
```

### Peer dependencies

The module has two peer dependencies, and pnpm and npm install both for you:

- `@nuxt/ui`, `^4.13.0`.
- `reka-ui`, pinned to `2.11.0`, the exact version Nuxt UI 4.13 depends on. The components use the same Reka UI primitives as Nuxt UI, and two copies of Reka UI in one app do not share state. `pnpm why reka-ui` should report one version. If a later Nuxt UI release moves to another Reka UI version, your package manager will warn about this peer until the module follows.

### Nuxt

Add the module after `@nuxt/ui`:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@nuxt/ui', 'nuxt-agent-ui'],
  css: ['~/assets/css/main.css']
})
```

Then import the styles after Nuxt UI in your main CSS file. Without this line Tailwind does not see the component classes and the components render unstyled.

```css
/* app/assets/css/main.css */
@import "tailwindcss";
@import "@nuxt/ui";
@import "nuxt-agent-ui";
```

The examples below use Lucide icons, as Nuxt UI does. Install `@iconify-json/lucide` so they are served from your app.

pnpm 11 stops the install of a Nuxt app with `ERR_PNPM_IGNORED_BUILDS` until you say which dependencies may run their build scripts. With Nuxt 4.7 and Nuxt UI 4.13 it asks about `esbuild`, which Nuxt needs, and `vue-demi`, a dependency of Nuxt UI that does not need its script. Neither comes from this package. Answer once in `pnpm-workspace.yaml`:

```yaml
allowBuilds:
  esbuild: true
  vue-demi: false
```

### Vue (Vite)

The components also work in a plain Vue app, without Nuxt, through a Vite plugin used next to Nuxt UI's own. Set up Nuxt UI for Vue first, following its [Vue installation guide](https://ui.nuxt.com/docs/getting-started/installation/vue), then add the three things marked below.

```bash
pnpm add @nuxt/ui tailwindcss vue-router nuxt-agent-ui
pnpm add -D @iconify-json/lucide
```

Before the npm release, replace `nuxt-agent-ui` with the path to the tarball, as above. pnpm 11 stops the install until you say whether `vue-demi`, a dependency of Nuxt UI, may run its build script. Answer in `pnpm-workspace.yaml` with `allowBuilds: { vue-demi: false }`. A Vite 8 app is asked about `vue-demi` only; a Nuxt app is also asked about `esbuild`, see above.

**1. The plugin.** Wrap the options you pass to `ui()` in `withAgentUi()` and add `agentUi()` after it. `withAgentUi()` registers the components for auto-import and adds the default icons to `ui.icons`. `agentUi()` writes the theme files Tailwind scans.

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'
import agentUi, { withAgentUi } from 'nuxt-agent-ui/vite'

export default defineConfig({
  plugins: [
    vue(),
    ui(withAgentUi({
      ui: {
        colors: {
          primary: 'green',
          neutral: 'slate'
        }
      }
    })),
    agentUi()
  ]
})
```

**2. The styles.** Import them after Nuxt UI.

```css
/* src/style.css */
@import "tailwindcss";
@import "@nuxt/ui";
@import "nuxt-agent-ui";
```

**3. The types.** Add the generated declaration files and the two `#build` paths to `tsconfig.app.json`. Without `components.d.ts` the tags are not type checked at all, and without the `#build/agent-ui/*` path the keys of the `ui` prop are not checked.

```json
{
  "compilerOptions": {
    "paths": {
      "#build/ui/*": ["./node_modules/.nuxt-ui/ui/*"],
      "#build/agent-ui/*": ["./node_modules/.nuxt-agent-ui/agent-ui/*"]
    }
  },
  "include": ["src/**/*.ts", "src/**/*.tsx", "src/**/*.vue", "auto-imports.d.ts", "components.d.ts"]
}
```

`main.ts` and `index.html` are Nuxt UI's and need nothing from this package: `app.use(router)`, `app.use(ui)` with `ui` from `@nuxt/ui/vue-plugin`, and `class="isolate"` on the `#app` element.

```ts
// src/main.ts
import './style.css'
import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import ui from '@nuxt/ui/vue-plugin'
import App from './App.vue'

const app = createApp(App)

app.use(createRouter({ routes: [], history: createWebHistory() }))
app.use(ui)

app.mount('#app')
```

#### Without vue-router

Nuxt UI's default router mode imports `vue-router`, and `UChatTraceLine` renders links through Nuxt UI's `ULink`. If your app has no router, leave `vue-router` out of the install, pass `router: false` to Nuxt UI and drop the router from `main.ts`. Links then render as plain anchors.

```ts
// vite.config.ts
ui(withAgentUi({
  router: false
}))
```

```ts
// src/main.ts
import './style.css'
import { createApp } from 'vue'
import ui from '@nuxt/ui/vue-plugin'
import App from './App.vue'

createApp(App).use(ui).mount('#app')
```

Both setups were tested from a packed tarball in a fresh `pnpm create vite --template vue-ts` app, with Vite 8.4 and Nuxt UI 4.13.3: `vue-tsc -b && vite build` passes and the built page renders the components, their icons and a `ui` override.

#### What differs from Nuxt

- There is no `app.config.ts`. Theme overrides and icons go in the `ui` option inside `withAgentUi()`, shown under Theme.
- The `ui` option in `vite.config.ts` is type checked for these components whenever it is for Nuxt UI's own: that needs `"moduleResolution": "bundler"` and a `"#build/ui": ["./node_modules/.nuxt-ui/ui"]` path in `tsconfig.node.json`. With the `nodenext` resolution `create-vite` generates, Nuxt UI types the whole `ui` option as `any`.
- Vue's own APIs (`ref`, `computed`) are not auto-imported, so import them, or pass `autoImport: { imports: ['vue'] }` to Nuxt UI. The examples below are written for Nuxt and leave those imports out.
- Only Vite is supported. Nuxt UI also ships `@nuxt/ui/unplugin` for webpack, Rspack and others, and this package has no equivalent.

## Usage

```vue
<template>
  <UChatTrace>
    <UChatTraceLine text="Searched for useAsyncData" icon="i-lucide-search" suffix="17 matches" />
    <UChatTraceLine text="Ran pnpm outdated nuxt" icon="i-lucide-terminal">nuxt  4.1.3  4.2.0</UChatTraceLine>
    <UChatTraceLine text="Running pnpm up nuxt" icon="i-lucide-terminal" loading streaming />
    <UChatTraceLine text="Could not run pnpm typecheck" error />
    <UChatTraceLine text="Run pnpm build" icon="i-lucide-circle" pending />
    <UChatTraceLine text="Read the upgrade guide" icon="i-lucide-globe" to="https://nuxt.com/docs/getting-started/upgrade" target="_blank" />
  </UChatTrace>
</template>
```

`UChatTraceLine` uses the same prop names as Nuxt UI's `UChatTool`: `text`, `suffix`, `icon`, `loading`, `error`, `streaming`, `chevron` and the rest. A line is plain text by default. Give it a default slot and it expands. Give it a `to` prop and it becomes a link. `pending` dims a line for work that has not started. `actions` is a list of `UButton` props rendered under the line, with an `actions` slot to replace them, as on `UChatTool`: a line that has a default slot opens when actions appear, unless `open` or `default-open` is set. When the actions go it closes again, unless the reader toggled it meanwhile, which is where it differs from `UChatTool`.

The expanded content keeps line breaks (`whitespace-pre-wrap`, as in `UChatTool`), so write plain text on the same line as the tags, or wrap it in an element.

### Plan

`UChatPlan` is a trace line that opens onto a list of steps. Each step is `done`, `running`, `pending` or `error`, and the suffix counts how many are done. Pass `streaming` while the agent is still working. Once `streaming` is false, a step still marked `running` is shown as pending, because the plan stopped before it finished. Screen readers hear the status after each step, "(done)", "(in progress)", "(not started)" or "(failed)", from the `done-label`, `running-label`, `pending-label` and `error-label` props.

```vue
<script setup lang="ts">
import type { ChatPlanStep } from 'nuxt-agent-ui'

const steps: ChatPlanStep[] = [
  { text: 'Export the posts as JSON', status: 'done' },
  { text: 'Create the content types', status: 'running' },
  { text: 'Import the posts', status: 'pending' }
]
</script>

<template>
  <UChatTrace>
    <UChatPlan text="Move the blog to the CMS" :steps="steps" streaming />
  </UChatTrace>
</template>
```

### Queue

`UChatQueue` is the agent's todo list in two sections, To do and Completed. Each todo is `pending`, `running` or `done`, and moves to Completed when it is done. A section with no todos is not rendered. To do starts open and Completed starts closed. The open sections are an array of `'todo'` and `'completed'`, as on `UAccordion` with `type="multiple"`: set the first state with `default-value` (default `['todo']`), or control it with `v-model`. A todo with a `description` expands to show it.

```vue
<script setup lang="ts">
import type { ChatQueueItem } from 'nuxt-agent-ui'

const items: ChatQueueItem[] = [
  { text: 'Add an Export button to the reports page', status: 'done' },
  { text: 'Write the rows as CSV on the server', status: 'running' },
  { text: 'Escape commas and quotes in the cells', status: 'pending', description: 'Customer names and notes can hold both.' }
]
</script>

<template>
  <UChatQueue :items="items" streaming />
</template>
```

It is its own trace, so it needs no `UChatTrace` around it, and it can also sit inside one next to other lines. Pass `streaming` while the agent is still working. Once it is false, a todo still marked `running` is shown as pending. The section titles are the `todo-label` and `completed-label` props, with `{count}` replaced. Screen readers hear the status after each todo, "(not started)", "(in progress)" or "(done)", from the `pending-label`, `running-label` and `done-label` props.

With the AI SDK, the agent usually writes the whole list with a tool on every call. Render the last call whose input has finished streaming, and map its statuses onto `pending`, `running` and `done`. The AI SDK notes in this README target AI SDK v7; see [With the AI SDK](#with-the-ai-sdk).

```ts
const todos = message.parts
  .filter(part => part.type === 'tool-writeTodos' && part.state !== 'input-streaming')
  .at(-1)?.input?.todos
```

### Task

`UChatTask` is a piece of work whose steps appear as the agent takes them. Use `UChatPlan` when the agent decides every step before it starts, and `UChatTask` when each step is only known once the last one is done: a task has no pending steps and no progress count.

```vue
<script setup lang="ts">
import type { ChatTaskStep } from 'nuxt-agent-ui'

const steps: ChatTaskStep[] = [
  { text: 'Listed app/pages' },
  { text: 'Read nuxt.config.ts', icon: 'i-lucide-file-text' },
  { text: 'Creating server/routes/sitemap.xml.ts', status: 'running' }
]
</script>

<template>
  <UChatTrace>
    <UChatTask text="Adding a sitemap" :steps="steps" streaming />
  </UChatTrace>
</template>
```

The task takes its state from its steps. While a step is `running` it shows the loading icon and shimmers. When a step is `error` it shows the error icon and color. Otherwise it is done. A step is `done` unless it says otherwise, and can carry an `icon`, a `suffix` and a `to` link. Every step has an icon, so their text is in one column: its own when it is done, or else the task's, the loading icon while it runs and the error icon when it failed. Pass `streaming` to a task for as long as the agent works on that task, from before its first step until after its last, and not to the tasks it has finished: once it is false, a step still marked `running` is shown as failed, because a task has no pending state to fall back to.

Write `text` in the present tense while the task runs and in the past tense once it is done: "Adding a sitemap", then "Added a sitemap".

A task opens when `streaming` starts and closes half a second after it ends, so a pause between two steps does not close it. A task that fails opens, if it was closed, and stays open. Once the reader opens or closes a task, it stays as they left it and no longer opens or closes by itself. These are the `auto-open` (default `true`) and `auto-close-delay` (default `500`, `0` to keep it open) props, with the same meaning as on Nuxt UI's `UChatReasoning`, apart from the two rules above. `default-open`, `open` and `update:open` work as on a trace line.

With the AI SDK, stream each task as a data part with its own `id`, for example `writer.write({ type: 'data-task', id: 'update', data: { text, steps } })` inside `createUIMessageStream`. Writing the part again with the same `id` and one more step updates the task in place. Do not mark it `transient`, or it never reaches `message.parts`.

### Terminal

`UChatTerminal` is a shell command the agent runs. The line shows the command and the output streams in underneath.

```vue
<script setup lang="ts">
import { ref } from 'vue'

const output = ref('> field-notes@1.4.0 test\n> vitest run')
const running = ref(true)
const exitCode = ref<number>()

// When the command exits:
// running.value = false
// exitCode.value = 0
</script>

<template>
  <UChatTrace>
    <UChatTerminal command="pnpm test" :output="output" :streaming="running" :exit-code="exitCode" />
  </UChatTrace>
</template>
```

The text is built from `command` and the state:

| State | Text | Prop for the text |
| --- | --- | --- |
| `streaming` | Running pnpm test | `running-label` |
| `exit-code` is `0`, or not set | Ran pnpm test | `ran-label` |
| `exit-code` is another number | pnpm test exited with code 1 | `exited-label` |
| `error`: the command could not be run | Failed to run pnpm test | `failed-label` |

The last two also turn the line to the error color. The terminal icon stays in every state. `{command}` and `{code}` are replaced in the label props, and `text` replaces the built text altogether.

The output is plain text in a block. Long lines wrap, line breaks are kept, and the block scrolls once it is taller than 200px, the height limit of the card body of `UChatTool`. Inside a line with `variant="card"` the block has no height limit of its own, so the card body is the only scroll area. While the command runs the block follows the newest line of `output`, unless the reader has scrolled up. The block is `ui.output` and the scrolling text inside it is `ui.outputBody`, where a different `max-h-*` goes. The block can take keyboard focus only when it scrolls, and is then named by the `output-label` prop, "Output of {command}" with the command filled in. When a chat runs the same command more than once, pass each line its own `output-label`, for example `output-label="Output of {command}, run 2"`, so that every output region has a different name. ANSI colors are not interpreted. Use the default slot to render the output yourself: it sits inside the same block, so bind multi-line text instead of typing it in the template, where Vue collapses line breaks. The line does not expand until there is output.

A terminal opens when the first output arrives while the command runs, and closes half a second after the command ends. Once the reader opens or closes it, it stays as they left it. A command that fails, with `error` or an exit code other than `0`, opens and stays open, even if it never printed anything while it ran. Use `auto-open`, `auto-close-delay` (`0` keeps it open), `default-open` and `open` as on `UChatTask`.

With the AI SDK, the command is a tool call and its result only arrives when the command exits. It is running in the states `input-streaming` and `input-available`, and after the reader approved it if you ask for approval, which is what `isToolStreaming` from `@nuxt/ui/utils/ai` tells you. `output-error` is `error`, with `errorText` as the output, and `output-denied` is a command that was never run. To stream the output, write it from the tool as a data part whose `id` is the tool call id, for example `{ type: 'data-terminal', id: toolCallId, data: { output } }`, and pass the matching part's `output` to the line.

### Subagent

`UChatSubagent` is a line for work the agent hands to a subagent. It opens onto what the subagent was asked, the tool calls it made and what it found.

```vue
<script setup lang="ts">
import type { ChatTraceItem } from 'nuxt-agent-ui'

const items: ChatTraceItem[] = [
  { text: 'Searched for sendDigest', icon: 'i-lucide-search', suffix: '2 matches' },
  { text: 'Read server/tasks/digest.ts', icon: 'i-lucide-file-text' }
]
</script>

<template>
  <UChatTrace>
    <UChatSubagent
      text="Ran the log reader"
      suffix="36s"
      model="anthropic/claude-haiku-5-5"
      :tools="['shell']"
      prompt="Find out why the nightly digest reaches some people twice."
      :items="items"
      result="One email goes out for each subscription."
    />
  </UChatTrace>
</template>
```

Every part is optional and they render in this order: `model` and `tools` as badges, `prompt`, the tool calls, `result`. The tool calls are `items`, the same items `UChatTrace` takes. Command rows go in the default slot as `UChatTerminal`, so their output gets the terminal block; `items` are for other tool calls, such as a search, a read or a fetch. The default slot is only that part of the body, not all of it, and receives `{ open }`. The `prompt`, `content` (the detail of an item) and `result` slots replace the matching text. To style the element around all four parts, use `ui.wrapper`.

The state props are those of `UChatTool` and `UChatTraceLine`: `loading` spins the loading icon, `streaming` shimmers the text and `error` shows the error icon and color. While the subagent runs, set both `loading` and `streaming`. When it is done the icon is a check, or your `icon`. Write the state in `text` too: "Running the log reader", "Ran the log reader" or "The log reader stopped".

A subagent starts open and stays open, so its result remains visible. Pass `:default-open="false"` to start closed. The line does not expand until there is something to show.

With the AI SDK, a subagent is a tool whose `execute` is an async generator that yields the subagent's own message as it streams. Each yield is a preliminary output that replaces the one before, so the tool part is `output-available` with `preliminary: true` until the final one: treat that as still running. Map `output.parts` of type `tool-*` or `dynamic-tool` to the tool calls and join the `text` parts for `result`.

### Confirmation

`UChatConfirmation` asks for a yes or no before a tool runs. While it waits it is a card, the `card` variant of the line with the classes of `UChatTool`'s: the title, a body with the detail and the `description`, then a row with the Approve and Deny buttons. Once answered it is a plain trace line in the same place. Pass `variant` to choose the style yourself in both states.

```vue
<script setup lang="ts">
import { ref } from 'vue'

const approved = ref<boolean>()
</script>

<template>
  <UChatTrace>
    <UChatConfirmation
      :text="approved === undefined ? 'Run dropdb staging_copy?' : approved ? 'Ran dropdb staging_copy' : 'Denied dropdb staging_copy'"
      description="This deletes the database and its data."
      icon="i-lucide-terminal"
      :approved="approved"
      @respond="approved = $event"
    >
      <pre>$ dropdb staging_copy</pre>
    </UChatConfirmation>
  </UChatTrace>
</template>
```

| State | Props | What shows |
| --- | --- | --- |
| Waiting | `approved` not set, no `loading`, no `error` | The card, `description` and the two buttons |
| Answered | `approved` is `true` | A plain line. Add `streaming` while the tool runs |
| Denied | `approved` is `false` | A plain line, not in the error color |
| Failed | `error` | The error icon and color, no buttons |

The buttons emit `respond` with `true` or `false`. They are removed, not disabled, as soon as `approved` is set, so an answer cannot be changed. `loading` is for a request that is not ready or that the server decides by itself: the spinner, and no buttons. Write the state in `text`, as for `UChatTask`: the component does not change it.

The default slot is the detail of the call, such as the command. The line opens to show it while it waits and closes again with the answer, unless the reader opened or closed it themselves. `description` is in the body of the card, under the detail when there is one, and has a slot of the same name. A request with a `description` alone opens on it. `approve-label` and `deny-label` rename the buttons. `actions` replaces them with your own list of `UButton` props, and the `actions` slot replaces them with your own markup and receives `{ approve, deny }`. `disabled` disables the buttons and the line.

The component has no live region of its own, as no Nuxt UI chat component has. Inside `UChatMessages`, which is a `role="log"`, the change of the line's `text` is what a screen reader hears when the answer arrives, for example "Denied dropdb staging_copy", which is why the text has to say what happened. Outside `UChatMessages`, put the chat in a live region of your own. If one of the buttons had the keyboard focus, the focus moves to the line.

With the AI SDK, ask for approval on the server with `toolApproval`, and answer from the `respond` event with `addToolApprovalResponse`. The id is the approval's, not the tool call's. `sendAutomaticallyWhen` continues the chat once the reader has answered.

```ts
// server/api/chat.post.ts
import { streamText, convertToModelMessages, toUIMessageStream, createUIMessageStreamResponse, tool } from 'ai'
import { z } from 'zod'

export default defineEventHandler(async (event) => {
  const { messages } = await readBody(event)

  const result = streamText({
    model: 'anthropic/claude-sonnet-5.5',
    messages: await convertToModelMessages(messages),
    tools: {
      runCommand: tool({
        description: 'Run a shell command in the project',
        inputSchema: z.object({ command: z.string() }),
        execute: async ({ command }) => ({ stdout: `ran ${command}` })
      })
    },
    toolApproval: {
      runCommand: 'user-approval'
    }
  })

  return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) })
})
```

```vue
<script setup lang="ts">
import { useChat } from '@ai-sdk/vue'
import { lastAssistantMessageIsCompleteWithApprovalResponses } from 'ai'
import type { ToolUIPart } from 'ai'
import { isToolStreaming } from '@nuxt/ui/utils/ai'

const { messages, status, addToolApprovalResponse } = useChat({
  sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses
})

function confirmation(part: ToolUIPart, streaming: boolean) {
  const { command = 'the command' } = (part.input ?? {}) as { command?: string }
  const running = isToolStreaming(part, streaming)

  if (part.state === 'output-error') return { text: `Failed to run ${command}`, error: true }
  if (part.state === 'output-denied' || part.approval?.approved === false) return { text: `Denied ${command}`, approved: false }
  if (part.state === 'output-available') return { text: `Ran ${command}`, approved: true }
  if (part.state === 'approval-responded') return { text: running ? `Running ${command}` : `Approved ${command}`, approved: true, streaming: running }
  if (part.state === 'approval-requested' && !part.approval?.isAutomatic) return { text: `Run ${command}?`, description: part.approval?.requestReason }
  // Not asked yet, or the server decides: no buttons. Once the chat has stopped, no answer will come
  if (streaming) return { text: `Checking ${command}`, loading: true }

  return { text: `Failed to run ${command}`, error: true }
}
</script>

<template>
  <UChatMessages :messages="messages" :status="status">
    <template #part="{ part, streaming }">
      <UChatConfirmation
        v-if="part.type === 'tool-runCommand'"
        icon="i-lucide-terminal"
        v-bind="confirmation(part, streaming)"
        @respond="part.approval && addToolApprovalResponse({ id: part.approval.id, approved: $event })"
      />
    </template>
  </UChatMessages>
</template>
```

`approved` is read from the state as well as from `part.approval`, because the AI SDK reference only shows `approval` on the two approval states.

Only `approval-requested` without `isAutomatic` shows the buttons. A call that is still `input-streaming`, `input-available` or waiting for an automatic decision is `loading` while the chat streams. Once the chat has stopped, after a stop, an error or a reload, it is shown as failed, as `UChatTerminal` and `UChatSubagent` do: with neither `loading` nor `error` it would be a waiting confirmation, with buttons for an approval that does not exist.

### Questionnaire

`UChatQuestionnaire` asks one or more questions with fixed options. Each option is a box with its radio or checkbox: the `card` variant of `URadioGroup` and `UCheckboxGroup`. The reader answers once, and the form then locks with the chosen options still marked.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { ChatQuestionnaireAnswers, ChatQuestionnaireQuestion } from 'nuxt-agent-ui'

const questions: ChatQuestionnaireQuestion[] = [{
  name: 'version',
  text: 'Which version number does this release get?',
  options: ['A patch, 1.4.1', 'A minor, 1.5.0'],
  other: true
}, {
  name: 'sections',
  text: 'Which sections go in the notes?',
  description: 'Pick any number of them.',
  multiple: true,
  options: [{ label: 'Fixes', value: 'fixes' }, { label: 'Upgrade steps', value: 'upgrade' }]
}]

const answers = ref<ChatQuestionnaireAnswers>({})
const answered = ref(false)
</script>

<template>
  <UChatQuestionnaire v-model="answers" :questions="questions" :answered="answered" @submit="answered = true" />
</template>
```

A question is `{ name, text, description?, options, multiple?, other?, required? }`. An option is a string, or `{ label, value?, description?, disabled? }`.

| Question | Control | Answer |
| --- | --- | --- |
| Default | `URadioGroup` | The option's `value`, or the string itself |
| `multiple: true` | `UCheckboxGroup` | An array, in the order of the options |
| `other: true` | A `UInput` under the options, always shown | The typed text, in place of an option, or last in the array |

The answers are one object keyed by question `name`, bound with `v-model` and passed to the `submit` event. There is no "Other" option: typing in the input is the answer. For a single choice, typing clears the chosen option and choosing an option clears the text. For a multiple choice the text is added to the chosen options. An empty text is not an answer. Submit stays enabled. With a required answer missing, a click on it sends nothing: it goes to the first question that lacks an answer, shows `required-label`, "Choose an answer to continue.", and puts the focus on that question's first option. While the message shows, the borders of that question's options and of its text input are in the error color. Every question is required except those with `required: false`.

Several questions show one at a time, under a counter, "Question 1 of 3" (`progress-label`, with `{current}` and `{total}`). Previous shows after the first question, Next before the last, and Submit on the last. Next stays enabled too: on a required question with no answer it stays there and shows the same message. Moving puts the focus on the new question. Enter in the text input moves on, and submits on the last question. The question that shows is a question `name`: bind it with `v-model:item`, or set `default-item` to start elsewhere than on the first. Questions that are not shown stay in the page, hidden and inert. Once the form is locked every question shows, as a record of the answers.

`shortcuts="letters"` or `shortcuts="numbers"` gives each enabled option of the question that shows a key, A to Z or 1 to 9, shown in a small badge at the end of the option. The key chooses the option, or toggles it in a multiple choice, and does not move on. Keys work while the focus is inside the questionnaire, not while the reader types in the text input, and not with Ctrl, Alt or the command key held. Each option names its key with `aria-keyshortcuts`. There are no keys once the form is locked or disabled, and none in the `buttons` variant.

A question left without an answer is absent from the answers, so a form whose questions are all optional can be submitted with nothing chosen, and `submit` then carries `{}`. `dismissible` adds a Skip button, which emits `dismiss`.

| State | Prop | What shows |
| --- | --- | --- |
| Waiting | none | Enabled controls and the buttons |
| Answered | `answered` | Locked controls, the chosen options marked and the others dimmed. `answered-label` is hidden text for screen readers |
| Skipped | `dismissed` | Locked controls with nothing marked, whatever was chosen before, and "Skipped" |
| Failed | `error` | Locked controls, and "The answer could not be sent" in the error color |
| Streaming in | `loading` | The questions received so far, one at a time as when waiting, with the controls and the buttons disabled |

In every state but waiting the controls are disabled, and the buttons are removed, or disabled while the questions stream in, so an answer cannot be changed. A locked answer that is none of the options is shown as the typed answer, which is how an old message gets its typed text back from the stored answers alone. `disabled` disables everything without changing the state. Every text is a prop: `submit-label`, `previous-label`, `next-label`, `progress-label`, `required-label`, `dismiss-label`, `other-placeholder`, `other-label` (the name of the text input for screen readers), `answered-label`, `dismissed-label`, `error-label`. `color` and `size` go to the controls and the buttons. The `description` slot replaces a question's description, and the `actions` slot replaces the buttons and receives `{ submit, dismiss, valid }`.

#### Answer on click

`variant="buttons"` renders the options of one single choice question as buttons, and a click is the answer: `submit` is emitted at once, with no Submit button. They are neutral outline buttons of Nuxt UI, and a long label wraps. After the answer they are disabled and the chosen one is a solid button in `color`. It applies to exactly one question with no `multiple` and no `other`. Anything else falls back to the form, so the variant can stay set whatever the model asks.

```vue
<template>
  <UChatQuestionnaire
    variant="buttons"
    :questions="[{ name: 'day', text: 'When does it ship?', options: ['Today', 'On Monday'] }]"
    :answered="answered"
    @submit="answered = true"
  />
</template>
```

Prefer the form when an answer has consequences: a click on a button cannot be taken back.

#### With the AI SDK

The question is a client-side tool: it has an `inputSchema` and no `execute`, so the call waits in the browser until `addToolOutput` gives it a result. The input uses the field names of the `questions` prop, so a complete question is bound as it is.

```ts
// shared/utils/tools.ts
import { tool } from 'ai'
import type { InferUITools, UIDataTypes, UIMessage } from 'ai'
import { z } from 'zod'

export const tools = {
  askUser: tool({
    description: 'Ask the user one or more questions with fixed options. Use it instead of listing options in plain text.',
    inputSchema: z.object({
      questions: z.array(z.object({
        name: z.string().describe('A short unique key for the answer'),
        text: z.string().describe('The question'),
        options: z.array(z.string()).min(2).max(6),
        multiple: z.boolean().optional().describe('Allow several options'),
        other: z.boolean().optional().describe('Allow a typed answer')
      })).min(1)
    }),
    outputSchema: z.object({
      answers: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
      dismissed: z.boolean().optional()
    })
    // no `execute`: the output comes from the reader
  })
}

export type ChatMessage = UIMessage<unknown, UIDataTypes, InferUITools<typeof tools>>
```

```ts
// server/api/chat.post.ts
import { streamText, convertToModelMessages, toUIMessageStream, createUIMessageStreamResponse } from 'ai'
import { tools } from '#shared/utils/tools'

export default defineEventHandler(async (event) => {
  const { messages } = await readBody(event)

  const result = streamText({
    model: 'anthropic/claude-sonnet-5.5',
    messages: await convertToModelMessages(messages),
    tools
  })

  return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) })
})
```

```vue
<script setup lang="ts">
import { useChat } from '@ai-sdk/vue'
import { lastAssistantMessageIsCompleteWithToolCalls } from 'ai'
import type { DeepPartial } from 'ai'
import type { ChatQuestionnaireQuestion } from 'nuxt-agent-ui'
import type { ChatMessage } from '#shared/utils/tools'

const { messages, status, addToolOutput } = useChat<ChatMessage>({
  // send again once every tool call of the last message has an output
  sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls
})

// While the input streams it is partial at every level: keep the questions that are complete
function complete(questions: DeepPartial<ChatQuestionnaireQuestion[]> = []) {
  return questions.flatMap((question): ChatQuestionnaireQuestion[] => {
    const options = question?.options?.filter(option => typeof option === 'string') ?? []

    return question?.name && question.text && options.length ? [{ ...question, name: question.name, text: question.text, options }] : []
  })
}
</script>

<template>
  <UChatMessages :messages="messages" :status="status">
    <template #part="{ part }">
      <UChatQuestionnaire
        v-if="part.type === 'tool-askUser'"
        :questions="complete(part.input?.questions)"
        :model-value="part.output?.answers"
        :loading="part.state === 'input-streaming'"
        :answered="part.state === 'output-available' && !part.output.dismissed"
        :dismissed="part.state === 'output-available' && part.output.dismissed"
        :error="part.state === 'output-error'"
        :error-label="part.errorText"
        dismissible
        @submit="addToolOutput({ tool: 'askUser', toolCallId: part.toolCallId, output: { answers: $event } })"
        @dismiss="addToolOutput({ tool: 'askUser', toolCallId: part.toolCallId, output: { dismissed: true } })"
      />
    </template>
  </UChatMessages>
</template>
```

The part stays `input-available` until the reader answers, also after the chat has stopped streaming. That is a question still waiting, not a failure. A skipped questionnaire is sent as an output, `{ dismissed: true }`, and not as an error, so the model can act on it. Add `variant="buttons"` for the one click flow.

### Confirmation and Questionnaire in one chat

Each flow has its own `sendAutomaticallyWhen` helper, and a chat that uses both needs both. The AI SDK docs show each helper alone and never the two together. Neither covers the other's case: the tool call helper does not count an answered approval as complete, and the approval helper needs at least one answered approval. Combine them in one predicate:

```ts
import { useChat } from '@ai-sdk/vue'
import { isToolUIPart, lastAssistantMessageIsCompleteWithApprovalResponses, lastAssistantMessageIsCompleteWithToolCalls } from 'ai'
import type { UIMessage } from 'ai'

function sendAutomaticallyWhen({ messages }: { messages: UIMessage[] }) {
  // The tool call helper does not count a call the server denied by itself as settled, so it is given the messages without those
  const withoutDenied = messages.map(message => ({ ...message, parts: message.parts.filter(part => !(isToolUIPart(part) && part.state === 'output-denied')) }))

  return lastAssistantMessageIsCompleteWithToolCalls({ messages: withoutDenied }) || lastAssistantMessageIsCompleteWithApprovalResponses({ messages })
}

const { messages, status, addToolOutput, addToolApprovalResponse } = useChat({ sendAutomaticallyWhen })
```

When the last step of a message holds both a question and an approval, the chat is sent only once both are answered: with one still waiting, neither helper returns true. A call that the server denied by itself, with `toolApproval` set to deny, is in the state `output-denied`. The tool call helper does not accept that state, so a question answered next to such a call would never be sent, which is why it is left out of the messages that helper sees. A step that holds nothing but such a denial is not sent again. This predicate is tested in `test/sendAutomaticallyWhen.spec.ts` against `ai` 7.1.15, with a message for each combination.

### Sources

`UChatSources` lists the links the agent used for a reply. The line says how many there are and opens into one link per source.

```vue
<script setup lang="ts">
import type { ChatSource } from 'nuxt-agent-ui'

const sources: ChatSource[] = [
  { url: 'https://ui.nuxt.com/docs/getting-started/installation/nuxt', title: 'Installation' },
  { url: 'https://nuxt.com/docs/getting-started/styling' }
]
</script>

<template>
  <UChatTrace>
    <UChatSources :sources="sources" />
  </UChatTrace>
</template>
```

A source is `{ url, title, suffix, icon }`, all optional. The component does the housekeeping the list needs:

- A `url` that appears more than once is shown once, so the count and the rows agree.
- A source without a `title` shows the hostname of its `url`.
- A source with no `url` is a plain line, not a link.
- Only `http:` and `https:` addresses become links, and relative ones that start with `/`, `./`, `../`, `?` or `#`. Other text, such as `docs.example.com/install` with no scheme, is shown as it is, not linked. The list comes from the model and its tools, so anything else, such as a `javascript:` address, is shown as text.
- With no sources it renders nothing.

The title is the `label` prop, `'Used {count} source | Used {count} sources'`: the first form is used for one source and the second otherwise. `text` replaces it. A source with a `title` has the host of its address as the suffix of its line, dimmed, with a leading `www.` dropped. A `suffix` of your own replaces the host. Links open in a new tab (`target`, default `_blank`) and say so to screen readers through `external-label`. The line starts closed; `default-open`, `open` and `update:open` work as on a trace line.

With the AI SDK, the names are those of a `source-url` part, so the parts bind as they are. The server only sends sources when asked to: pass `sendSources: true` to `toUIMessageStream`. Render the component once per message, after the text:

```vue
<script setup lang="ts">
import { useChat } from '@ai-sdk/vue'
import type { UIMessage } from 'ai'
import type { ChatSource } from 'nuxt-agent-ui'

const { messages, status } = useChat()

function getSources(message: UIMessage) {
  return message.parts.flatMap((part): ChatSource[] => {
    if (part.type === 'source-url') return [part]
    if (part.type === 'source-document') return [{ title: part.title, suffix: part.filename }]

    return []
  })
}

// The `#part` slot runs once per part: the list is rendered at the last source part of the message
function isLastSource(message: UIMessage, part: UIMessage['parts'][number]) {
  const isSource = (other: typeof part) => other.type === 'source-url' || other.type === 'source-document'

  return isSource(part) && message.parts.findLast(isSource) === part
}
</script>

<template>
  <UChatMessages :messages="messages" :status="status">
    <template #part="{ part, message }">
      <UChatSources v-if="isLastSource(message, part)" :sources="getSources(message)" />
    </template>
  </UChatMessages>
</template>
```

The `#part` slot runs once per part, so the example renders the list at the last source part of the message and nothing at the others.

### Chain of Thought

`UChatChainOfThought` is a summary line that opens into the steps the agent took before it answered. It is for tool calls. The model's reasoning text is still Nuxt UI's `UChatReasoning`, which has a fixed title and a text body and cannot show steps.

```vue
<script setup lang="ts">
import type { ChatChainOfThoughtStep } from 'nuxt-agent-ui'

const steps: ChatChainOfThoughtStep[] = [
  { text: 'Read the slow query log', content: 'GET /api/search   1840ms\n  read the term      2ms\n  select notes    1831ms' },
  { text: 'Searched the web for postgres index on lower', suffix: '2 pages' },
  { text: 'Searching the code for ilike', status: 'running' }
]
</script>

<template>
  <UChatTrace>
    <UChatChainOfThought :steps="steps" streaming />
  </UChatTrace>
</template>
```

A step is a `UChatTask` step, `{ text, suffix, icon, to, target, status }`, plus `content` and `defaultOpen`. A step with `content` expands onto it, and the `content` slot replaces the text with your own markup, for result links, badges or a `UChatTerminal`. The slot is only rendered for steps that have `content`. Write each step's `text` in the tense of its status: "Searching ...", "Searched ...", "Failed to search ...".

The title comes from three label props, and `text` replaces it:

| State | Title | Prop |
| --- | --- | --- |
| `streaming` | Working | `running-label` |
| done | Finished 3 steps | `done-label` |
| done, with a failed step | Finished 3 steps, 1 failed | `failed-label` |

`{count}` and `{failed}` are replaced, and a label can hold a singular and a plural form separated by ` | `.

With no steps it renders nothing, also while `streaming`: the chain appears with its first step.

It differs from `UChatTask` in one rule: a chain goes on past a failed step. While `streaming` is true it reads as running whatever its steps say, and only once it is false does a failed step turn the line to the error color. As in a task, a step still `running` when `streaming` ends is shown as failed.

It opens when `streaming` starts and closes half a second after it ends, unless a step failed, in which case it stays open. `auto-open`, `auto-close-delay`, `default-open`, `open` and `update:open` work as on `UChatTask`. Steps keep their own open state while the chain is closed. The body of a step is at most 200px high and scrolls past that, with the scroll shadow of `UChatReasoning`. The theme key is `stepBody`.

With the AI SDK, each tool part of a message is a step, and the chain runs from the first tool part until the reply text starts. A tool that waits for the reader's approval is a step that is not running, so it is not shown as failed when the chat stops to wait:

```ts
import { getToolName, isToolUIPart } from 'ai'
import type { UIMessage } from 'ai'
import type { ChatChainOfThoughtStep } from 'nuxt-agent-ui'

function getSteps(message: UIMessage): ChatChainOfThoughtStep[] {
  return message.parts.filter(isToolUIPart).map((part) => {
    const name = getToolName(part)

    if (part.state === 'output-available') return { text: `Ran ${name}`, content: JSON.stringify(part.output, null, 2) }
    if (part.state === 'output-error') return { text: `Failed to run ${name}`, status: 'error', content: part.errorText }
    if (part.state === 'output-denied' || part.approval?.approved === false) return { text: `Denied ${name}` }
    // Waiting for the reader is not running: a step left running when the chat stops is shown as failed
    if (part.state === 'approval-requested') return { text: `Waiting to run ${name}` }

    return { text: `Running ${name}`, status: 'running' }
  })
}

// `streaming`: the chat is streaming, this is the last message and it has no text yet
function isThinking(message: UIMessage, isLast: boolean, status: string) {
  return (status === 'submitted' || status === 'streaming') && isLast && !message.parts.some(part => part.type === 'text' && part.text)
}
```

### Stack Trace

`UChatStackTrace` is a tool call that failed, with its stack. The error is the title. Open, it shows the whole error, then your own frames as lines, then the frames of dependencies and of the runtime folded into one line.

```vue
<script setup lang="ts">
const stack = `TypeError: Cannot read properties of null (reading 'toFixed')
    at formatTotal (server/utils/invoice.ts:42:23)
    at exportInvoices (scripts/export-invoices.ts:18:15)
    at ModuleJob.run (node:internal/modules/esm/module_job:271:25)
    at process.processTicksAndRejections (node:internal/process/task_queues:105:5)`
</script>

<template>
  <UChatTrace>
    <UChatStackTrace :stack="stack" />
  </UChatTrace>
</template>
```

Pass the stack as text and the component reads it: the lines before the first `at ...` line are the error, and each later line is a frame. A frame is internal when it belongs to a dependency or to the runtime: it mentions `node_modules`, `node:` or `ext:`, its path starts with `internal/`, or it has no file, as `at Array.map (<anonymous>)` and `at async Promise.all (index 0)`. A line it cannot read is kept as it is. The stack is text from a tool, so the reading is bounded: at most 1000 frames are read, and a line longer than 2000 characters is kept as text and cut there. When frames were left out, the list ends with a line that counts them, the `more-label` prop, `'and {count} more frame | and {count} more frames'`. For a stack in another format, pass `message` and `frames` yourself: a frame is `{ text, name, file, line, column, internal, to }`.

- The title is `failed-label`, `'Threw {error}'`, with the first line of the error. `text` replaces it. The title truncates, which is why the body repeats the error in full.
- A frame of yours reads as its function, the `frame-label` prop, `'{name}'`, with where it is as the suffix, `frame-suffix-label`, `'{file}:{line}'`, dimmed as every suffix is, so a frame reads "formatTotal server/utils/invoice.ts:42". A long path is cut to its last parts, `.../api/checkout.post.ts:12`, with the whole path as the `title` of the suffix, to read on hover. A frame with no function is named by its file. It is plain text unless you give it a target: return one from `frame-to`, for example ``:frame-to="frame => `vscode://file/${root}/${frame.file}:${frame.line}`"``, or set `to` on a frame.
- The folded line counts the internal frames (`internal-label`) and opens onto them in a block that wraps long frames and scrolls down.
- It starts open (`default-open` is `true`), because a truncated title rarely says enough. `open` and `update:open` work as on a trace line.

With the AI SDK, a tool that throws ends in the state `output-error`, and `errorText` goes in `stack`:

```vue
<script setup lang="ts">
import { useChat } from '@ai-sdk/vue'
import { isToolUIPart } from 'ai'

const { messages, status } = useChat()
</script>

<template>
  <UChatMessages :messages="messages" :status="status">
    <template #part="{ part }">
      <UChatStackTrace v-if="isToolUIPart(part) && part.state === 'output-error'" :stack="part.errorText" />
    </template>
  </UChatMessages>
</template>
```

By default `errorText` is only the error message, with no frames, and the component then shows the error alone. The server can send the stack through the `onError` option of `toUIMessageStream`.

> [!WARNING]
> Sending the stack exposes the file paths of your server, and the names of its functions and dependencies, to everyone who uses the chat. Do it only in development. The example below checks for development itself and sends the bare message everywhere else. Do not remove that check.

```ts
// server/api/chat.post.ts
import { streamText, convertToModelMessages, toUIMessageStream, createUIMessageStreamResponse } from 'ai'
import { tools } from '#shared/utils/tools'

function toErrorText(error: unknown, dev: boolean) {
  if (!(error instanceof Error)) return String(error)

  // Only in development: a stack holds the file paths of the server
  return dev ? (error.stack ?? error.message) : error.message
}

export default defineEventHandler(async (event) => {
  const { messages } = await readBody(event)

  const result = streamText({
    model: 'anthropic/claude-sonnet-5.5',
    messages: await convertToModelMessages(messages),
    tools
  })

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      // `import.meta.dev` is true only under `nuxt dev`. Outside Nuxt, use `process.env.NODE_ENV === 'development'`
      onError: error => toErrorText(error, import.meta.dev)
    })
  })
})
```

`import.meta.dev` is replaced with `false` in a production build, so the branch that returns the stack is not reachable there.

### Test Results

`UChatTestResults` is a test run by the agent. The line counts what ran and what failed. Open it for each suite, its tests, and the error of each failure.

```vue
<script setup lang="ts">
import type { ChatTestSuite } from 'nuxt-agent-ui'

const suites: ChatTestSuite[] = [{
  name: 'stock.spec.ts',
  tests: [
    { name: 'counts the units on hand', status: 'passed' },
    { name: 'reserves units for an order', status: 'passed' }
  ]
}, {
  name: 'reorder.spec.ts',
  tests: [
    { name: 'suggests an order below the minimum', status: 'passed' },
    { name: 'leaves out an item that is on order', status: 'failed', error: 'expected [ \'bolt-m6\' ] to deeply equal []' },
    { name: 'groups the orders by supplier', status: 'skipped' }
  ]
}]
</script>

<template>
  <UChatTrace>
    <UChatTestResults command="pnpm test inventory" :suites="suites" />
  </UChatTrace>
</template>
```

A test is `{ name, status, error, suffix }` with `status` one of `passed`, `failed` and `skipped`, and a suite is `{ name, tests }`. A run with no suites passes `tests` instead.

| State | Title | Prop |
| --- | --- | --- |
| `streaming` | Running pnpm test inventory | `running-label` |
| `error`: the tests could not be run | Failed to run pnpm test inventory | `failed-label` |
| otherwise | Ran 5 tests, 1 failed, 1 skipped | `ran-label` |

The counts are built from `count-label`, `failed-count-label` and `skipped-count-label`, and the last two are left out when they are zero. Each suite reads `'{name}, {counts}'` with its own counts (`suite-label`). `text` replaces the title. The run and a suite turn to the error color when one of their tests failed, and keep their icon.

- A passed test is a plain line with a check. A skipped test says "Skipped ..." in its text. A failed test is in the error color, and with an `error` it expands onto it in a block that wraps and scrolls. The `test-error` slot, with `{ test, suite }`, replaces the text in that block.
- Passed and failed tests differ only by icon and color, so each ends with a hidden "(passed)" or "(failed)" for screen readers: `test-passed-label` and `test-failed-label`.
- A run with a failed test starts open, down to the failure: the run, the suite that holds it and the failed test. A run where everything passed starts closed. Results that arrive later with a failure open the run then. `auto-open` set to `false` turns both off, `default-open` decides the first state when you give it, and once the reader opens or closes the run it stays as they left it. Nothing closes it by itself.
- A suite opens when its first failure streams in, in place: the reader's focus and what they opened under it are kept. A suite the reader has opened or closed stays as they left it. Suites are known by `name`, so give each a name of its own.

With the AI SDK, run the tests as a tool whose output has the shape of the props, `{ suites: [{ name, tests: [{ name, status, error }] }] }`. The states of the part map to the props in one function:

```vue
<script setup lang="ts">
import { useChat } from '@ai-sdk/vue'
import type { ToolUIPart, UIDataTypes, UIMessage } from 'ai'
import type { ChatTestSuite } from 'nuxt-agent-ui'

type RunTests = {
  runTests: {
    input: { command: string }
    output: { suites: ChatTestSuite[] }
  }
}

const { messages, status } = useChat<UIMessage<unknown, UIDataTypes, RunTests>>()

function testResults(part: ToolUIPart<RunTests>, streaming: boolean) {
  const { command = 'the tests' } = part.input ?? {}

  // A preliminary output holds the results so far, and the run goes on
  if (part.state === 'output-available') return { command, suites: part.output.suites, streaming: streaming && part.preliminary === true }
  if (part.state === 'output-error') return { command, error: true }
  if (part.state === 'output-denied' || part.approval?.approved === false) return { command, text: `Denied ${command}` }
  // Waiting for the reader is not a run, and not a failure
  if (part.state === 'approval-requested') return { command, text: `Waiting to run ${command}` }
  if (streaming) return { command, streaming: true }
  if (part.state === 'approval-responded') return { command, text: `Approved ${command}` }

  // The chat stopped while the tests ran: no results will come
  return { command, error: true }
}
</script>

<template>
  <UChatMessages :messages="messages" :status="status">
    <template #part="{ part, streaming }">
      <UChatTestResults v-if="part.type === 'tool-runTests'" v-bind="testResults(part, streaming)" />
    </template>
  </UChatMessages>
</template>
```

| State of the part | Shown as |
| --- | --- |
| `input-streaming`, `input-available`, and `approval-responded` once approved, while the chat streams | Running pnpm test |
| `output-available` with `preliminary: true`, while the chat streams | The results so far, still running |
| `output-available` | Ran 5 tests, 1 failed |
| `output-error`, or a running state after the chat stopped | Failed to run pnpm test |
| `approval-requested` | Waiting to run pnpm test, not running and not failed |
| `output-denied`, or an approval answered with no | Denied pnpm test |

`error` is for a run that never produced results: the tool threw, or the chat stopped while it ran. Failed tests are not an error of the run, they are its output. A run that waits for the reader's approval is neither, so it gets a `text` of its own. Render a `UChatConfirmation` for that state if the reader answers in the chat.

### With the AI SDK

The AI SDK notes in this README target AI SDK v7. The part types, tool states and fields they read have the same names in v6, which Nuxt UI also accepts.

Stream the plan as a data part with a fixed `id` so it updates in place, then render it from the `#part` slot of `UChatMessages`. Parts the slot does not render keep their default output. This needs the `ai` package, which Nuxt UI's chat components also use.

The example holds one message in a `shallowRef` so that it runs on its own. In an app, `messages` and `status` come from the `useChat` composable of `@ai-sdk/vue`, which returns them as refs. In AI SDK v6 they come from the `Chat` class of the same package, which v7 keeps as a deprecated export.

```vue
<script setup lang="ts">
import type { ChatStatus, UIMessage } from 'ai'
import type { ChatPlanStep } from 'nuxt-agent-ui'

type Message = UIMessage<unknown, { plan: { text: string, steps: ChatPlanStep[] } }>

const status = ref<ChatStatus>('streaming')

const messages = shallowRef<Message[]>([{
  id: 'message-1',
  role: 'assistant',
  parts: [{
    type: 'data-plan',
    id: 'plan',
    data: {
      text: 'Move the blog to the CMS',
      steps: [
        { text: 'Export the posts as JSON', status: 'done' },
        { text: 'Create the content types', status: 'running' },
        { text: 'Import the posts', status: 'pending' }
      ]
    }
  }]
}])
</script>

<template>
  <UChatMessages :messages="messages" :status="status">
    <template #part="{ part }">
      <UChatPlan
        v-if="part.type === 'data-plan'"
        :text="part.data.text"
        :steps="part.data.steps"
        :streaming="status === 'streaming'"
      />
    </template>
  </UChatMessages>
</template>
```

## Theme

Components read `app.config.ts` under the same `ui` key as Nuxt UI, and accept the `ui` and `class` props. Default icons live in `ui.icons` next to Nuxt UI's: the module adds `plan`, `stepRunning`, `stepPending`, `queueTodo`, `queueCompleted`, `terminal`, `sources`, `stackFrame`, `stackFrames`, `tests`, `testSuite` and `testSkipped`. In a Vue app the same object goes in the `ui` option inside `withAgentUi()` in `vite.config.ts`.

```ts
// app/app.config.ts
export default defineAppConfig({
  ui: {
    icons: {
      plan: 'i-lucide-list-checks'
    },
    chatTraceLine: {
      slots: {
        suffix: 'font-mono text-xs'
      }
    },
    chatPlan: {
      slots: {
        content: 'text-default'
      }
    }
  }
})
```

For Tailwind CSS class completion inside the theme strings of `app.config.ts` and the `ui` prop in VS Code, add the settings from Nuxt UI's Installation page to `.vscode/settings.json`:

```json
{
  "tailwindCSS.classAttributes": ["class", "ui"],
  "tailwindCSS.classFunctions": ["defineAppConfig"],
  "editor.quickSuggestions": { "strings": "on" }
}
```

A component built on a line passes the line's keys on from its own `ui`, so one instance can be themed without changing every line in the app: `trigger`, `leading`, `leadingIcon`, `chevronIcon`, `label`, `suffix`, `trailingIcon`, `content`, `body` and `actions` reach the header line of `UChatPlan`, `UChatTask`, `UChatTerminal`, `UChatSubagent`, `UChatConfirmation`, `UChatSources`, `UChatChainOfThought`, `UChatStackTrace` and `UChatTestResults`. `UChatPlan` keeps `content` for its own block above the steps. The rows take an object of the same keys: `stepLine` (Plan, Task, Chain of Thought), `itemLine` (Sources, Subagent, Queue), `sectionLine` (Queue), `frameLine` (Stack Trace), `suiteLine` and `testLine` (Test Results). Each of these components also has the line's `actions` slot, except `UChatQueue`, which has no header line, and `UChatPlan` has a `step` slot for the detail of each step.

```vue
<UChatTask
  text="Added a sitemap"
  :steps="steps"
  :ui="{ label: 'font-medium', stepLine: { suffix: 'font-mono' } }"
>
  <template #actions>
    <UButton label="Open the sitemap" size="xs" color="neutral" variant="outline" />
  </template>
</UChatTask>
```

### Limitations

Of the Nuxt UI `ui.theme` options in `nuxt.config.ts`, `transitions` is applied to these components. A color the app adds under `ui.theme.colors` needs nothing from this module: `UChatQuestionnaire` passes its `color` to Nuxt UI's own components. `prefix` (a Tailwind class prefix) and `unstyled` are not applied yet. `defaultVariants` has no effect because the components have no `color` or `size` default of their own.

## Options

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@nuxt/ui', 'nuxt-agent-ui'],
  css: ['~/assets/css/main.css'],
  agentUi: {
    // Prefix for the components of this module. Defaults to `U`.
    prefix: 'U'
  }
})
```

In a Vue app, both functions take the same options. `withAgentUi()` reads `prefix` and `agentUi()` reads the rest.

```ts
// vite.config.ts
const options = {
  // Prefix for the components of this package. Defaults to `U`.
  prefix: 'U',
  theme: {
    // Transition classes on the components. Defaults to `true`. Set it to match Nuxt UI's `theme.transitions`.
    transitions: true
  }
}

export default defineConfig({
  plugins: [vue(), ui(withAgentUi({}, options)), agentUi(options)]
})
```

## Development

```bash
pnpm install
just dev      # run the Nuxt playground
just dev-vue  # run the plain Vue playground
just check    # lint, typecheck, tests, module build and Vue playground build
```

Both playgrounds reload when you edit a file in `src/theme`, with no restart.

See [docs/CONVENTIONS.md](docs/CONVENTIONS.md) for naming, props, slots and theme rules.

## License

[MIT](LICENSE)
