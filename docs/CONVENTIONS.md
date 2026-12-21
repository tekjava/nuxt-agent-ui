# Conventions

Two Nuxt UI versions are named in this file, and they are different things:

- **4.13.1** is the nuxt/ui source the general rules were read from: the `v4` branch at commit a1c8e47 (2026-12-18), whose `package.json` says 4.13.1.
- **4.13.3** is the `@nuxt/ui` release installed here. `just check` runs against it, and the `ChatTool` and `ChatReasoning` props, slots and themes this module copies were read from it. Their prop names are the same in both.

Where the two could disagree, 4.13.3 wins, because it is what the code is tested with. Every rule below was read from one of these two, from Reka UI or from the AI SDK docs, not assumed.

The sections are in the order the work was done. The batches record how each component was first designed, and Aligned with Nuxt UI records what changed after them. Where the two disagree, the later section holds.

## Project rules

- No em dashes or en dashes anywhere: files, comments, commits, docs.
- Nuxt UI is the source of truth, see decision 13. No other library is named, credited or copied from in any tracked file.
- Conventional commits, one logical change per commit, `just check` green before each commit.
- No explanatory comments unless the logic is not obvious.

## Naming

- Component files are PascalCase in `src/runtime/components/` (`ChatTrace.vue`). Theme files are kebab-case in `src/theme/` (`chat-trace.ts`). The app.config key is camelCase (`chatTrace`).
- Nuxt UI registers with `addComponentsDir({ path, pathPrefix: false, prefix: options.prefix })`, default prefix `U`. This module has its own `agentUi.prefix` option, also defaulting to `U`, so tags read `<UChatTrace>` next to `<UChatTool>` and a consumer can rename ours if Nuxt UI ever ships the same name.
- Each component exports `<Name>Props`, `<Name>Emits` and `<Name>Slots` from a plain `<script lang="ts">` block above `<script setup>`.
- Every rendered element carries `data-slot="<slot name>"`, matching its theme slot key.

## Props and slots

Nuxt UI prefers one component configured by props, with named slots as escape hatches, over many small composed parts. Follow that.

- Text content is a string prop (`text`, `suffix`). The Chat family adds no slot per prop: `ChatTool` has only `default` and `actions`.
- Icons are Iconify names typed `IconProps['name']` and tagged `@IconifyIcon` in JSDoc. Defaults come from `appConfig.ui.icons`, never from a name hardcoded in a component. See Icon keys.
- Booleans default to `false` with `@defaultValue` in JSDoc. Chat components use `loading`, `error`, `streaming`.
- Collapsible components extend `Pick<CollapsibleRootProps, 'defaultOpen' | 'open' | 'disabled' | 'unmountOnHide'>` from reka-ui, declare `open: undefined` in `withDefaults`, and emit `update:open`.
- Every component ends its props with `class?: any` and `ui?: <Name>['slots']`.
- Lists take an `items` array plus per-item slots. Action rows take `actions?: ButtonProps[]` and an `actions` slot.
- Slots are typed `name?(props: {...}): VNode[]`. The default slot of a collapsible is its body, and the trigger only becomes interactive when that slot exists (`hasContent`).
- `defineOptions({ inheritAttrs: false })` and bind `$attrs` on the root when the root is a reka-ui primitive.
- Streaming text renders through `UChatShimmer` (`shimmer` prop passes `duration` and `spread`).

## Theme file shape

```ts
import type { ModuleOptions } from '../module'

export default (options: Required<ModuleOptions>) => ({
  slots: { root: '', trigger: ['...', options.theme.transitions && 'transition-colors'] },
  variants: { error: { true: { trigger: 'text-error' } }, pending: { true: { trigger: 'opacity-60' } } },
  compoundVariants: [],
  defaultVariants: {}
})
```

- A theme is a tailwind-variants config: `slots`, `variants`, `compoundVariants`, `defaultVariants`. It is either a plain object or a function of module options, so it can read `options.theme.transitions`.
- Nuxt UI writes each theme to `.nuxt/ui/<kebab>.ts` as a build template (`write: true`), and components import it as `#build/ui/<kebab>`. Tailwind sees the classes through `@source "./ui";` in the generated `#build/ui.css`.
- This module does the same under its own folder: `.nuxt/agent-ui/<kebab>.ts`, imported as `#build/agent-ui/<kebab>`, scanned through `#build/agent-ui.css`, which the consumer pulls in with `@import "nuxt-agent-ui";`. Classes must live in the theme file, never in a component template, or Tailwind will not see them.
- `.nuxt/types/agent-ui.d.ts` augments `#build/ui` with our themes, which is what types `ui.chatTrace` in `app.config.ts`.
- Nuxt UI internals are imported from its public subpaths: `@nuxt/ui/utils/tv`, `@nuxt/ui/composables/useComponentProps`, `@nuxt/ui/components/Icon.vue`, and types from `@nuxt/ui`.
- In the component: `type ChatTrace = ComponentConfig<typeof theme, AppConfig, 'chatTrace'>`, then `const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.chatTrace || {}) })({ ...variants }))`, and each element uses `ui.slot({ class: props.ui?.slot })`. Root also merges `props.class`.
- Override order, weakest to strongest: theme file, `app.config.ts` `ui.<name>`, the `ui` prop, the `class` prop (root only). `useComponentProps('<name>', props)` adds `UTheme` and `defaultVariants` from app.config to the prop defaults.
- Use Nuxt UI semantic tokens only, never raw palette classes: `text-muted`, `text-dimmed`, `hover:text-default`, `text-error`, `border-default`, and for focus `outline-primary/25 focus-visible:outline-3`, as `ChatTool` does. Logical properties (`ms-*`, `ps-*`, `text-start`) keep the layout right in RTL. Streaming text renders through `UChatShimmer`, and a collapsible animates with `animate-[collapsible-down_200ms_var(--ease-out)]` and `collapsible-up`.

Light and dark need no extra classes: the semantic tokens resolve through `--ui-*` CSS variables.

## Message data contract

Nuxt UI Chat components consume the Vercel AI SDK `UIMessage` directly (peer dependency `ai` `^6 || ^7`). They define no message type of their own.

**The mappings in this document and in the README target AI SDK v7.** They were checked on 2026-12-19 against the v7 docs at ai-sdk.dev: the `UIMessage` reference, Chatbot, Chatbot Tool Usage, Streaming Custom Data, Subagents, the `useChat` reference and the 6.x to 7.0 migration guide. The `ai` package is a dev dependency since Batch 2 (7.1.15), for one test: `test/sendAutomaticallyWhen.spec.ts` runs its two `sendAutomaticallyWhen` helpers. The components and playgrounds do not import it, so `just check` does not typecheck the mappings against it. The Confirmation and Questionnaire examples in the README were typechecked by hand on 2026-12-19, after the Batch 2 review found that the two client examples failed: every code block of the two sections and of the section on both in one chat was copied unchanged into a fresh Nuxt 4.7.1 app with `@nuxt/ui` 4.13.3, `ai` 7.1.15, `@ai-sdk/vue` 4.0.205 and this package from its tarball, and `nuxt typecheck` passed. That check is not automated, so repeat it when one of those examples changes. The examples of Batch 1 and the mapping tables in this document were not typechecked that way. Two rules came out of it. A tool part has `approval` as an optional field, so read it only behind a check. And a streamed `input` is partial at every level, down to `undefined` entries in its arrays, so it is not assignable to `Partial` of a props type: take it as `DeepPartial` and build the complete items. Both playgrounds list it as a dev dependency too, though they do not import it: `@nuxt/ui` has `ai` as an optional peer, and with `ai` in the root package only, pnpm installed a second copy of `@nuxt/ui` for the playgrounds, which broke the plain Vue build (the Vite plugin swaps `Link.vue` in one copy and not the other). Every part type, tool state and field the mappings read also exists under the same name in v6. What is v7 only is marked as such below.

- `ChatMessageProps<TMetadata, TDataParts, TTools> extends UIMessage<...>`: `id`, `role`, `parts`, optional `metadata`. The generics are in the SDK's own order: metadata, data parts, tools. `UIMessage` has no `content` field in v7; the `content` prop that Nuxt UI's `ChatMessage` still accepts is its own, deprecated in favor of `parts`.
- `UChatMessages` and `UChatMessage` expose a `#part="{ part, index, message }"` slot. Parts the slot does not render fall back to the default text output.
- Part types rendered in the Nuxt UI examples: `text`, `reasoning` (both with an optional `state: 'streaming' | 'done'`), `tool-<name>` (`toolCallId`, `state`, `input`, `output`, `errorText`), `source-url`, `file`, `data-<name>` (`id?`, `data`).
- Other part types in v7, which a `#part` slot that switches on `part.type` has to let through: `dynamic-tool` (a tool with no static type, with `toolName` in place of the name in the type), `source-document`, `step-start`, `custom`, and `reasoning-file`, which is new in v7 (`mediaType`, `url`; in v6 these files came as `file`).
- Tool states, unchanged from v6 to v7: `input-streaming`, `input-available`, `approval-requested`, `approval-responded`, `output-available`, `output-error`, `output-denied`. The v7 `ToolUIPart` reference type lists the first six and the tool usage guide adds `output-denied`, so handle all seven.
- A streamed tool result is `output-available` with `preliminary: true` until the last one. Each preliminary output replaces the one before.
- Tool approval. The part carries `approval: { id, approved?, reason? }` from `approval-requested` on, and the reader answers with `addToolApprovalResponse({ id, approved })`. In v7 approval is asked for with `toolApproval: { <tool>: 'user-approval' }` on `streamText` or the agent; `needsApproval` on the tool is the v6 name, deprecated in v7. Also v7 only: decisions made without the reader pass through the same states with `approval.isAutomatic === true`, and need no response. `UChatConfirmation` renders the approval prompt, see Batch 2. The other components render none, and treat the states as in the Terminal table below.
- The client reports a tool result with `addToolOutput({ tool, toolCallId, output })`, or `{ tool, toolCallId, state: 'output-error', errorText }`. `addToolResult` is the deprecated older name.
- To find tool parts use `isToolUIPart`. `isToolOrDynamicToolUIPart` is removed in v7.
- In Vue the client is the `useChat` composable of `@ai-sdk/vue` in v7, which returns `messages`, `status` and `error` as refs. The `Chat` class is the v6 way and still works as a deprecated export. `status` is `'submitted' | 'streaming' | 'ready' | 'error'` in both.
- Helpers live in `@nuxt/ui/utils/ai`: `isPartStreaming(part, streaming)`, `isToolStreaming(part, streaming)`, `isToolApprovalPending(part)`, `getTextFromMessage(message)`.

Our components stay presentational: they take plain props, not parts. Each docs page and playground page shows the part to props mapping. Plan uses a custom data part streamed with a fixed id so it updates in place:

```ts
type PlanData = { text: string, steps: { text: string, status: 'done' | 'running' | 'pending' | 'error' }[] }
// part: { type: 'data-plan', id: 'plan', data: PlanData }
```

On the server a data part is written with `writer.write({ type: 'data-plan', id: 'plan', data })` inside `createUIMessageStream`, and writing again with the same `id` replaces the part in place. That is unchanged in v7. What v7 changes around it: the model's stream is merged with the top-level `toUIMessageStream({ stream: result.stream })` (the `result.toUIMessageStream()` method is deprecated), and a stream that writes its own parts first starts the message with `writer.write({ type: 'start' })` and merges with `sendStart: false`. A part written with `transient: true` never reaches `message.parts`, only `onData`, so the parts our components render must not be transient.

## How Trace maps onto Nuxt UI

Nuxt UI has one component per job (`ChatTool`, `ChatReasoning`), and they share prop names and theme keys. `UChatTraceLine` uses the same names with the same meaning, so a reader of `ChatTool` already knows it. `UChatTrace` is the list that holds lines.

| Part | Here |
| --- | --- |
| The list | `UChatTrace`: the list root. Default slot, or `items: ChatTraceItem[]` (line props plus `content`). |
| The text | `UChatTraceLine` with `text`. Truncates. Shimmers while `streaming`. |
| The suffix | `suffix`. Inside the label, as in `ChatTool`, with its classes `text-dimmed ms-1`. |
| The icon | `icon`. `loading` shows `loadingIcon` spinning and `error` shows `errorIcon`, both in place of `icon`, as in `ChatTool`. |
| The state | Booleans: `loading`, `error`, `streaming`, `pending`. `loading` wins over `error`, and both win over `pending`. |
| The body | Default slot. With a slot the row is a button with `aria-expanded`; `defaultOpen`, `open`, `disabled`, `unmountOnHide`, `update:open`. |
| A link | `to` and `target`, rendered through `ULink`. |
| A list in a line | A `UChatTrace` in the default slot of a line. |

Theme keys shared with `ChatTool`: `root`, `trigger`, `leading`, `leadingIcon`, `chevronIcon`, `label`, `suffix`, `trailingIcon`, `content`, `body`, `actions`. Variants shared: `variant`, `chevron`, `loading`, `error`, `alone`.

What `UChatTraceLine` has that `ChatTool` lacks:

- **Link support.** `to`, `target` and `externalIcon` props, an `externalLabel` prop for the sr-only "(opens in a new tab)" text, and theme keys `externalIcon` and `externalLabel`.
- **The suffix is ChatTool's, and its truncation is an upstream fix.** Aligned on 2026-12-19, by decision 13. The `suffix` span is a child of the `label` span with `text-dimmed ms-1`, as in `ChatTool` 4.13.3 (`ChatTool.vue` line 104, theme key `suffix`). `label` is `truncate`, so a long `text` pushes the suffix past the ellipsis and hides it. The line used to keep the suffix as a sibling after the label so that it stayed whole. That is a bug fix, neither accessibility nor security, so it is not a difference this library keeps: it is recorded as a fix to propose for `ChatTool` itself, and the line takes it when `ChatTool` does. Our only additions on the element are `dir="auto"` and the `title` from `suffixTitle`. The sr-only `statusLabel` and `externalLabel` follow the label.
- **`pending`.** A boolean for work that has not started, with a `pending` variant that dims the trigger. Plan steps need it.
- **Trigger element.** A row with no slot and no `to` is a `span`, plain text and not a tab stop, where `ChatTool` renders a disabled button. The `interactive` variant holds the hover and focus classes. A slot wins over `to`.
- **Body.** Aligned on 2026-12-19, by decision 13. `body` is ChatTool's flat body, `text-sm text-dimmed whitespace-pre-wrap` with `pt-2`, with no indent and no start border. A list or a line in a body is indented under the text of its parent (2026-12-20, see After the browser check). It has `whitespace-pre-wrap` like `ChatTool`, so line breaks in output are kept. The cost is the same as upstream: text written on its own line in a template keeps one leading space, so wrap output in an element or bind it.

Nothing `ChatTool` has is missing from `UChatTraceLine`. `variant` (`inline`, `card`) was built on 2026-12-19, see decision 11. `actions`, its slot and its auto-open on actions were added for Batch 2, see "ChatTraceLine gets `actions` first".

Rules of behavior:

- State is also written in the text ("Running pnpm build", "Failed to run pnpm build"), because color and motion alone are not accessible.
- Where the caller's text cannot carry the state, a visually hidden label does. The rows of `UChatQueue` and the steps of `UChatPlan` keep one text through every status, and the icon that shows the status is hidden from screen readers, so each row ends with a `statusLabel`: "(not started)", "(in progress)", "(done)" or "(failed)". `statusLabel` is a prop of `UChatTraceLine`, rendered like `externalLabel` in an `sr-only` span after the text. Queue and Plan set it from `pendingLabel`, `runningLabel`, `doneLabel` and, on Plan, `errorLabel`. An empty string removes it. A row follows the same stopped rule as its icon: a step left running reads "(not started)" once streaming stopped. Task steps need none, because the caller writes their state in the text.
- Buttons never sit inside the trigger.

`UChatPlan` is a `UChatTraceLine` with `defaultOpen` whose body is an optional `content` and a `UChatTrace` of steps. Props `text`, `suffix` (defaults to `progressLabel`, "n of m done"), `content`, `steps`, `streaming`, `icon`, `doneIcon`, `runningIcon`, `pendingIcon`, `errorIcon`. A step is `{ text, suffix?, status }` with `status` one of `done`, `running`, `pending`, `error`, mapped onto line props: `done` sets the done icon, `running` sets the running icon and `streaming`, `pending` sets the pending icon and `pending`, `error` sets `error`. When the plan is not `streaming`, a step still marked `running` renders as pending. A pattern built on Trace composes `UChatTraceLine` and `UChatTrace` and adds its own small theme (`chatPlan`: `root`, `content`, `steps`, `step`) instead of restyling the line.

## Icon keys

No component names an icon. Each default is read from `appConfig.ui.icons`, so one line in `app.config.ts` changes it everywhere.

Existing Nuxt UI keys we reuse: `loading`, `error`, `chevronDown` (as `ChatTool`), `external`, and `success` for a plan step that is done.

Keys this module adds, defined in `src/icons.ts`. On adoption they move into Nuxt UI's `src/theme/icons.ts`:

| Key | Default | Used for |
| --- | --- | --- |
| `plan` | `i-lucide-route` | The `UChatPlan` trigger icon. |
| `stepRunning` | `i-lucide-circle-dot` | The plan step that is running. |
| `stepPending` | `i-lucide-circle` | A plan step or a todo that has not started. |
| `queueTodo` | `i-lucide-list-todo` | The To do section of `UChatQueue`. |
| `queueCompleted` | `i-lucide-list-checks` | The Completed section of `UChatQueue`. |
| `terminal` | `i-lucide-terminal` | `UChatTerminal`. |
| `sources` | `i-lucide-globe` | `UChatSources`. |
| `stackFrame` | `i-lucide-file-code` | One of the caller's frames in `UChatStackTrace`. |
| `stackFrames` | `i-lucide-layers` | The folded frames outside the app of `UChatStackTrace`. |
| `tests` | `i-lucide-flask-conical` | `UChatTestResults`. |
| `testSuite` | `i-lucide-file-code` | A suite of `UChatTestResults`. |
| `testSkipped` | `i-lucide-circle-dashed` | A skipped test. |

The module adds them to `nuxt.options.appConfig.ui.icons` without overwriting a value the app already set. It mutates that object in place on purpose: Nuxt UI keeps a reference to it and generates the `appConfig.ui.icons` key union in `.nuxt/types/ui.d.ts` from its keys, so our keys are typed and autocompleted with no separate declaration file. Replacing the object instead of mutating it drops them from the union.

## Locale keys

Nuxt UI resolves strings with `useLocale().t('<component>.<key>')` from `src/runtime/locale/<code>.ts`. We cannot add messages from outside, so each string is a prop with an English default. On adoption the props stay as overrides and their defaults become `t()` calls, which needs these keys in `en.ts` and every other locale file, with placeholders in the same `{name}` form as `carousel.goto`:

```ts
messages: {
  chatPlan: {
    progress: '{done} of {total} done',
    done: '(done)',
    running: '(in progress)',
    pending: '(not started)',
    error: '(failed)'
  },
  chatTraceLine: {
    external: '(opens in a new tab)'
  }
}
```

| Key | Prop today | Used for |
| --- | --- | --- |
| `chatPlan.progress` | `progressLabel` on `UChatPlan` | The default `suffix`, counted from `steps`. |
| `chatTraceLine.external` | `externalLabel` on `UChatTraceLine` | sr-only text after the label of a link that opens in a new tab. |

## Tests and docs

- Tests mirror Nuxt UI: Vitest, `mountSuspended` from `@nuxt/test-utils/runtime`, a `renderEach` table of prop and slot cases snapshotting HTML, behavior tests on `data-slot` and `data-state`, and one `vitest-axe` accessibility test per component.
- Docs pages follow the Nuxt UI component page. See Docs page format.

## Docs page format

No docs site exists yet and none is built by this section. It fixes the shape of a page for when one is. On 2026-12-19 a page was first given another article structure. Decision 13 withdrew that the same day, and a docs page is a Nuxt UI component page again.

**The structure is Nuxt UI's.** A docs page follows the component pages of the Nuxt UI docs, `ChatTool` and `ChatReasoning` first. In order:

1. **Frontmatter.** `title`, `description`, `category` and `links`, as on a Nuxt UI component page.
2. **Usage.** The smallest example, then one `###` per prop, each with `::component-code`.
3. **Examples.** One per thing the component does, with the AI SDK mapping as a table and one example, and the server side where it matters. A streaming example has a Replay control.
4. **Accessibility.** What the component does for keyboard and screen reader users, and what is left to the caller.
5. **API.** Props, slots and emits.
6. **Theme.** The theme keys and the `app.config.ts` example.
7. **Changelog.**

**Everything on the page is a Nuxt UI component.** All of the following were checked to exist in `@nuxt/ui` 4.13.3:

| Part of the page | Nuxt UI component |
| --- | --- |
| Center column and right rail | `UPage` with its `right` slot, `UPageBody` |
| Title and description | `UPageHeader` |
| Outline of the page | `UContentToc` in the `right` slot |
| Left navigation, previous and next | `UContentNavigation`, `UContentSurround` |
| Framework tabs | `UTabs` |
| Package manager tabs | The prose code group (`ProseCodeGroup`), synced across the page |
| Preview with a code view | The prose code preview (`ProseCodePreview`) around the live example and its code |
| Code blocks | `ProsePre` |
| API tables | The prose table and field components (`ProseTable`, `ProseFieldGroup`, `ProseField`) |

The prose components only exist when prose is enabled, which a docs site built on Nuxt Content does. That limit applies to the docs site alone: the components of this module still depend on none of them, for the reason given for Terminal.

What does not change:

- **The README** keeps its own shape, one section per component. It is not a docs page.
- **The playground pages** are the review surface and do not stand in for a docs page, but they borrow its format: a left sidebar for navigation, and per page a title, a description and one preview per example that follows the site's color mode, with its code under it. Replay and Reset live inside each example, no page header holds a control, and the code view is read from the page source.
- **Not decided here:** the docs framework, the URL scheme, and how the preview's code view is produced from the example's source. They belong to the commit that builds the site.

## Components

Built on the line and the list: Plan (`UChatPlan`), Queue (`UChatQueue`), Task (`UChatTask`), Terminal (`UChatTerminal`), Subagent (`UChatSubagent`), Confirmation (`UChatConfirmation`), Sources (`UChatSources`), Chain of Thought (`UChatChainOfThought`), Stack Trace (`UChatStackTrace`), Test Results (`UChatTestResults`). Built from Nuxt UI's form components: Questionnaire (`UChatQuestionnaire`).

Nuxt UI already ships `ChatMessages`, `ChatMessage`, `ChatPrompt`, `ChatReasoning`, `ChatTool` and `ChatShimmer`. Those are not rebuilt here.

## Batch 1: Queue, Task, Subagent, Terminal

Designed on 2026-12-19. All four are built as designed here, with the changes listed under As built.

Each component follows `UChatPlan`: one component configured by props, built from `UChatTraceLine` and `UChatTrace`, with its own small theme and no restyling of the line.

### What Nuxt UI 4.13.3 already covers

| Pattern | Closest in Nuxt UI | Why it is not enough |
| --- | --- | --- |
| Queue | `Timeline`, `Stepper`, `CheckboxGroup` | They list items with a state, but not as trace lines, and none splits a list into two collapsible sections. |
| Task | `ChatTool` | One collapsible line with `loading` and `error`. It has no list of steps and does not derive its state from them. |
| Subagent | `ChatTool`, `Badge` | A subagent is a tool call, and `ChatTool` renders its line. It has no nested trace, prompt or result. `Badge` is reused for the model and tools. |
| Terminal | `ChatTool` (`card` variant has a scrolling body), `ProsePre` | `ChatTool` has no exit code and no code block. `ProsePre` is a code block with a copy button, but its theme file only exists when prose is enabled, so we cannot depend on it. |

Reused from Nuxt UI by all four: `ChatShimmer` (through the line), `Icon`, `Link`, and the icon keys `success`, `loading`, `error` and `chevronDown`.

### How each differs from ChatPlan

| | Plan | Queue | Task | Subagent | Terminal |
| --- | --- | --- | --- | --- | --- |
| Root | one line | a trace of up to two lines | one line | one line | one line |
| List | every step, from the start | every todo, in two sections | each step once taken | tool calls so far | none, an output block |
| Pending rows | yes | yes | none | none | none |
| Title | the goal, plus "2 of 4 done" | "To do (2)", "Completed (1)" | what it is doing, then what it did | "Ran the log reader" | "Ran pnpm build" |
| Starts open | yes | To do yes, Completed no | while running, closing after it | yes | once output arrives, closing after the command |
| A row still running when the chat stops | shown as pending | shown as pending | shown as failed | the caller sets `error` | the caller sets `error` |
| Per reply | one | one | one or more | one or more | one or more |

The stopped row rule: Plan and Queue have a pending state, so a step that stopped before it finished goes back to pending. Task has no pending state, so a stopped step can only read as done or failed, and it shows as failed.

Task and Terminal open themselves while work runs. That logic is one shared composable, `src/runtime/composables/useAutoOpen.ts`, and both components expose it under the prop names and meanings of Nuxt UI's `ChatReasoning` 4.13.3, read from `dist/runtime/components/ChatReasoning.vue`:

- `autoOpen` (default `true`): open when the work starts.
- `autoCloseDelay` (default `500`): milliseconds to wait before closing when the work ends. `0` disables closing.
- A failure opens the line and keeps it open, so the reader sees what went wrong. A failure is a Task with a failed step, including a step left running when the chat stopped, or a Terminal with `error` or an `exitCode` other than `0`. The line opens when the failure happens, whatever came before: when the work was never running in the composable's sense (a command that failed before it printed anything, which is where the AI SDK's `output-error` lands), when a close was still waiting (it is cancelled), and when the close had already fired (the line opens again). It closes by itself only after success. Like the opening at the start of the work, this needs `autoOpen` and stops once the reader toggled the line. A line that is mounted already failed, such as an old message, follows `defaultOpen`: only a failure that happens while it is mounted opens it. This is a difference from `ChatReasoning`, which has no error state and always closes. The reader can still close the line.
- `defaultOpen` sets the first state of a line that is not running when it mounts. A line that mounts while its work runs opens whatever `defaultOpen` says, because the start of the work opens it, as in `ChatReasoning`; only `autoOpen` false keeps it closed, and then `defaultOpen` decides.
- `open` makes the line controlled. `update:open` is emitted for the reader's clicks and for the automatic changes alike, as `ChatReasoning` does.
- A new run cancels a close that was still waiting.
- The reader's toggle wins for the life of the component. After the first click on the line, at any time, it no longer opens or closes by itself. This is a difference from `ChatReasoning`, which only skips the close when the toggle happened during the run and forgets it at the next run. The reason is accessibility: content that a reader opened or closed must not move again without them (WCAG 3.2.2, On Input).
- The run of a Task is its `streaming` prop, while it has not failed, and not its running step. A gap between two steps is then not the end of the work, however long it is, so the line neither closes nor reopens there. `streaming` belongs to one task: pass it to the task being worked on and not to those already finished, or they stay open.

Subagent does not use it. A subagent starts open and stays open so the result stays visible, which is a plain `defaultOpen`.

**`useAutoOpen` stays internal.** It is imported by relative path by Task and Terminal, this module registers no auto-import for it, and it is not part of the documented API. It keeps its four positional arguments while it has two callers that we own.

What "public" would mean on adoption, read from `@nuxt/ui` 4.13.3: a file in `runtime/composables` is not auto-imported by being there. Nuxt UI auto-imports the names in an explicit list (`publicComposables` in `dist/shared/`, twelve files, `useScrollShadow` among them), and re-exports a longer list from `composables/index`. Every file in the folder is still reachable by path through the `./composables/*` package export, as `useComponentProps` is. So adoption makes `useAutoOpen` reachable by path, and public only if it is added to those lists.

Recommendation for adoption: move `ChatReasoning` onto the composable, and keep it out of `publicComposables`. Options considered:

1. **Do nothing: two implementations.** `ChatReasoning.vue` keeps its own open, timer and toggle logic (about 60 lines of its script) and the composable repeats it for Task and Terminal. Loses because a fix to one, such as the timer cleanup, has to be remembered in the other.
2. **The reverse: drop the composable and copy `ChatReasoning`'s logic into Task and Terminal.** Loses because it makes three copies, and Task and Terminal need two rules `ChatReasoning` does not have.
3. **`ChatReasoning` moves onto the composable. Recommended.** One implementation with three callers. It needs two changes first, so that `ChatReasoning` keeps its exact behavior: the arguments become one options object (`{ active, failed, emit }`), and the two rules that differ become options that `ChatReasoning` leaves off, the failure rule (no `failed` given means no error state, which already works) and the reader's toggle kept for the life of the component (`ChatReasoning` forgets it at the next run). `ChatReasoning`'s duration timer stays in the component, since it is not about the open state.
4. **Make it public and auto-imported.** Loses for now: nothing outside the Chat family has asked for it, and a public signature is harder to change than an internal one.

### UChatQueue

The agent's todo list in two sections. A section with no items is not rendered. An item with a `description` expands, one without stays a plain line.

| Props | |
| --- | --- |
| `items` | `ChatQueueItem[]`: `{ text, suffix?, description?, status: 'pending' \| 'running' \| 'done' }`. `pending` and `running` go in To do, `done` in Completed. |
| `streaming` | The item that is `running` shimmers only while this is true. |
| `todoLabel`, `completedLabel` | Section titles. `{count}` is replaced. |
| `todoIcon`, `completedIcon` | Section icons. |
| `pendingIcon`, `runningIcon`, `doneIcon` | Item icons, the same props and defaults as `UChatPlan`. |
| `defaultValue` | `('todo' \| 'completed')[]`, the sections that start open. Default `['todo']`. |
| `modelValue` | The open sections, controlled. Works with `v-model`. |
| `unmountOnHide`, `chevron`, `chevronIcon`, `shimmer` | Passed to the lines. |
| `class`, `ui` | |

- **Slots:** `description({ item, index })`.
- **Emits:** `update:modelValue`, with the open sections in the order To do, Completed. See Decision 1.
- **Theme keys (`chatQueue`):** `root`, `section`, `items`, `item`.
- **Reuses:** `UChatTrace` as the root and inside each section, `UChatTraceLine` for the two section lines and every item.
- **Icon keys added:** `queueTodo` (`i-lucide-list-todo`), `queueCompleted` (`i-lucide-list-checks`). Reused: `stepPending`, `stepRunning`, `success`.
- **English text:** `todoLabel` (`'To do ({count})'`), `completedLabel` (`'Completed ({count})'`), and the status of each todo for screen readers: `pendingLabel` (`'(not started)'`), `runningLabel` (`'(in progress)'`), `doneLabel` (`'(done)'`).

AI SDK: the agent writes the whole list with a tool on each call, so take the last call whose input is not still streaming. `input` is partial while the state is `input-streaming` and complete in every later state. If the tool is dynamic the part is `dynamic-tool` with `toolName: 'writeTodos'`.

```ts
const todos = message.parts
  .filter(part => part.type === 'tool-writeTodos' && part.state !== 'input-streaming')
  .at(-1)?.input?.todos
```

| Todo (`content`, `status`) | Item |
| --- | --- |
| `content` | `text` |
| `pending` | `status: 'pending'` |
| `in_progress` | `status: 'running'` |
| `completed` | `status: 'done'` |
| chat is streaming and this is the last message | `streaming` on the component |

### UChatTask

A piece of work whose steps appear as the agent takes them. The task's state comes from its steps.

| Props | |
| --- | --- |
| `text`, `suffix` | The caller writes the tense: "Updating the page metadata", then "Updated the page metadata". |
| `steps` | `ChatTaskStep[]`: `{ text, suffix?, icon?, to?, target?, status?: 'done' \| 'running' \| 'error' }`. `status` defaults to `done`. |
| `streaming` | A `running` step counts as running only while this is true. Once false it counts as failed. |
| `icon` | Shown when every step is done. |
| `loadingIcon`, `errorIcon` | Shown while a step runs, and when a step failed. |
| `autoOpen`, `autoCloseDelay` | As on `ChatReasoning`, except that a failed task does not close by itself and the reader's toggle is kept for good. The work is running while `streaming` is true and no step has failed. |
| `open`, `defaultOpen`, `disabled`, `unmountOnHide`, `chevron`, `chevronIcon`, `shimmer` | As on the line. |
| `class`, `ui` | |

- **Derived state:** failed when any step is `error`, or is `running` after streaming stopped. Otherwise running when any step is `running`. Otherwise done. Running sets `loading` and `streaming` on the line, failed sets `error`.
- **Slots:** none.
- **Emits:** `update:open`.
- **Theme keys (`chatTask`):** `root`, `steps`, `step`.
- **Reuses:** `UChatTraceLine` for the task and each step (a step with `to` is a link), `UChatTrace` for the steps.
- **Icon keys added:** none. Reused: `success`, `loading`, `error`.
- **English text:** none. The title is the caller's.

AI SDK: stream each task as a data part with its own `id`, so writing it again with one more step updates it in place. The part's `data` uses the names of the component props, `{ text, steps: [{ text, status }] }`, as in the README, so it can be bound as it is.

| `data-task` part | Props |
| --- | --- |
| `data.text` | `text` |
| `data.steps[].text`, `.status` | `steps[].text`, `.status` |
| `id` | `key` |
| chat is streaming, this is the last message and this is its last `data-task` part | `streaming` |

### UChatSubagent

A run handed to a subagent: the line, and under it what it was asked, the tool calls it made and what it found.

| Props | |
| --- | --- |
| `text`, `suffix` | "Ran the log reader", and how long it took. |
| `loading`, `error`, `streaming` | The `ChatTool` booleans, passed to the line. |
| `icon` | Shown when the run is done. |
| `loadingIcon`, `errorIcon` | As on the line. |
| `model` | Shown as a badge. |
| `tools` | `string[]`, shown as badges after the model. |
| `prompt` | The task the subagent was given. |
| `items` | `ChatTraceItem[]`: the tool calls, rendered by a nested `UChatTrace`. |
| `result` | What the subagent reported. |
| `open`, `defaultOpen` (default `true`), `disabled`, `unmountOnHide`, `chevron`, `chevronIcon`, `shimmer` | As on the line. |
| `class`, `ui` | |

- **Slots:** `prompt`, `default({ open })`, `content({ item, index })` (the detail of one item, forwarded to the nested trace, where the slot has the same name), `result`. The default slot is the tool calls: it replaces the lines rendered from `items`, between the prompt and the result, to compose `UChatTraceLine` or `UChatTerminal` rows. It is not the whole body as in `ChatTool` and `ChatReasoning`, because the body here has four parts in a fixed order and each has its own slot or prop. It receives `{ open }` like theirs.
- **Emits:** `update:open`.
- **Theme keys (`chatSubagent`):** `root`, `wrapper`, `badges`, `model`, `tool`, `prompt`, `items`, `result`.
- **Reuses:** `UChatTraceLine` for the run, `UChatTrace` with `items` for the tool calls, Nuxt UI `UBadge`.
- **Icon keys added:** none. Reused: `success`, `loading`, `error`.
- **English text:** none.

The line does not expand until there is something to show: a prompt, a model, tools, an item or a result.

AI SDK: a subagent is a tool whose `execute` is an async generator that yields the subagent's own `UIMessage` as it grows, read with `readUIMessageStream`. This is the pattern of the v7 Subagents guide. Each yield is a preliminary output that replaces the one before, so check `preliminary` before showing "Ran". A subagent tool cannot use tool approval, so the approval states do not occur here.

| Tool part | Props |
| --- | --- |
| `input-streaming`, `input-available`, or `output-available` with `preliminary: true`, while the chat streams | `loading`, `streaming`, `text: 'Running ...'` |
| `output-available` | `text: 'Ran ...'` |
| `output-error`, or a running state after the chat stopped | `error`, `text: 'Failed to run ...'` |
| `input.task` | `prompt` |
| `output.parts` of type `tool-*` or `dynamic-tool` | `items`, each mapped as a tool call |
| `output.parts` of type `text`, joined | `result` |

### UChatTerminal

A shell command, with its output streaming in underneath.

| Props | |
| --- | --- |
| `command` | The command, placed into the title. |
| `text` | Replaces the title built from `command` and the labels. |
| `suffix` | For example the duration. |
| `output` | The output so far, rendered in a `pre`. |
| `exitCode` | A number other than `0` marks the command as failed. |
| `streaming` | The command is running: the title shimmers. The terminal icon stays. |
| `error` | The command could not be run. |
| `icon` | The terminal icon. It is kept on error. |
| `runningLabel`, `ranLabel`, `exitedLabel`, `failedLabel` | Title templates. `{command}` and `{code}` are replaced. |
| `autoOpen`, `autoCloseDelay` | As on `ChatReasoning`, except that a failed command does not close by itself and the reader's toggle is kept for good. The work is running once `streaming` is true and there is output to show. |
| `open`, `defaultOpen`, `disabled`, `unmountOnHide`, `chevron`, `chevronIcon`, `shimmer` | As on the line. |
| `class`, `ui` | |

- **Title:** `runningLabel` while `streaming`, `failedLabel` on `error`, `exitedLabel` when `exitCode` is not `0`, otherwise `ranLabel`.
- **Slots:** `default` (replaces the output text inside the `pre`).
- **Emits:** `update:open`.
- **Theme keys (`chatTerminal`):** `root`, `output`, `outputBody`. `output` is the block, with the classes of Nuxt UI's `ProsePre`: `rounded-md border border-muted bg-muted`, clipping what is inside, and the outline and border in `primary` when the text inside has focus. `outputBody` is the `pre` inside it: `font-mono text-sm/6` with `px-4 py-3`, wrapped (`whitespace-pre-wrap wrap-break-word`), and the element that scrolls, at most 200px high, the height limit of the card body of `ChatTool`. Inside a card variant it has no height limit of its own (`in-data-[variant=card]:max-h-none`), so the card body is the only scroll area. The scroll shadow mask and the `tabindex`, `role` and `aria-label` of a scrolling block are on `outputBody`.
- **Reuses:** `UChatTraceLine`.
- **Icon keys added:** `terminal` (`i-lucide-terminal`).
- **English text:** `runningLabel` (`'Running {command}'`), `ranLabel` (`'Ran {command}'`), `exitedLabel` (`'{command} exited with code {code}'`), `failedLabel` (`'Failed to run {command}'`), `outputLabel` (`'Output of {command}'`, the accessible name of the block when it scrolls).

The line does not expand until there is output or a default slot.

AI SDK: the tool result arrives only when the command exits. To stream output, the tool writes a data part with the tool call's id, and the client matches the two.

| Parts | Props |
| --- | --- |
| `tool-runCommand` `input.command` | `command` |
| `input-streaming`, `input-available`, or `approval-responded` with `approval.approved` true, while the chat streams | `streaming` |
| `approval-requested` | not running: the command waits for the reader |
| `output-denied`, or `approval-responded` with `approval.approved` false | not run: `text` says so, with `approval.reason` as `output` if there is one |
| `output-available` `output.exitCode` | `exitCode` |
| `output-error`, or a running state after the chat stopped | `error`, with `errorText` as `output` |
| `data-terminal` part whose `id` is the `toolCallId`, `data.output` | `output` |

The first three rows are what Nuxt UI's `isToolStreaming(part, streaming)` from `@nuxt/ui/utils/ai` returns, so use it for `streaming`.

### Icon and locale keys for the batch

| Icon key | Default | Used for |
| --- | --- | --- |
| `queueTodo` | `i-lucide-list-todo` | The To do section of `UChatQueue`. |
| `queueCompleted` | `i-lucide-list-checks` | The Completed section of `UChatQueue`. |
| `terminal` | `i-lucide-terminal` | `UChatTerminal`. |

Locale keys needed on adoption, in the form given under Locale keys:

| Key | Prop today | Default |
| --- | --- | --- |
| `chatQueue.todo` | `todoLabel` | `To do ({count})` |
| `chatQueue.completed` | `completedLabel` | `Completed ({count})` |
| `chatQueue.pending` | `pendingLabel` | `(not started)` |
| `chatQueue.running` | `runningLabel` | `(in progress)` |
| `chatQueue.done` | `doneLabel` | `(done)` |
| `chatPlan.done` | `doneLabel` | `(done)` |
| `chatPlan.running` | `runningLabel` | `(in progress)` |
| `chatPlan.pending` | `pendingLabel` | `(not started)` |
| `chatPlan.error` | `errorLabel` | `(failed)` |
| `chatTerminal.running` | `runningLabel` | `Running {command}` |
| `chatTerminal.ran` | `ranLabel` | `Ran {command}` |
| `chatTerminal.exited` | `exitedLabel` | `{command} exited with code {code}` |
| `chatTerminal.failed` | `failedLabel` | `Failed to run {command}` |
| `chatTerminal.output` | `outputLabel` | `Output of {command}` |

### As built

- **Subagent theme.** Two keys were added to the design, `model` and `tool`, for the badges. `tool` holds `font-mono`, which would otherwise be a class in the template.
- **Subagent `wrapper`.** The element around the whole body was first `chatSubagent.content` with `data-slot="content"`. It was renamed to `wrapper` because the `content` slot is the detail of one item, not that element, and the line's own collapsible is `data-slot="content"` too. A slot and a `ui` key with the same name now mean the same element (`prompt`, `result`). `chatPlan.content` is unchanged: there the slot, the prop and the key all name the text above the steps, though its `data-slot` still repeats the line's.
- **Queue and a stopped todo.** A todo left in progress when the chat stops goes back to the pending icon, by the rule above.
- **Queue open state.** First built as `defaultOpen`, a boolean or `{ todo, completed }`. The boolean opened Completed too, which read as a bug in the browser review, and neither form is a Nuxt UI shape. Replaced by `defaultValue` and `modelValue`, see Decision 1.
- **No attribute to tell the Queue sections apart.** The section lines first carried `data-section="todo"` or `"completed"`. Nuxt UI components only use `data-slot` and `data-state`, so it was removed: both lines are `data-slot="section"`, like the items of an accordion, and To do always comes first. Style one of them through its order (`first:`, `last:`) or through the icon and label props.
- **Queue pending todos are not dimmed.** `UChatQueue` does not set `pending` on the line. Every row of To do would be dimmed otherwise.
- **Task step icons.** A failed step shows the error icon, because the line swaps its icon on `error`. Since 2026-12-20 every step has an icon, see F303 under After the browser check.
- **Packing from a fresh checkout.** `prepack` is `nuxt-module-build build`, as in the Nuxt module starter and in Nuxt UI, and it fails in a fresh checkout until `pnpm dev:prepare` has generated `.nuxt/tsconfig.json`. The starter handles this with a documented step, not with a `prepack` that prepares, and so do we: the README lists `pnpm install`, `pnpm dev:prepare`, `pnpm pack`. `just check` already runs prepare before build.
- **Emits, one way.** Every component built on the line declares its emits as `export interface ChatXEmits extends ChatTraceLineEmits {}` and turns them into listeners with reka-ui's `useEmitAsProps(emits)`, as `ChatPlan` did first. Plan and Subagent bind the listeners on the line (`v-bind="listeners"`). Task and Terminal cannot bind them, because `useAutoOpen` sits between the line's `update:open` and the component's own, so they hand `listeners['onUpdate:open']` to the composable as its emit. Queue is the exception: it emits `update:modelValue`, which the line does not have.
- **Label placeholders.** Terminal fills `{command}` and `{code}` in one pass with a regex and a replacer function (`src/runtime/utils/label.ts`), as the `translate` of Nuxt UI's locale does. The command is inserted as it is, so `$$`, `$&` or a literal `{code}` in it are kept, and a placeholder with no value stays in place. Plan's `progressLabel` and Queue's `todoLabel` and `completedLabel` use the same helper, so every label prop fills its placeholders the same way, each as often as it appears.
- **Terminal output in two elements.** First one `pre` carried the border, the background, the scrolling and the scroll shadow. The shadow is a CSS mask on the element that scrolls, so it faded the border and the rounded corners with the text. Now `output` is an outer `div` with the border, background and rounding, and `outputBody` is the `pre` that scrolls and carries the mask. This is how `ChatReasoning` uses `useScrollShadow`: its `body` scrolls and is masked, and has no border of its own. The scrollbars belong to the element that scrolls, so they are still inside the mask, as they are in `ChatReasoning`.
- **Scrollbars inside the scroll shadow.** `useScrollShadow` returns a CSS `mask-image` for the element that scrolls, and a mask applies to everything the element paints, its scrollbars included. So the ends of the vertical scrollbar fade with the text, and the horizontal scrollbar, which sits in the bottom 24 px, fades while there are lines below it. Nuxt UI's `ChatReasoning` has the same effect on its `body`, and we keep it to stay on Nuxt UI's composable. Fading only the text would need overlay gradients in place of the mask: two elements pinned to the top and bottom edges of `output`, painted from the block's background color to transparent, inset from the scrollbars and shown from the same scroll position. That would no longer use `useScrollShadow`, and it depends on the background being one known color. Not built.
- **Scroll shadow kept up to date.** `useScrollShadow` works out which edges to fade from where the element is scrolled to, and it only looks when the element scrolls or is resized. Output that grows inside a block that keeps its size is neither, so the bottom fade did not show until the reader scrolled once. The Terminal now sends the block a `scroll` event after it mounts, after every render and when it is resized, which makes the composable look again. It uses nothing but the composable's public behavior. `ChatReasoning` does not do this.
- **Terminal output wraps.** The block has `whitespace-pre-wrap wrap-break-word`, as `ProsePre` in 4.13.3 does, so columns of output no longer stay aligned once a line is wider than the block. It was first `whitespace-pre` with a sideways scroll.
- **Terminal output.** A `pre`. It is a tab stop only while it scrolls, in either direction: then it gets `tabindex="0"`, `role="region"` and an `aria-label` from the `outputLabel` prop, so a keyboard reader can reach and scroll it and a screen reader hears what it is. `outputLabel` is a template, `'Output of {command}'`, filled with the label helper, so that several blocks on a page do not all have the same name; `{command}` is the command, or `text` when the line has no command. A block that fits is not focusable, as `ChatTool`'s card body is not. Whether it scrolls is measured after each render and when the block is resized. Text typed in the default slot of a template loses its line breaks to the Vue compiler, so bind it.
- **`defaultOpen` with `autoOpen`.** As in `ChatReasoning`, a line mounted while its work runs opens even with `defaultOpen` false. Use `autoOpen` false to keep it closed.
- **`disabled` and the automatic changes.** `disabled` stops the reader from toggling the line and nothing else: a disabled Task or Terminal still opens with its work and closes after it, as a disabled `ChatReasoning` does, where `disabled` goes to the collapsible and the open state is still set from `streaming`. Tested on both.
- **Composable spec.** `useAutoOpen` has its own spec in `test/composables`, where Nuxt UI keeps its composable specs, mounted through a small harness component. The component specs keep the cases that depend on how each component defines running and failed. Keyboard toggling is tested as far as happy-dom allows: the trigger is a native `button` with `aria-expanded`, which is what makes Enter and Space work in a browser; the key press itself is not simulated.
- **Tests.** Each component has one spec that runs in both the `nuxt` and `vue` Vitest projects, with a snapshot file per project. The auto open tests switch to fake timers after mounting, because `mountSuspended` does not resolve under them in the `nuxt` project.

### Decisions (2026-12-19)

1. **Queue open state.** Revised after the Batch 1 review. The Queue is two collapsible sections, which is `UAccordion` with `type="multiple"`, so it takes that component's props: `defaultValue` and `modelValue` as arrays of `'todo'` and `'completed'`, and it emits `update:modelValue`. `defaultValue` is `['todo']` when not given. A section that has no todos is not rendered but keeps its place in the array, so it comes back in the state it had. The first decision was `defaultOpen` only, as a boolean or one per section, with no controlled state; that form is removed.
2. **`items` or `steps`.** `items` for Queue (a list of todos) and for Subagent (trace items), `steps` for Task, as Plan has.
3. **Status names.** `pending`, `running`, `done`, the names `UChatPlan` uses, not the `in_progress` and `completed` that a todo tool usually writes.
4. **A step still running when the chat stops.** Pending in Plan and Queue, failed in Task. The reason is the one given under the comparison table: only Plan and Queue have a pending state to fall back to.
5. **Terminal title.** `command` plus four label props, with `text` winning, because the title rule (running, exit code, failed) is most of what Terminal adds over a plain line.
6. **Subagent state props.** `loading` and `streaming` stay two booleans, to match `ChatTool`.
7. **Subagent icon.** The check when done, with `icon` as the override. No `subagent` icon key.
8. **Terminal follow output.** Revised after the Batch 1 review: built, as `ChatReasoning` 4.13.3 does it for its text. While `streaming`, when `output` changes and the block is scrolled to within 50 px of its bottom, it scrolls to the newest line; a reader who scrolled further up is left where they are. The block also takes the mask of Nuxt UI's public `useScrollShadow` (`@nuxt/ui/composables/useScrollShadow`, vertical), which fades the edge that has more to scroll to. The update that ends `streaming` is followed too when it brings output, because the last lines usually arrive with it; otherwise the block would stop one chunk short of the bottom. Only the `output` prop is followed: content given through the default slot cannot be watched. The first decision was not to build it.
9. **A failed todo.** None. A todo has no error state.
10. **Build order.** Queue, Task, Terminal, Subagent, so the Subagent example can nest a `UChatTerminal`.
11. **Open while running.** `autoOpen` and `autoCloseDelay`, with `ChatReasoning`'s names, meanings and defaults, on every component that uses `useAutoOpen`: Task and Terminal. One difference, decided after the build: work that ends in failure does not close by itself.

## Batch 2: Confirmation, Questionnaire

Two patterns that put a question in the chat and send the reader's answer back to the model. The design below was approved on 2026-12-19 with the recommendations of all eight open questions, one change to question 2 and one addition, both recorded under Decisions for the batch. What differs in the code is under As built for the batch.

Read on 2026-12-19:

- Nuxt UI 4.13.3 `ChatTool`: `dist/runtime/components/ChatTool.vue`, its theme, and the docs page sections Actions and With approval flow.
- AI SDK v7 docs: Chatbot Tool Usage, the `useChat` and `UIMessage` references, Tools and Tool Calling, and the 6.x to 7.0 migration guide.
- The user story, nuxt/ui discussion 6966, "Interactive UI options in AI chat". Its accepted answer hand-builds a question from a client-side tool with no `execute`, `UButton`s rendered from the `tool-askUser` part, `addToolOutput` on click, and `disabled` plus a `solid` variant once the part is `output-available`. `UChatQuestionnaire` is that answer as one component, with the differences listed under Where the Questionnaire leaves discussion 6966.

### What Nuxt UI 4.13.3 already covers

| Pattern | Closest in Nuxt UI | Why it is not enough |
| --- | --- | --- |
| Confirmation | `ChatTool` with `actions` | It renders the buttons, and its docs build the whole approval flow from it. The caller still writes both buttons, their handlers and the rule that removes them, and nothing tells a screen reader that the request was answered. Our own lines cannot do even that, because `UChatTraceLine` has no `actions`. |
| Questionnaire | `RadioGroup`, `CheckboxGroup`, `Input`, `Form` | Every control exists. Nothing ties them to one answer object, adds a free text option, or locks them with the answer still shown. |

### ChatTraceLine gets `actions` first

Decided: yes, as its own commit before Confirmation. Options considered:

1. **Do nothing: Confirmation is built on `UChatTool`.** Loses because a confirmation would then be the one pattern here not built on the line. It would lose `statusLabel`, link support and nesting inside a `UChatTrace`, and a v5 port would have two collapsibles to move instead of one.
2. **Confirmation renders its own row of buttons under a line.** Loses because the `actions` vocabulary would exist twice, once in `ChatTool` and once in Confirmation, and a plain tool line still could not carry a Retry or an Open button.
3. **Add `actions` to `UChatTraceLine`, as `ChatTool` has it. Chosen.** It closes the gap already listed under "What `ChatTool` has that `UChatTraceLine` lacks", and Confirmation becomes a thin component on top of it.

Built. What was added, copied from `ChatTool` 4.13.3:

- **Prop:** `actions?: ButtonProps[]`, each rendered as a `UButton` with `size="xs"` before the action's own props, so an action can override the size.
- **Slot:** `actions?(props?: {}): VNode[]`, which replaces the buttons. The row renders when the prop has items or the slot is given.
- **Theme key:** `actions`, `flex items-center justify-end gap-1.5 pt-2`, the `ChatTool` base plus its `inline` variant. The element carries `data-slot="actions"` and `data-state` `open` or `closed`, and sits after the collapsible content, outside the trigger.
- **Auto open:** when actions appear on a line that has a default slot and neither `open` nor `defaultOpen` was given, the line opens, so the reader sees what they are asked to approve. For this the line holds its open state itself (`internalOpen`, as `ChatTool` does) where it used to hand `open` and `defaultOpen` straight to the collapsible, and `defaultOpen` is `undefined` when not given, so that an explicit `false` keeps the line closed. `update:open` fires only for the reader's toggle, not for this opening. Checked against `ChatTool` 4.13.3 in a test: with actions and a default slot it mounts open.
- **Closes again, which `ChatTool` does not.** Changed after the browser check. A line that its actions opened closes when the actions go, so an answered line looks the same right after the answer as on a fresh load, where it mounts closed. It stays as it is if the reader toggled it at any point, if they had opened it before the actions came, or if `open` or `defaultOpen` was given. The reader's toggle at any time wins, as in `useAutoOpen`: once they have opened or closed the line, also before any actions came, actions neither open it nor close it for the life of the component. Until the Batch 2 review a line that the reader had opened and closed again was opened by actions that came later. Neither change of state emits `update:open`. In `ChatTool` 4.13.3 the line stays open after its actions are removed.
- **Two gaps shared with `ChatTool`, left as they are.** The opening watches the `actions` prop. A line whose actions come only through the `actions` slot does not open by itself, because slots are not reactive and cannot be watched, and a default slot that arrives after the actions does not open it either. `ChatTool` 4.13.3 behaves the same in both cases. `UChatConfirmation` is not affected: it always passes the `actions` prop while it waits, also when its `actions` slot is used. A caller with slot-only actions sets `default-open`.
- **`variant` came later.** `variant` (`inline`, `card`) was not copied then. It was built on 2026-12-19, see decision 11, and a waiting Confirmation is the `card` variant.

`UChatTask` and `UChatTerminal` drive `open` through `useAutoOpen`, so the auto open on actions never applies to them: their `open` is always set.

### UChatConfirmation

Asks for a yes or no before a tool runs. While it waits it is a card, the `card` variant of the line, with two buttons. Once answered it is a plain trace line, in the same place, so it can sit inside a `UChatTrace` from the start.

| Props | |
| --- | --- |
| `text`, `suffix` | The line. The caller writes the tense, as for Task: "Run dropdb staging_copy?", then "Running dropdb staging_copy", "Ran dropdb staging_copy", "Denied dropdb staging_copy". |
| `description` | A sentence shown in the body above the buttons (2026-12-20, F270), only while waiting. For `approval.requestReason`, or a sentence such as "This deletes the database and its data." |
| `approved` | `boolean \| undefined`. `undefined`: no answer yet. `true`: approved. `false`: denied. |
| `loading`, `error`, `streaming` | The `ChatTool` booleans, passed to the line. |
| `icon`, `loadingIcon`, `errorIcon` | As on the line. `icon` is kept in every state that is not loading or failed. |
| `approveLabel`, `denyLabel` | The text of the two default buttons. |
| `actions` | `ButtonProps[]`, replaces the two default buttons. As on `ChatTool`. |
| `open`, `defaultOpen`, `disabled`, `unmountOnHide`, `chevron`, `chevronIcon`, `shimmer` | As on the line. `disabled` also disables the buttons. |
| `class`, `ui` | |

- **States.**

| State | Props | What shows |
| --- | --- | --- |
| waiting | `approved` undefined, not `loading`, not `error` | Border, `text`, `description`, the Approve and Deny buttons. The line is open if it has a default slot. |
| answered | `approved: true` | A plain line. `streaming` shimmers the text while the tool runs. |
| denied | `approved: false` | A plain line with the caller's text. No error color: a denial is the reader's choice, not a failure. |
| failed | `error` | The line in the error color with the error icon. No buttons, whatever `approved` is. |

- **What locks.** The buttons exist only in the waiting state. They are removed, not disabled, when `approved` is set or `error` or `loading` becomes true, as in the `ChatTool` docs. There is no way to change an answer. The component holds no lock of its own: see Open question 4.
- **Slots:** `default({ open })`, the detail of the call (the command, the arguments), collapsible as on the line. `description`. `actions`, which replaces the buttons and receives `{ approve, deny }`, two functions that emit `respond`.
- **Emits:** `respond: [approved: boolean]` and `update:open`.
- **Theme keys (`chatConfirmation`):** `root`, the keys it passes to its line (`line`, `trigger`, `leading`, `leadingIcon`, `chevronIcon`, `label`, `suffix`, `trailingIcon`, `content`, `body`, `actions`), `description` for the sentence in the body, and `buttons` and `button` for the row under it. The theme has no variants: the card is the `card` variant of the line, which the component passes while it waits. It first drew its own edge, see As built for the batch.
- **Reuses:** `UChatTraceLine` with `actions`. `UButton` through it.
- **Default buttons:** `{ label: approveLabel }` and `{ label: denyLabel, color: 'neutral', variant: 'soft' }`, in that order, the ones the `ChatTool` docs use.
- **Icon keys added:** none. Reused: `loading`, `error`.
- **English text:** `approveLabel` (`'Approve'`), `denyLabel` (`'Deny'`).
- **Keyboard.** The two buttons are native buttons after the trigger in the tab order, Approve first. Nothing is focused when the prompt appears: it arrives in a streaming message and must not take the focus from the prompt field. When the buttons are removed while one of them has focus, focus moves to the line's trigger if it is a button, and otherwise to the root, which gets `tabindex="-1"` for that moment, so the reader's place in the page is not lost.
- **Screen readers.** While waiting, the root is `role="group"` labelled by the line's text and described by `description`, so the buttons are read as "Approve, button, Run dropdb staging_copy?". The component has no live region: the answer reaches a screen reader as the change of the line's text inside the `role="log"` of `UChatMessages` (see No live region of our own, under As built for the batch). The state is in the caller's text, by the rule under Rules of behavior.

AI SDK v7: approval is asked for on the server with `toolApproval: { runCommand: 'user-approval' }` on `streamText`. The reader's answer goes back with `addToolApprovalResponse({ id: part.approval.id, approved })`, where the id is the approval's, not the tool call's. With `sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses` the chat continues by itself after the answer.

| `tool-runCommand` part | Props |
| --- | --- |
| `approval-requested` | waiting: `approved` undefined. `description` from `approval.requestReason`. |
| `approval-requested` with `approval.isAutomatic`, while the chat streams | `loading`. The server decides, so no buttons and no response. |
| `approval-responded` with `approval.approved` true | `approved: true`, and `streaming` from `isToolStreaming(part, streaming)`. The text is "Running ..." while that is true and "Approved ..." otherwise. |
| `approval-responded` with `approval.approved` false, or `output-denied` | `approved: false`. `approval.reason`, if any, in the default slot. |
| `output-available` | `approved: true`. |
| `input-streaming`, `input-available`, while the chat streams | Not a confirmation yet: `loading`. |
| `output-error`, or a running state after the chat stopped | `error`, `text: 'Failed to run ...'`, with `errorText`, if any, in the default slot. |
| `@respond="approved => ..."` | `addToolApprovalResponse({ id: part.approval.id, approved })` |

A running state here is `input-streaming`, `input-available` or `approval-requested` with `approval.isAutomatic`: a call that has no approval for the reader to answer. The row was added after the Batch 2 review. Without it the mapping gave such a call neither `loading` nor `error` once the chat was no longer streaming, which is the waiting state, so a call left behind by a stop, an error or a reload showed Approve and Deny, and a click read `part.approval.id` on a part with no approval. Any mapping must end in `loading` or `error` for every state that is not `approval-requested` for the reader. `approval-responded` is not a running state in this sense: the part is in it, with the chat not streaming, between the reader's answer and the resend, so it cannot be told from a failure and stays an approved line that reads "Approved ...".

The `UIMessage` reference shows `approval` only on the two approval states, so `approved` is read as `part.state === 'output-available' || part.approval?.approved` and not from `part.approval` alone.

### UChatQuestionnaire

One or more questions with fixed options, answered once. It is a form built from Nuxt UI controls: `URadioGroup` for a single choice, `UCheckboxGroup` for several, `UInput` for the free text option, `UButton` for Submit and Skip. It is not built on the line, because a question is a prompt and not activity, and it imports nothing from reka-ui, so a v5 port does not touch it.

| Props | |
| --- | --- |
| `questions` | `ChatQuestionnaireQuestion[]`, see below. |
| `variant` | `form` (default) or `buttons`. See Answer on click. |
| `modelValue`, `defaultValue` | The answers, `Record<string, string \| string[]>`, keyed by question `name`. Works with `v-model`. A single choice is a string, a multiple choice an array. |
| `answered` | The answers were sent: every control is locked and the chosen options stay marked. |
| `dismissed` | The reader skipped the questions: locked, nothing marked. |
| `loading` | The questions are still streaming in: what has arrived is shown as it will be once ready, one question at a time, with the controls and the buttons disabled (2026-12-20, F273). |
| `error` | The answer could not be delivered: locked, with `errorLabel` shown. |
| `disabled` | Locks the controls and the buttons without changing the state. |
| `dismissible` | Shows the Skip button. Default `false`. |
| `submitLabel`, `dismissLabel`, `otherLabel`, `otherPlaceholder`, `answeredLabel`, `dismissedLabel`, `errorLabel` | English text, see below. |
| `color`, `size` | Passed to the groups, the input and the buttons. Neither has a default here, as in Nuxt UI, where `UButton`, `URadioGroup` and `UInput` declare them with no default and take them from the `defaultVariants` of their theme. So `app.config.ts` and `ui.theme.defaultVariants` reach the inner controls. With Nuxt UI's own defaults that is `primary` and `md`, the size whose text is `text-sm`, like the lines. Until the Batch 2 review both were hardcoded in `withDefaults`, which overrode those settings. |
| `class`, `ui` | |

```ts
interface ChatQuestionnaireQuestion {
  name: string
  text: string
  description?: string
  options?: (string | { label: string, value?: string, description?: string, disabled?: boolean })[]
  multiple?: boolean
  other?: boolean
  required?: boolean
}
```

`options` is optional in the type, as in the code, because a question that is still streaming in has none yet. A question with no options and no `other` cannot be answered.

- **Single choice.** The default: a `URadioGroup` with `legend` set to `text`. The answer is the option's `value`, or the string itself for a string option.
- **Multiple choice.** `multiple: true`: a `UCheckboxGroup`. The answer is an array, in the order of the options.
- **Free text.** `other: true` adds a last option labelled `otherLabel`, with a `UInput` under it. The input sits under the group and is always enabled while the form waits: typing in it chooses the option, and choosing the option with the pointer focuses the input. Choosing it with the arrow keys does not move the focus, because in a radio group the arrows select as they pass. Text typed before another option was chosen is kept in the input but is not part of the answer. The answer is the typed text itself: for a single choice it replaces the option value, for a multiple choice it is the last entry of the array. An empty text does not count as an answer. Shown locked, a value that matches no option is the free text: that is how an old message gets its Other option back from the stored answer alone.
- **`required`** defaults to `true`. Submit stays enabled, and with a required answer missing it sends nothing and goes to the first question that lacks one (see Validation below). It is not passed to the Nuxt UI group, which would add an asterisk to every legend: say in `description` that a question is optional.
- **Answer on click.** `variant="buttons"` renders the options of one single choice question as `UButton`s in a `role="group"` named by the question, with no Submit: a click sets the answer and emits `update:modelValue` and `submit` at once. Unchosen buttons are `neutral` `outline`. Once locked every button is disabled, the chosen one is `solid` in `color` with `aria-pressed="true"`, and the others are dimmed with `aria-pressed="false"`. It applies to exactly one question with no `multiple` and no `other`; anything else renders the form, so a caller can leave the variant set whatever the model asks. Skip still shows with `dismissible`. Option descriptions are not shown in this variant.
- **States.**

| State | Props | What shows |
| --- | --- | --- |
| waiting | none of the state props | Enabled controls, Submit, and Skip when `dismissible`. |
| answered | `answered` | Locked controls with the chosen options marked. No buttons. `answeredLabel` as hidden text for screen readers. |
| denied | `dismissed` | Locked controls, none marked. No buttons. `dismissedLabel`, visible. |
| failed | `error` | Locked controls keeping what was chosen. No buttons. `errorLabel`, visible, in the error color. |

- **What locks.** In every state but waiting the groups and the input are `disabled`, which takes them out of the tab order, and the buttons are removed. Each chosen option keeps its mark and full contrast, the others are dimmed, and a free text answer stays readable in its disabled input. An answer cannot be changed after it is sent. As for Confirmation, the component holds no lock of its own.
- **Slots:** `description({ question, index })`, and `actions({ submit, dismiss, valid })`, which replaces the buttons.
- **Emits:** `update:modelValue`, `submit: [answers: Record<string, string | string[]>]`, `dismiss: []`.
- **Theme keys (`chatQuestionnaire`):** `root` (the group), `question` (the wrapper of one question), `legend` (its text), `description`, `options` (the group, or the row of buttons), `option` (one option), `other` (the input), `actions`, `status`. Variants: `variant` (`form`, `buttons`), `locked` (`chosen`, `other`, set on each `option` once locked), `dismissed` and `error` (which make `status` visible). `actions` has the classes of the line's `actions` without the top padding, since the form's gap spaces it.
- **Reuses:** `URadioGroup`, `UCheckboxGroup`, `UInput`, `UButton`.
- **Icon keys added:** none.
- **English text:** `submitLabel` (`'Submit'`), `dismissLabel` (`'Skip'`), `otherLabel` (`'Other'`), `otherPlaceholder` (`'Type your answer'`), `answeredLabel` (`'Answered'`), `dismissedLabel` (`'Skipped'`), `errorLabel` (`'The answer could not be sent'`).
- **Keyboard.** All from the Nuxt UI controls and the native form: Tab moves between the groups, the input and the buttons; arrow keys move and select inside a radio group; Space toggles a checkbox; Enter in the free text input submits the form when it is valid. Submit is a `type="submit"` button. Nothing is focused when the questions appear.
- **Screen readers.** The root is a `div` with `role="group"`, named by the texts of all its questions through `aria-labelledby`. It is not a `form` (changed after the Batch 2 review): a named form is a landmark, so every questionnaire in a long chat, the answered ones included, was one more landmark, named by its first question only, and a `form` inside a caller's own form around the messages is invalid HTML. So Submit is a plain button with a click handler, and Enter in the free text input is handled by the input. Each question is the `fieldset` and `legend` that the Nuxt UI group renders. `description` is inside the legend, after the text, so it is read with the question: the groups have no hook for `aria-describedby` on their fieldset. The free text input is named by `otherLabel`, not by its placeholder, and described by the question's text. `status` is a paragraph, not a live region, rendered only when it has text: `dismissedLabel` or `errorLabel` as visible text, or `answeredLabel`, hidden visually, for as long as that state lasts (see No live region of our own, under As built for the batch). When the form locks while the focus is inside it, on a control that is now disabled or a button that is now gone, focus moves to the root, which gets `tabindex="-1"` until it loses focus.

AI SDK v7: a client-side tool, declared with an `inputSchema`, an `outputSchema` and no `execute`. The call arrives as a `tool-askUser` part and stays `input-available` until the client calls `addToolOutput`, also after the chat stopped, which is waiting and not a failure. With `sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls` the chat continues once the output is added.

```ts
askUser: tool({
  description: 'Ask the user one or more questions with fixed options.',
  inputSchema: z.object({ questions: z.array(z.object({
    name: z.string(),
    text: z.string(),
    options: z.array(z.string()).min(2).max(6),
    multiple: z.boolean().optional(),
    other: z.boolean().optional()
  })).min(1) }),
  outputSchema: z.object({
    answers: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
    dismissed: z.boolean().optional()
  })
})
```

| `tool-askUser` part | Props |
| --- | --- |
| `input.questions` | `questions`. The input uses the prop's field names, so a complete question is bound as it is. While the input streams it is partial at every level, so the mapping keeps the questions that have a `name`, a `text` and at least one option. |
| `input-streaming` | `loading`. `input` is partial: pass only the questions that have a `name`, a `text` and `options`. |
| `input-available` | waiting |
| `output-available` with `output.answers` | `answered`, `modelValue` from `output.answers` |
| `output-available` with `output.dismissed` | `dismissed` |
| `output-error` | `error`, `errorLabel` from `errorText` |
| `@submit="answers => ..."` | `addToolOutput({ tool: 'askUser', toolCallId: part.toolCallId, output: { answers } })` |
| `@dismiss` | `addToolOutput({ tool: 'askUser', toolCallId: part.toolCallId, output: { dismissed: true } })` |

A chat that uses both patterns needs both `sendAutomaticallyWhen` helpers. The v7 docs show each alone and do not show them combined. The README passes one predicate that returns true when either helper does, with the calls the server denied by itself left out for the tool call helper, see Decision 3 for the batch.

### Locale keys for the batch

| Key | Prop today | Default |
| --- | --- | --- |
| `chatConfirmation.approve` | `approveLabel` | `Approve` |
| `chatConfirmation.deny` | `denyLabel` | `Deny` |
| `chatQuestionnaire.submit` | `submitLabel` | `Submit` |
| `chatQuestionnaire.dismiss` | `dismissLabel` | `Skip` |
| `chatQuestionnaire.previous` | `previousLabel` | `Previous` |
| `chatQuestionnaire.next` | `nextLabel` | `Next` |
| `chatQuestionnaire.progress` | `progressLabel` | `Question {current} of {total}` |
| `chatQuestionnaire.required` | `requiredLabel` | `Choose an answer to continue.` |
| `chatQuestionnaire.other` | `otherLabel` | `Other` |
| `chatQuestionnaire.otherPlaceholder` | `otherPlaceholder` | `Type your answer` |
| `chatQuestionnaire.answered` | `answeredLabel` | `Answered` |
| `chatQuestionnaire.dismissed` | `dismissedLabel` | `Skipped` |
| `chatQuestionnaire.error` | `errorLabel` | `The answer could not be sent` |

No icon key is added by the batch.

### Where the Questionnaire leaves discussion 6966

The user story is the answer marked as accepted in nuxt/ui discussion 6966, read again on 2026-12-19. It is the only comment there. `UChatQuestionnaire` keeps its flow: a client-side tool named `askUser` with no `execute`, `addToolOutput` with the answer, `lastAssistantMessageIsCompleteWithToolCalls`, and buttons that lock with the chosen one `solid`. It differs in these points.

| | Discussion 6966 | Here | Why |
| --- | --- | --- | --- |
| Tool input | `{ question, options }`: one question, a string, and 2 to 6 string options | `{ questions: [{ name, text, options, multiple?, other? }] }` | A model often has several things to ask, and one tool call that asks three things is one turn, not three. An array needs a key for each answer, hence `name`, and `text` is the word every component here uses for its main string. One question is an array of one. |
| Tool output | `{ choice }`, a string. Several choices are prose only there: "return `{ choices: string[] }`" | `{ answers }`, keyed by question `name`, each a string or an array, or `{ dismissed: true }` | The output has to hold an answer for each question, and a skip has to reach the model as a result and not as an error. `choice` and `choices` would be two shapes for one field. |
| Answer on click | Always | `variant="buttons"`, for one single choice question with no free text. Submit is the default | See Decision 2 for the batch: a sent answer cannot be undone, and a radio group selects as the arrow keys move. |
| Slot | `#content`, with a loop over `message.parts` and a branch for text parts | `#part` | `#part` gives one part and leaves the parts it does not render to their default output, so the example needs no text branch of its own. |
| States | Renders in `input-available` and `output-available` only | Also `input-streaming` (`loading`, the questions appear as they stream) and `output-error` (`error` with `errorLabel`) | In the other states the discussion's template renders nothing, so a question that is still streaming or whose answer failed is invisible. |
| Unchosen buttons | `outline` in the default color, which is `primary` | `outline` in `neutral` | The chosen button is `solid` in the control color. With the others in the same color only the fill tells them apart, and once locked every button is disabled and dimmed. Neutral leaves the color to the answer. |
| After the answer | Every button `disabled`, the chosen one `solid` | The same, and the chosen one keeps full contrast. The others stay at Nuxt UI's `opacity-75` (2026-12-20, F269) | The answer is the part of a locked question that is read. |
| Free text, required and optional questions, Skip | None | `other`, `required`, `dismissible` | Not in the discussion. A question in a chat needs an answer the options do not hold, a question that can stay empty, and a way out. |

### Open questions, with a recommendation for each

1. **All questions at once, or one at a time?** Recommended: all at once. A model asks one to three questions, a stepper hides the later ones behind clicks, and one form with one Submit maps onto one `addToolOutput`. Do nothing is not an option here, one layout must be picked. One at a time loses because it needs Previous, Next and progress, their four labels and the focus moves between steps, for a case the user story does not have. It can be added later behind a prop without breaking the stacked form.
2. **Should one single choice question answer on click, as the buttons in discussion 6966 do?** Decided otherwise, see Decision 2 for the batch: Submit is the default and `variant="buttons"` answers on click. The recommendation was: no, always a Submit button. In a radio group the arrow keys select, so a keyboard reader would answer by moving, and an answer cannot be undone once sent. Rendering options as `UButton`s instead of radios avoids that but makes a second control set with its own locked look. Doing nothing, the recommended option, costs the reader one extra click.
3. **`respond` with a boolean, or `approve` and `deny` as two emits?** Recommended: one `respond`, because it is one SDK call with one boolean. Two emits lose only on that; they read slightly better in a template.
4. **Should the components lock themselves on the first click, before the props change?** Recommended: no. `addToolApprovalResponse` and `addToolOutput` update the part as soon as the SDK's queue is free, so the props lock the component, and a local lock would have to be released again when a response fails. That is not always the same tick (corrected after the Batch 2 review, read from the source of `ai` 7.1.15): both calls run through the chat's serial job executor, which also runs the job of each stream chunk, so the update lands at once when the executor is idle and after the chunk job in progress otherwise. In that gap a second click still emits, which the specs pin. A caller for whom that matters, or who answers asynchronously, sets `disabled` meanwhile. The alternative, an internal flag, loses because it is state the caller cannot see or reset.
5. **A reason with a denial?** The SDK accepts `reason` in the response and shows it to the model. Recommended: not in this batch. The `ChatTool` docs do not collect one, and a caller who wants it can render an input in the `actions` slot and pass it along. Adding an input to every denial loses because it turns one click into a form.
6. **Is `dismissed` an output or an `output-error`?** Recommended: an output, `{ dismissed: true }`. A skipped question is an answer the model should act on, and `output-error` would render as a failure in every other tool line. The cost is that the tool's `outputSchema` has to allow it.
7. **`questions` and `options`, or `items` at both levels as `URadioGroup` has?** Recommended: `questions` and `options`, by Decision 2 of Batch 1 (the list is named for what it holds). `options` is the word of the user story's tool schema. `questions` is not: discussion 6966 has one `question`, a string, and the plural is ours because the tool here asks several (corrected after the Batch 2 review, which found this line calling both "the words of the user story's tool schema"). `items` loses because two nested `items` read badly in a tool schema the model has to fill in.
8. **Should Confirmation keep its border after the answer?** Recommended: no. The answered call is a plain line. A caller who wants the card for good sets `ui.root`.

### Decisions for the batch (2026-12-19)

1. **Open questions.** All eight recommendations were accepted, with one change to question 2, below.
2. **Answer on click.** Submit stays the default. `UChatQuestionnaire` also gets a mode for one question with a single choice that renders the options as buttons and answers on click, the flow of discussion 6966. The buttons lock and the chosen one stays marked after the answer, like every other control.
3. **Both flows in one chat.** The README example combines the approval and the client-side tool conditions of `sendAutomaticallyWhen` in one predicate, the tool call helper `||` the approval helper. The AI SDK docs do not show the combination: Chatbot Tool Usage and the `useChat` reference use each helper alone. `test/sendAutomaticallyWhen.spec.ts` runs the predicate against the real helpers of `ai` 7.1.15 and checks that the README still shows it. What the test found, read also from the helpers' source in the package: the tool call helper wants every tool part of the last step to be `output-available` or `output-error`, so an `approval-responded` part makes it false; the approval helper wants at least one `approval-responded` part and every tool part settled, so a chat with only an answered question makes it false. With `||`, a step that holds both a question and an approval is sent only when both are answered, because with either one waiting both helpers are false. Added after the Batch 2 review: the plain `||` stalled on an automatic denial. A call that the server denies by itself ends in `output-denied` with no `approval-responded` part. The tool call helper does not accept `output-denied`, and the approval helper needs one `approval-responded` part, so for a step with an answered question next to such a call both were false and the answer was never sent. The predicate now gives the tool call helper the messages without `output-denied` parts. A step that holds nothing but such a denial is still not sent again: no helper asks for it, and nothing of the reader's is waiting to be delivered. The spec has a case for each combination with an automatic denial, and one that shows the two helpers alone stalling.

### As built for the batch

- **Confirmation has a root of its own around the line.** The group role and the border need an element that stays while the buttons come and go, and the line has no slot outside its trigger, content and actions. So `root` is a `div` that holds the `UChatTraceLine`, and the line's own `data-slot="root"` is nested in it, as in `UChatSubagent`.
- **The description is in the body.** Moved there on 2026-12-20, see After the browser check. What was built first, and no longer holds: The design put it on a second line under the text. The line has no place between its trigger and its content, so it is the first child of the line's `actions` row, pushed to the start with the buttons at the end, and the row wraps when they do not fit.
- **`actions` prop and `disabled`.** The default buttons get `disabled` from the component. A caller's own `actions` get it too. Markup in the `actions` slot does not: the caller disables it.
- **The card's edge is an outline, so the line never moves.** Third design, after the Batch 2 review. First the padding and the ring were in the `waiting` variant, and the line jumped 8 px when the answer removed them. Then the padding stayed in every state with a transparent ring, which left an answered confirmation 8 px further in than the lines around it, so a negative margin equal to the padding and a width of `calc(100% + 16px)` pulled it back. That worked, but no Nuxt UI theme puts a negative margin with a compensating width on a root. Now `root` has no padding, margin, border or ring at all, and `waiting` adds `outline outline-offset-8 outline-default`: an outline takes no layout space, so the edge is drawn 8 px outside the box, with the root's rounding, and the line's text is where a plain trace line's text is, waiting or answered, by construction. The snapshots of the waiting, approved, denied, failed and loading states hold the root's classes; the spec asserts none of them itself, as Nuxt UI leaves classes to its snapshots (three tests that compared exact class strings were removed after the Batch 2 review). What stays true from before: the card reaches 8 px outside the trace on each side, so a parent that clips its overflow needs that much room, and in a trace it takes the gap above and below it, so it touches a card that follows directly. Two things are new. In forced colors mode the edge is now visible, which a ring, a box shadow, is not. And the root's own focus outline, used when the focus falls back to it after the answer, shares the `outline` properties with the edge; they never show together, because the root takes the focus only once it no longer waits. To change the distance, set `ui.root` to another `outline-offset`. Not looked at in a browser. This replaces the answer to Open question 8 in one respect: the edge still goes with the answer, and nothing else changes.
- **No live region of our own.** Changed after the Batch 2 review; this replaces two earlier designs, a hidden `approvedLabel` or `deniedLabel` in a `role="status"` element and then a copy of the line's text held there for three seconds. `UChatMessages` 4.13.3 has `role="log"` on its root, with `aria-busy` while the chat is submitted or streaming, and no Nuxt UI chat component has a live region of its own. `UChatConfirmation` and `UChatQuestionnaire` now follow that: neither renders `role="status"`, `aria-live` or a timer, and `approvedLabel` and `deniedLabel` are gone. Inside `UChatMessages` the log announces the change of the line's text, such as "Run dropdb staging_copy?" to "Denied dropdb staging_copy", once, which is one more reason the caller's `text` has to say what happened. A region of ours inside the log could announce the same sentence a second time, and after an approval the chat is sent again and the log goes busy, which could hold our copy back past its own removal. Outside `UChatMessages`, as in the playground pages, nothing announces the answer: a caller who renders these components elsewhere wraps them in a live region of their own, such as `role="log"`. Not checked with a screen reader. The component never builds the answered text: every state's sentence is the caller's `text`, as for Task and Plan, and the playground writes each one out.
- **The focus goes to the line's own trigger, through a ref.** Changed after the Batch 2 review. When the answer removes a focused button, the focus moves to the line's trigger if it is an enabled button, and otherwise to the root. The trigger was found with `querySelector` for the first enabled `button[data-slot="trigger"]` inside the root, which for a disabled line with a trace nested in its default slot was a nested trigger, possibly hidden. `UChatTraceLine` now exposes `triggerRef`, its trigger element, as `USelect` does, and `UChatConfirmation` reads it from a ref on its line.
- **Approve and Deny hold their rule wherever they are called from.** Fixed after the Batch 2 review. The `approve` and `deny` given to the `actions` slot emitted `respond` also when the confirmation was disabled or already answered, so a caller's own button could answer twice. They now emit only while it waits and is not disabled, as the Questionnaire's `submit` and `dismiss` already did. A caller's own `actions` list keeps its own `onClick` handlers and is not guarded. And `actions: []` rendered a bordered prompt with no button: an empty list is now taken as not set and shows Approve and Deny. To show a request with no buttons, use `loading`.
- **Focus after the answer.** When the buttons are removed while one has focus, focus goes to the trigger if the line has a default slot, and otherwise to `root`, which gets `tabindex="-1"` until it loses focus again, and shows the focus ring meanwhile.
- **`update:open`.** Forwarded with reka-ui's `useEmitAsProps`, as in the other components built on the line, so Confirmation has one more `reka-ui` import for a v5 port to replace.
- **Questionnaire: the free text option is a value of its own inside the component.** The Other option is an item of the group with a reserved value, `__other__`, that never leaves the component: the answers carry the typed text. An option whose own value is `__other__` would clash with it.
- **Questionnaire: locked look.** A locked group is `disabled`, which Nuxt UI dims to `opacity-75`. The `option` key then sets `opacity-100` on a chosen option, through each item's `class`, and leaves the others at Nuxt UI's `opacity-75`: an `opacity-50` of ours on them was removed on 2026-12-20, see After the browser check. The variant is named `locked` with the values `chosen` and `other`, not a boolean, because tailwind-variants applies the `false` side of a boolean variant when it is not set, which dimmed every option of a waiting form.
- **Questionnaire: `disabled` looks as it does in Nuxt UI.** Checked after the browser check, where the labels of a disabled form seemed not to dim. In 4.13.3 a disabled `URadioGroup` or `UCheckboxGroup` dims each option to `opacity-75` and sets `cursor-not-allowed` on the control and the label. The label keeps `text-default` and the legend is not dimmed at all. A disabled `UChatQuestionnaire` renders exactly those classes: our `option` key adds nothing until the form is locked, and a test compares the two. So the light dimming is Nuxt UI's, and it was left as it is. To dim more, set `ui.option`, or change `radioGroup` and `checkbox` in `app.config.ts` for the whole app.
- **Questionnaire: once locked, what is marked is the answer that was sent.** Fixed after the Batch 2 review. A choice made before Skip stayed marked until the message was loaded again, and so did Other when it was ticked with nothing typed, although the answer that was sent does not hold it. The form now looks the same right after it locks as on a fresh load. With `dismissed`, nothing is marked and the typed texts are gone, whatever `modelValue` holds, also when it is mounted that way; taking `dismissed` back shows `modelValue` again. With `answered`, the marks are those of `modelValue`, or of the component's own answers when no model is given. Neither emits `update:modelValue`: the caller's model is theirs, and a skipped form simply does not show it.
- **Questionnaire: an optional question submits without an answer.** Decided after the browser check: yes. A question with `required: false` and nothing chosen does not hold Submit back and is left out of the answers, so a form of optional questions submits `{}`. The component already did this; the playground example had no `submit` handler, so the button seemed dead. Tests now cover the empty submit and the locked look of an empty answer, which is the answered state with nothing marked. The alternative, an explicit `null` or `[]` per unanswered question, loses because the tool's `outputSchema` would have to allow it, and a missing key already says the same.
- **Questionnaire: Enter in the free text input sends the answers.** Made explicit with the tests added after the Batch 2 review. It used to be left to the browser, which submits a form on Enter in a text input, and the test environment does not do that, so nothing pinned it. The input now handles Enter itself: it calls `submit`, which does nothing unless the answers are valid, and ignores the Enter that confirms an IME composition. Since the root is no longer a form, this handler is the only thing that makes Enter send.
- **Two specs read `README.md`, and stay here.** `test/sendAutomaticallyWhen.spec.ts` and `test/readmeMappings.spec.ts` read the README from `process.cwd()` to check that it still shows the code they run. Left as it is on purpose: they test this repository's README and do not move into nuxt/ui with the components.
- **Tests added after the Batch 2 review.** `test/readmeMappings.spec.ts` holds the README's `confirmation()` and `complete()`, checks that the README still shows them word for word, and runs each tool state through them, with the chat streaming and stopped. The component specs now pin: a second `respond` or `submit` before the caller locks the component is emitted, also with a different answer in the buttons variant, because the lock is the caller's prop and not the component's; the focus after the buttons variant locks; Enter in the free text input; a choice and then a skip; and a line the reader closed before its actions came. Unmounting during the three second clear has no test because the timer is gone with the live regions.
- **Questionnaire: the answers are a controlled model.** Changed after the Batch 2 review. The component kept its own selection and synced it with `modelValue` through a deep watcher and a `JSON.stringify` comparison, so with a fixed `:model-value` and no handler a click still moved the selection, which a controlled `URadioGroup` does not do. Now what is marked is computed from the model: `modelValue` when it is given, and otherwise answers kept inside, starting from `defaultValue`. Those are the semantics of `useVModel`, which `UInput` and `UTextarea` use. It is written out in a few lines because `@vueuse/core` is a dependency of Nuxt UI and not of this package; a port into nuxt/ui replaces them with `useVModel(props, 'modelValue', emits, { defaultValue: props.defaultValue })`. Two things no answer can hold stay local: the free text option ticked with nothing typed yet, and the text as it is being typed, spaces included. Both are ignored once the form is answered or skipped, which is what makes a locked form show the answer alone. A single choice with no answer is given to `URadioGroup` as `null`, not `undefined`, which would hand the choice back to the group. The watchers are gone.
- **Questionnaire: the free text input is reached through `UInput`'s `inputRef`.** Changed after the Batch 2 review. Choosing Other with the pointer moves the focus to that question's input. It was found with `querySelector` on a `data-question` attribute and on `UInput`'s inner markup. Nuxt UI components carry only `data-slot` and `data-state`, which is why Queue lost its `data-section`, and they reach inner elements through template refs. Each `UInput` now has a ref, kept by question name, and the focus goes to the `inputRef` that `UInput` exposes. `data-question` is gone.
- **Questionnaire: `status` is plain text.** Following No live region of our own, `status` is a paragraph with no role, rendered only when it has text. `dismissedLabel` and `errorLabel` are visible. `answeredLabel` is visually hidden and stays for as long as the form is answered: nothing visible says "answered" apart from disabled controls, so the hidden word is what a screen reader user finds below an old form, and inside `UChatMessages` its arrival is a text addition that the log announces. Whether to keep this hidden text was not asked in the review and is an open point.
- **Questionnaire: questions that stream in.** When the number of questions changes, the answers given so far are kept and the new question starts empty.
- **Questionnaire: keyboard and pointer.** The form notes on `keydown` and `pointerdown` which of the two the reader last used, to decide whether choosing Other moves the focus. Tested in happy-dom with synthetic events only.
- **Playground examples answer, or say they do not.** After the browser check, every example on the Confirmation and Questionnaire pages keeps local state and responds to its buttons and controls, the Replay examples included, where the reader can answer before the script does. An example that cannot respond, because it shows an answered, skipped, loading or disabled state, carries a "Static" badge with the reason, through the `static` prop of the playground's `ExampleBlock`. Each page has a Reset answers button.
- **Browser review.** The agent that built the batch could not review it in a browser: the one used for the Batch 1 review does not start in that environment without turning off its sandbox, which is not allowed here. The review was done by hand afterwards and its findings are the entries above marked as changed, checked or decided after the browser check. The fixes themselves were verified through the tests and the server-rendered markup, not looked at again in a browser.

## Batch 3: Sources, Chain of Thought, Stack Trace, Test Results

Status: the design was approved on 2026-12-19 with the recommendation of all nine open questions, and two additions, recorded under Decisions for the batch. Built: `useScrollBlock`, the two form label, `UChatSources`, `UChatChainOfThought`, `UChatStackTrace`, `UChatTestResults`. What differs in the code is under As built for the batch.

Read on 2026-12-19:

- Nuxt UI 4.13.3 `dist/runtime/components/ChatReasoning.vue`, its theme and locale keys, and the docs pages of `ChatReasoning`, `ChatTool` and `ChatMessages` as markdown from `https://ui.nuxt.com/raw/docs/components/`.
- The types of `ai` 7.1.15 installed here, for `source-url`, `source-document`, `reasoning` and the options of `toUIMessageStream`.

### Chain of Thought and ChatReasoning

Decided for this design: Chain of Thought is its own component, `UChatChainOfThought`. It is not a `ChatReasoning` composition and `ChatReasoning` is not rebuilt.

The two share a name idea and nothing else. Read from `ChatReasoning.vue` 4.13.3:

| | `ChatReasoning` 4.13.3 | Chain of Thought |
| --- | --- | --- |
| What it shows | The model's reasoning text, one `reasoning` part | The tool calls the agent made before it answered |
| Title | Fixed by the locale: "Thinking...", "Thought", "Thought for 5 seconds". `text` is the body, not the title | Written from the steps: "Working", then "Finished 3 steps, 1 failed" |
| Body | One block of plain text, `max-h-[200px]`, scrolled to the newest line | A trace of lines, each with its own state, some expandable |
| States | `streaming` only. No `loading`, no `error` | Running, done, failed, on the summary and on every step |
| Open state | `autoOpen`, `autoCloseDelay` | Open while running, the same idea |

Options considered:

1. **Do nothing: leave it out, because `ChatReasoning` exists.** Loses because `ChatReasoning` cannot render it: its title cannot be set, it has no error state and its body is text, not lines. An agent that makes tool calls before it answers would have nothing to show them with.
2. **A recipe that composes `ChatReasoning`.** Loses for the same three reasons. The steps would sit in its default slot inside a body that is `text-dimmed`, `whitespace-pre-wrap`, 200 px high and scrolling, under a title that says "Thought for 5 seconds" about work that was tool calls.
3. **A recipe on `UChatTask`.** The closest thing in this repository: a line, steps that appear as they are taken, state from the steps, `useAutoOpen`. Loses on three points. A Task step has no detail to open, and a step of a chain opens onto results, a log or file names. A Task stops being running at its first failed step, while a chain goes on past a failed step and reports it in the title. And the counted title would be the caller's to write on every use.
4. **Give `UChatTask` step content and a counted title, and document Chain of Thought as a Task.** Loses because it changes what a Task is for two of its rules (failure ends the run, the caller writes the title), behind props that would have to switch them off.
5. **Its own component, built like Task. Chosen.** `UChatTraceLine`, `UChatTrace` and `useAutoOpen`, plus the three things above. `ChatReasoning` stays what renders a `reasoning` part, next to it or inside a step.

The name stays `UChatChainOfThought`. `UChatSteps` describes it better, since it shows steps and not thoughts, but chain of thought is the name the pattern is known by, and a reader who knows it looks for that. See Open question 2.

### What Nuxt UI 4.13.3 already covers

| Pattern | Closest in Nuxt UI | Why it is not enough |
| --- | --- | --- |
| Sources | `ChatTool` with a list of `ULink` in its slot. The `ChatMessages` docs build exactly this in "With agent steps": "Used 2 sources", globe icon | It is a recipe the caller repeats: counting, removing repeated URLs, the fallback for a missing title, the new tab text for screen readers. The links are bare `ULink`s, not lines. |
| Chain of Thought | `ChatReasoning`, `ChatTool` | See above. |
| Stack Trace | `ChatTool` with `error`, and `ProsePre` for the text | No parsing, no split between the caller's frames and the framework's, no frame links. `ProsePre` only exists with prose enabled, as noted for Terminal. |
| Test Results | `ChatTool`, `Tree`, `Accordion` | `Tree` and `Accordion` nest and collapse, but neither is a trace line, counts anything or knows a passed test from a failed one. |

### How each differs from what is built here

| | Sources | Chain of Thought | Stack Trace | Test Results |
| --- | --- | --- | --- | --- |
| Nearest here | `UChatTask` with link steps | `UChatTask` | `UChatTerminal` on `error` | `UChatTerminal`, `UChatQueue` |
| Root | one line | one line | one line | one line |
| List | every source, once | each step once taken | the caller's frames, then one folded line for the rest | suites, each a line with its tests |
| Rows expand | no, they are links | yes, when a step has content | only the folded frames | suites, and failed tests onto their error |
| Title | "Used 3 sources" | "Working", then "Finished 3 steps" | "Threw TypeError: ..." | "Running pnpm test", then "Ran 5 tests, 1 failed" |
| Starts open | no | while running, closing after it | yes | when a test failed |
| Uses `useAutoOpen` | no | yes | no | yes, for the failure rule only |
| A row still running when the chat stops | none can be | shown as failed, as in Task | none can be | the caller sets `error`, as for Terminal |

### A shared scroll block first

Three blocks in this batch hold preformatted text that can outgrow its box: the folded frames of Stack Trace, the error of a failed test, and the detail of a step. `UChatTerminal` already solved this for its output: an outer element with the border and background, an inner one that scrolls, the scroll shadow, and `tabindex`, `role="region"` and an `aria-label` only while it scrolls. That logic is in `ChatTerminal.vue`.

Proposed as its own commit before the components, like `actions` on the line in Batch 2: move the measuring, the scroll attributes and the scroll shadow into an internal composable, `src/runtime/composables/useScrollBlock.ts`, used by Terminal and by the new blocks. Markup and theme keys stay in each component. It is internal by the same reasoning as `useAutoOpen`. Following the newest line stays in Terminal: no block in this batch streams. See Open question 3 for the options.

### Counted labels

Every title in this batch counts something, and one fixed form would read "Used 1 sources" and "Ran 1 tests". Proposed: a label prop that counts can hold two forms separated by ` | `, singular first: `'Used {count} source | Used {count} sources'`. The separator is the one vue-i18n uses, and that is all that is taken from it: two forms and no more, see Fixes after the Batch 3 review. `fillLabel` picks the first form when the count is 1 and the second otherwise, and a label with no ` | ` works as today. One prop per label, and English is right by default. See Open question 1.

### UChatSources

The links the agent used for a reply: a line with the count, opening into one link per source.

| Props | |
| --- | --- |
| `sources` | `ChatSource[]`: `{ url?, title?, suffix?, icon? }`. The field names are those of a `source-url` part, so the parts bind as they are. |
| `text`, `suffix` | `text` replaces the counted title. |
| `label` | The title. `{count}` is replaced. |
| `icon` | The line's icon. |
| `target` | For every link. Default `'_blank'`. |
| `externalIcon`, `externalLabel` | Passed to the rows, as on the line. |
| `open`, `defaultOpen` (default `false`), `disabled`, `unmountOnHide`, `chevron`, `chevronIcon` | As on the line. |
| `class`, `ui` | |

- **What the component does with the list.** It removes sources whose `url` was already seen, so the count and the rows always agree. A source without `title` shows the hostname of its `url`, and the `url` itself when that cannot be parsed. A source with no `url` (a `source-document`) is a plain line, not a link. A `url` that is not `http:` or `https:` is also a plain line: the list comes from the model and its tools, and a `javascript:` link must not be rendered.
- **Nothing to show.** With no sources the component renders nothing, as a Queue section with no items does.
- **Slots:** none.
- **Emits:** `update:open`.
- **Theme keys (`chatSources`):** `root`, `items`, `item`.
- **Reuses:** `UChatTraceLine` for the line and for each source (`to`, `target`, `externalIcon`, `externalLabel`), `UChatTrace` for the list.
- **Icon keys added:** `sources` (`i-lucide-globe`). Reused: `external`, `chevronDown`.
- **English text:** `label` (`'Used {count} source | Used {count} sources'`), `externalLabel` (`'(opens in a new tab)'`, the line's default).
- **Accessibility.** Each source is a link named by its title, after the trigger in the tab order. The arrow icon is decorative and the new tab text is the line's sr-only `externalLabel`. The count is in the trigger's text, so the reader knows what opens. No live region: sources arrive with the reply inside the `role="log"` of `UChatMessages`.

AI SDK v7: the server only sends sources when `sendSources: true` is passed to `toUIMessageStream`; it defaults to `false` in `ai` 7.1.15. Render the component once per message, after the text.

```ts
const sources = message.parts.filter(part => part.type === 'source-url' || part.type === 'source-document')
```

| Part | Source |
| --- | --- |
| `source-url` `url`, `title` | `url`, `title`. Bound as it is. |
| `source-document` `title`, `filename` | `title`, and `filename` as `suffix`. It has no `url`, so it is a plain line. |
| the same `url` twice | shown once, by the component |

### UChatChainOfThought

A summary line that opens into the steps the agent took before it answered.

| Props | |
| --- | --- |
| `steps` | `ChatChainOfThoughtStep[]`: `{ text, suffix?, icon?, to?, target?, status?: 'done' \| 'running' \| 'error', content?, defaultOpen? }`. `status` defaults to `done`. The Task step, plus `content` and `defaultOpen`. |
| `streaming` | The chain is still being worked on. A `running` step counts as running only while this is true. Once false it counts as failed. |
| `text`, `suffix` | `text` replaces the title built from the labels. |
| `runningLabel`, `doneLabel`, `failedLabel` | Title templates. `{count}` is the number of steps and `{failed}` the number that failed. |
| `icon`, `loadingIcon`, `errorIcon` | As on Task: shown when done, while running, and when a step failed. They are also the icons of the steps. |
| `autoOpen`, `autoCloseDelay` | As on Task. |
| `open`, `defaultOpen`, `disabled`, `unmountOnHide`, `chevron`, `chevronIcon`, `shimmer` | As on the line. |
| `class`, `ui` | |

- **Derived state.** Running while `streaming`, whatever the steps say: a failed step does not end the chain. This is the difference from Task. Once not streaming: failed when any step is `error` or was left `running`, otherwise done. Running sets `loading` and `streaming` on the line, failed sets `error`.
- **Title:** `runningLabel` while running, `failedLabel` when failed, otherwise `doneLabel`.
- **Steps.** `done` shows `icon`, `running` shows the spinner and shimmers, `error` shows the error icon in the error color. The caller writes the tense: "Searching for ...", "Searched for ...", "Failed to search for ...". A step with `content`, or for which the `content` slot renders, expands. A step with `to` and no content is a link.
- **Step detail.** `content` is text, shown as the line's body shows it. The `content` slot replaces it for richer detail: a `UChatTrace` of result links, `UBadge`s, a `UChatTerminal`. The slot is forwarded to the nested trace, where it has the same name, as in Subagent.
- **Steps keep their open state** when the summary closes, because `unmountOnHide` is `false`.
- **Slots:** `content({ step, index })`.
- **Emits:** `update:open`.
- **Theme keys (`chatChainOfThought`):** `root`, `steps`, `step`, and since 2026-12-20 `stepBody`, the body of a step, see After the browser check.
- **Reuses:** `UChatTraceLine`, `UChatTrace`, `useAutoOpen`.
- **Icon keys added:** none. Reused: `success`, `loading`, `error`.
- **English text:** `runningLabel` (`'Working'`), `doneLabel` (`'Finished {count} step | Finished {count} steps'`), `failedLabel` (`'Finished {count} step, {failed} failed | Finished {count} steps, {failed} failed'`).
- **Open state:** `useAutoOpen` with the run being `streaming`, and failed being the derived failed state. So it opens when the work starts, closes `autoCloseDelay` after it, and by the rule of Batch 1 a chain that ends with a failed step stays open. See Open question 5.
- **Accessibility.** The state of the chain and of each step is in the text. Steps are buttons, links or plain text by the line's rule. No live region.

AI SDK v7: each tool part of the message is a step. The chain is running from the first tool part until the reply starts.

| Message | Props |
| --- | --- |
| chat is streaming, this is the last message and it has no text yet | `streaming` |
| each `tool-*` or `dynamic-tool` part | one step, `key` from `toolCallId` |
| `output-available` | `status: 'done'`, text "Searched ..." |
| `output-error` | `status: 'error'`, text "Failed to search ...", `errorText` as `content` |
| `output-denied` | `status: 'done'`, text "Denied ...": a denial is the reader's choice, as in Confirmation |
| any other state | `status: 'running'`, text "Searching ...". The component shows it as failed once `streaming` is false. |
| `output` | `content`, or the `content` slot |
| a `reasoning` part between the tools | Not a step by default. A caller who wants it in the chain maps it to a step with its text as `content`. |

### UChatStackTrace

A failed tool call with its stack: the error as the title, the caller's own frames as lines, the framework's frames folded away.

| Props | |
| --- | --- |
| `stack` | The stack as text, for example `errorText`. Parsed by the component. |
| `message` | The error. Replaces the one parsed from `stack`. |
| `frames` | `ChatStackTraceFrame[]`: `{ text, name?, file?, line?, column?, internal?, to? }`. Replaces the frames parsed from `stack`, for a stack that is not in the V8 format. |
| `frameTo` | `(frame) => LinkProps['to'] \| undefined`. Turns one of the caller's frames into a link, for example to open the file in an editor. |
| `text`, `suffix` | `text` replaces the title built from `failedLabel`. |
| `failedLabel`, `frameLabel`, `frameSuffixLabel`, `internalLabel`, `framesLabel`, `moreLabel` | English text, see below. |
| `icon`, `frameIcon`, `internalIcon` | The line's icon, kept in the error color, the icon of a frame, and the icon of the folded line. |
| `open`, `defaultOpen` (default `true`), `disabled`, `unmountOnHide`, `chevron`, `chevronIcon` | As on the line. |
| `class`, `ui` | |

- **Parsing.** The lines before the first one that starts with `at ` are the error, and its first line is the title. Each later line is a frame. `at name (file:line:column)` and `at file:line:column` give `name`, `file`, `line` and `column`. A line in any other form is kept as a frame with only its `text`. A frame is `internal` when its text contains `node_modules` or `node:`.
- **Body, in order.** The whole error in the error color and monospace, because the title truncates. Then the caller's frames, each a line: `frameLabel` filled with `name`, `file` and `line`, or the raw text when the frame was not parsed. A frame is a link when `frameTo` returns something or the frame has `to`, and plain text otherwise. Then, when there are internal frames, one closed line, `internalLabel`, that opens onto them as a monospace list in a scroll block.
- **Nothing to parse.** With only an error and no frames, which is what the AI SDK sends by default, the line still opens onto the full error.
- **Slots:** none.
- **Emits:** `update:open`, for the root line.
- **Theme keys (`chatStackTrace`):** `root`, `wrapper`, `message`, `frames`, `frame`, `internal`, `internalFrames`, `internalBody`, `internalFrame`, and, added while building and after the review, `internalList` and `more`. `internalFrames` and `internalBody` are the two elements of the scroll block, as `output` and `outputBody` are in Terminal.
- **Reuses:** `UChatTraceLine`, `UChatTrace`, `useScrollBlock`.
- **Icon keys added:** `stackFrame` (`i-lucide-file-code`), `stackFrames` (`i-lucide-layers`). Reused: `error`.
- **English text:** `failedLabel` (`'Threw {error}'`), `frameLabel` (`'{name}'`, designed as `'{name} in {file}:{line}'`), `frameSuffixLabel` (`'{file}:{line}'`, added after the review), `internalLabel` (`'{count} frame outside the app | {count} frames outside the app'`), `framesLabel` (`'Frames outside the app'`, the accessible name of the block when it scrolls), `moreLabel` (`'and {count} more frame | and {count} more frames'`, the last line when the stack has more frames than are read, added after the review).
- **Accessibility.** The failure is in the title's text. The error is repeated in full in the body. Frame links are named by their text. The folded block is a tab stop with `role="region"` and a name only while it scrolls, as in Terminal. It is `dir="ltr"`. No live region.

AI SDK v7: a tool that throws ends in `output-error`, and by default `errorText` is only the message. To send the frames, return the stack from the `onError` option of `toUIMessageStream`. A stack shows file paths of the server, so do it in development only.

| Tool part | Props |
| --- | --- |
| `output-error` `errorText` | `stack` |
| every other state | Not a stack trace. Render the tool's own line: `UChatTerminal` for a command, `UChatTraceLine` otherwise. |

### UChatTestResults

A test run by the agent: a line with the counts, opening into each suite, its tests and the error of each failure.

| Props | |
| --- | --- |
| `suites` | `ChatTestSuite[]`: `{ name, tests: ChatTest[] }`. |
| `tests` | `ChatTest[]`: `{ name, status: 'passed' \| 'failed' \| 'skipped', error?, suffix? }`. For a run with no suites. When both are given, `tests` come after the suites. |
| `command` | The command, placed into the title while it runs and when it could not be run. |
| `text`, `suffix` | `text` replaces the title built from the labels. |
| `streaming` | The run has not finished: the title shimmers. |
| `error` | The tests could not be run. |
| `icon`, `suiteIcon`, `passedIcon`, `failedIcon`, `skippedIcon` | The flask is kept on error, as the terminal icon is. |
| `runningLabel`, `ranLabel`, `failedLabel`, `suiteLabel`, `countLabel`, `failedCountLabel`, `skippedCountLabel`, `testPassedLabel`, `testFailedLabel`, `testSkippedLabel`, `testErrorLabel` | English text, see below. |
| `autoOpen` | Whether a run that has a failed test opens by itself. Default `true`. |
| `open`, `defaultOpen`, `disabled`, `unmountOnHide`, `chevron`, `chevronIcon`, `shimmer` | As on the line. |
| `class`, `ui` | |

- **Counts.** Built from `countLabel`, then `failedCountLabel` and `skippedCountLabel` when they are not zero, joined with ", ": "5 tests, 1 failed, 1 skipped".
- **Title:** `runningLabel` while `streaming`, `failedLabel` on `error`, otherwise `ranLabel` with the counts. The line is in the error color when a test failed or on `error`.
- **Suites.** Each is a line, `suiteLabel` filled with its name and its own counts, in the error color when it has a failure. A suite with a failure starts open, the others closed.
- **Tests.** A passed test is a plain line with `passedIcon`. A skipped test has `skippedIcon` and the text of `testSkippedLabel`. A failed test is in the error color with `failedIcon`, and with an `error` it expands, open from the start, onto the error in a scroll block that wraps and is at most 200px high. `suffix` is for a duration.
- **Open state.** `defaultOpen`, when not given, is whether a test failed at the moment of mounting. A failure that arrives while the line is mounted opens it, through the failure rule of `useAutoOpen`. Nothing closes it: there is no run to end. See Open question 7.
- **Nothing to show.** The line does not expand until there is a suite or a test.
- **Slots:** `test-error({ test, suite })`, which replaces the text inside the error block. Designed as `error` and renamed after the review.
- **Emits:** `update:open`, for the root line.
- **Theme keys (`chatTestResults`):** `root`, `suites`, `suite`, `tests`, `test`, `testError`, `testErrorBody`. The last two were designed as `error` and `errorBody` and renamed after the review.
- **Reuses:** `UChatTraceLine`, `UChatTrace`, `useAutoOpen`, `useScrollBlock`.
- **Icon keys added:** `tests` (`i-lucide-flask-conical`), `testSuite` (`i-lucide-file-code`), `testSkipped` (`i-lucide-circle-dashed`). Reused: `check` for passed, `close` for failed.
- **English text:** `runningLabel` (`'Running {command}'`), `ranLabel` (`'Ran {counts}'`), `failedLabel` (`'Failed to run {command}'`), `suiteLabel` (`'{name}, {counts}'`), `countLabel` (`'{count} test | {count} tests'`), `failedCountLabel` (`'{count} failed'`), `skippedCountLabel` (`'{count} skipped'`), `testPassedLabel` (`'(passed)'`), `testFailedLabel` (`'(failed)'`), `testSkippedLabel` (`'Skipped {name}'`), `testErrorLabel` (`'Error of {name}'`, the accessible name of an error block when it scrolls).
- **Accessibility.** The counts are text, on the run and on each suite. A passed and a failed test differ by icon and color only, so each ends with a sr-only `statusLabel`, `testPassedLabel` or `testFailedLabel`, as the rows of Queue and Plan do. A skipped test says so in its visible text. No live region.

AI SDK v7: the tests run as a tool, and its output has the shape of the props, `{ suites: [{ name, tests: [{ name, status, error? }] }] }`, so it binds as it is.

| `tool-runTests` part | Props |
| --- | --- |
| `input.command` | `command` |
| `input-streaming`, `input-available`, `approval-responded` once approved, while the chat streams | `streaming` |
| `output-available` `output.suites` | `suites`. With `preliminary: true` the suites so far, and `streaming` stays true while the chat streams. `isToolStreaming` is false for every `output-available`, so `streaming` is not taken from it. |
| `output-error`, or a running state after the chat stopped | `error`, with `errorText` in a `UChatStackTrace` or a line under it if the caller wants the reason |
| `approval-requested` | waiting for the reader, not running and not failed: `text` says so |
| `output-denied`, or `approval-responded` with `approval.approved` false | not run: `text` says so |

### Icon and locale keys for the batch

| Icon key | Default | Used for |
| --- | --- | --- |
| `sources` | `i-lucide-globe` | `UChatSources`. |
| `stackFrame` | `i-lucide-file-code` | One of the caller's frames in `UChatStackTrace`. |
| `stackFrames` | `i-lucide-layers` | The folded frames outside the app. |
| `tests` | `i-lucide-flask-conical` | `UChatTestResults`. |
| `testSuite` | `i-lucide-file-code` | A suite. |
| `testSkipped` | `i-lucide-circle-dashed` | A skipped test. |

The Vite section's list of our icon keys grows by these six.

| Locale key | Prop today | Default |
| --- | --- | --- |
| `chatSources.label` | `label` | `Used {count} source \| Used {count} sources` |
| `chatChainOfThought.running` | `runningLabel` | `Working` |
| `chatChainOfThought.done` | `doneLabel` | `Finished {count} step \| Finished {count} steps` |
| `chatChainOfThought.failed` | `failedLabel` | `Finished {count} step, {failed} failed \| Finished {count} steps, {failed} failed` |
| `chatStackTrace.failed` | `failedLabel` | `Threw {error}` |
| `chatStackTrace.frame` | `frameLabel` | `{name}` |
| `chatStackTrace.internal` | `internalLabel` | `{count} frame outside the app \| {count} frames outside the app` |
| `chatStackTrace.frames` | `framesLabel` | `Frames outside the app` |
| `chatStackTrace.more` | `moreLabel` | `and {count} more frame \| and {count} more frames` |
| `chatTestResults.running` | `runningLabel` | `Running {command}` |
| `chatTestResults.ran` | `ranLabel` | `Ran {counts}` |
| `chatTestResults.failed` | `failedLabel` | `Failed to run {command}` |
| `chatTestResults.suite` | `suiteLabel` | `{name}, {counts}` |
| `chatTestResults.count` | `countLabel` | `{count} test \| {count} tests` |
| `chatTestResults.failedCount` | `failedCountLabel` | `{count} failed` |
| `chatTestResults.skippedCount` | `skippedCountLabel` | `{count} skipped` |
| `chatTestResults.testPassed` | `testPassedLabel` | `(passed)` |
| `chatTestResults.testFailed` | `testFailedLabel` | `(failed)` |
| `chatTestResults.testSkipped` | `testSkippedLabel` | `Skipped {name}` |
| `chatTestResults.testError` | `testErrorLabel` | `Error of {name}` |

### Open questions, with a recommendation for each

1. **Singular and plural in counted labels?** Recommended: the two form label, `'singular | plural'`, picked by `fillLabel`. Options: do nothing, which loses because a reply with one source is common and "Used 1 sources" is wrong on screen; two props per label (`sourceLabel`, `sourcesLabel`), which loses because it doubles seven props; titles reworded to need no plural ("Sources: 3"), which loses because it leaves the wording of the Nuxt UI docs. The cost of the recommendation: a label cannot contain a literal ` | `, languages with more than two forms are not covered, and on adoption Nuxt UI's `t()` has no plural, so the helper would move with the components.
2. **`UChatChainOfThought` or `UChatSteps`?** Recommended: `UChatChainOfThought`, the name the pattern is known by. `UChatSteps` says what it shows and sits better next to `ChatReasoning`, but it loses that link and is close to Nuxt UI's `Stepper`. Do nothing is not an option, a name must be picked.
3. **The scroll block: a composable, a component, or copies?** Recommended: the internal composable `useScrollBlock`, as its own commit first. Do nothing, three copies of the measuring code, loses for the reason given for `useAutoOpen`. A public `UChatOutput` component loses for now because it adds a component and an app.config key that nothing here asks for. The cost of the composable: the block's two class strings are repeated in three theme files.
4. **`sources`, `suites`, `tests`, `frames`, and `name` on a suite and a test?** Recommended: yes. The lists are named for what they hold, by Decision 2 of Batch 1. `name` and not `text` on suites and tests, because the tool output then binds as it is, as `url` and `title` do for a source. `text` loses only on that; it is the word the other components use.
5. **Should a chain with a failed step close by itself after the work?** Recommended: no, it stays open, by Decision 11 of Batch 1. There is a case for closing it: the reply that follows usually explains the failure, and the title already counts it. Closing loses because Task and Terminal would then disagree with their nearest relative.
6. **Does Stack Trace start open?** Recommended: yes, `defaultOpen` true. With the frames outside the app folded, the open body is the error and a few frames. Closed loses because the title truncates the error and the reader has to click to read what failed. The cost: a long history of failures takes more room.
7. **Should Test Results open by itself when it is mounted with a failure?** Recommended: yes. This differs from Task and Terminal, where a line mounted already failed follows `defaultOpen` and stays closed. The difference is deliberate: a failed test is the result the reader asked for, not an accident of the run. Following Batch 1 loses because every failed run in a reloaded chat would hide its failures.
8. **Which frames are internal?** Recommended: text that contains `node_modules` or `node:`, with `frames` as the way out for any other rule. A `RegExp` or function prop loses for now: no Nuxt UI chat component takes one for a display rule, and `frames` already covers it.
9. **Build order.** Recommended: `useScrollBlock`, then the plural form of `fillLabel`, each its own commit, then Sources, Chain of Thought, Stack Trace, Test Results, so that each component only uses what is already merged.

### Decisions for the batch (2026-12-19)

1. **Open questions.** All nine recommendations were accepted.
2. **The stack is for development only.** The `UChatStackTrace` example in the README says, next to the `onError` code, that sending the stack exposes file paths of the server, and the example code itself checks for development before it returns the stack.
3. **`useScrollBlock` must not change Terminal.** After its commit every existing Terminal test passes, edited only where the refactor requires it.

### As built for the batch

- **`useScrollBlock`.** `src/runtime/composables/useScrollBlock.ts` takes the element and a function that returns the accessible name, and returns `style` (the scroll shadow), `attrs` (`tabindex`, `role` and `aria-label`, only while the block scrolls) and `isScrollable`. `ChatTerminal.vue` lost its measuring, its `ResizeObserver` and its `useScrollShadow` call to it, and kept the template ref and the follow output watcher. No Terminal test and no Terminal snapshot was edited: `test/components/ChatTerminal.spec.ts` passes unchanged in both projects. The composable has its own spec in `test/composables`.
- **Two form labels.** `fillLabel(label, values, count?)` in `src/runtime/utils/label.ts`. Only a call that passes `count` splits the label on ` | `, so the labels of Plan, Queue and Terminal, which pass none, are filled exactly as before and may hold a pipe. The label is split before it is filled, so a value that holds ` | `, such as a suite name, is never taken for a separator. A label with one form is used for every count. The helper has its own spec in `test/utils`, a folder both test projects now include.
- **Sources, as designed, with three points made exact.** A relative `url` is a link: the address is read against a base, so `/docs/install` resolves to `http:` and is linked, and only an address with another scheme (`javascript:`, `data:`, `file:`, `mailto:`) is shown as text. The spec has a case for each. The hostname fallback needs an absolute address; a relative one without a title shows the address itself. And the `ChatSource` type names only `url`, `title`, `suffix` and `icon`, but a `source-url` part binds as it is, because its other fields are ignored; a `source-document` part needs its `filename` mapped to `suffix` by the caller, as the README example does.
- **Sources in the `#part` slot.** The slot runs once per part, so the README renders the list at the last source part of a message. The Nuxt UI docs example renders it at the first; the last is used here so the list sits where the last source arrived.
- **Sources playground.** Every example opens and closes, and the links work. The one example that does not respond, the disabled line, carries the Static badge.
- **Chain of Thought: a step expands when it has `content`.** The design said a step expands "with `content`, or for which the `content` slot renders". A slot cannot be asked whether it will render something, so the rule is the one `UChatTrace` already has for its items: a step whose `content` is not `undefined` expands, and the `content` slot replaces how that content is shown. A caller with rich detail sets `content` to any string, a key or the raw output, and renders from it in the slot, as the playground does.
- **Chain of Thought: step icons.** A done step shows its own `icon`, or else the chain's. A running step shows the spinner and an error step the error icon, whatever its `icon` is, by the line's rule. The chain's `chevron` and `chevronIcon` are passed to the steps, which can expand here, where Task steps cannot.
- **Chain of Thought: no steps yet.** As first built, with `streaming` and no steps the line read "Working" with the spinner and was plain text until the first step arrived. That is replaced, see Fixes after the Batch 3 review: with no steps the component renders nothing.
- **Chain of Thought playground.** The Replay example streams three tool calls and then the reply, with a result list, badges and a log in the `content` slot. Examples that hold one state for good, such as Running, carry the Static badge with the reason; their lines still open and close.
- **Stack Trace: the parser is a util.** `src/runtime/utils/stack.ts` exports `parseStack`, internal like `fillLabel`, with its own spec in `test/utils`. A frame is internal when its text matches `node_modules` or `node:` at a word boundary. A name is read as written, so `new Client` and `Object.<anonymous>` are names, and a Windows path keeps its drive letter. `line` and `column` are numbers.
- **Stack Trace: one more theme key.** `internalList`, the `ol`. The design had the scrolling element be the list. A scrolling block gets `role="region"` while it scrolls, which on an `ol` would replace its list role, so the element that scrolls, `internalBody`, is a `div` around the list. The keys are `root`, `wrapper`, `message`, `frames`, `frame`, `internal`, `internalFrames`, `internalBody`, `internalList`, `internalFrame`.
- **Stack Trace: frame text.** A frame with a function name is `frameLabel`, which can also use `{column}`. A frame with a file and no name is `file:line`. A frame with neither is its raw text. `frameTo` is only asked about the caller's frames, never the internal ones, and a frame's own `to` wins over it. That is replaced, see Fixes after the Batch 3 review: the place of a frame is now its suffix.
- **Stack Trace: nothing to show.** With no `stack`, `message` or `frames` the line reads "Threw" and is plain text. It is still rendered, because the caller chose to show a failure.
- **Stack Trace: the development check is tested.** Decision 2 for the batch. The README shows `toErrorText(error, dev)`, called as `toErrorText(error, import.meta.dev)`, under a warning. `test/readmeMappings.spec.ts` holds the same function, checks that the README shows it word for word, that the call passes `import.meta.dev`, that the warning comes before the code, and that with `dev` false the result holds the message and no frame.
- **Stack Trace playground.** The Replay example runs two commands as `UChatTerminal` rows, and the second turns into a `UChatStackTrace` when it throws. The frame links example records the frame the reader followed. The disabled example carries the Static badge.
- **Test Results: an internal `ScrollBlock`.** As first built, a small component written with `h()` in `src/runtime/utils/scrollBlock.ts` wrapped `useScrollBlock`, because a run has one error block per failed test, in a loop, and one composable call cannot follow each element. That is replaced, see Fixes after the Batch 3 review: each test is now an internal component, `ChatTestResultsTest.vue`, that calls the composable itself.
- **Test Results: the test rows are a render function.** The rows under a suite and the rows of `tests` are the same markup, so they are one functional component inside `ChatTestResults.vue`, `TestRows`, used twice in the template. Its classes still come from the theme file.
- **Test Results: how the open state uses `useAutoOpen`.** The composable is given no run (`active` is always false) and no close delay, so it never closes the line, and the failure rule does the rest: a failed test that arrives while the line is mounted opens it and emits `update:open`. Mounting with a failure is `defaultOpen`: when the prop is not given it is `autoOpen && a test failed`, read once at mount, and that opening does not emit. There is no `autoCloseDelay` prop, since nothing closes.
- **Test Results: a suite opens when its first failure arrives.** As first built, a suite's `key` held its failure flag, so its line was mounted again, open, at that moment. That is replaced, see Fixes after the Batch 3 review: the open state of each suite is now held by `UChatTestResults` and nothing is mounted again.
- **Test Results: while it streams.** The title is `runningLabel` and the line is not in the error color, also when a failure has already arrived, as Terminal is not while its command runs. The line can open on that failure before the run ends.
- **Test Results: edge cases.** `suite.tests` is optional in the type, because a suite that is still streaming in has none yet, and such a suite is plain text. A failed test with no `error` is plain text in the error color. The `error` of a test that did not fail is not shown. With no command the titles read "Running" and "Failed to run", and a run with no results reads "Ran 0 tests".
- **Test Results: `failedLabel` and the status labels.** `failedLabel` is "Failed to run {command}", the Terminal's name for the same thing. The hidden status of a test is `testPassedLabel` and `testFailedLabel`, so the two never share a name.
- **Test Results playground.** The Replay example reports the suites one by one, and a switch in that example makes the replayed run pass. Running and the failed command carry the Static badge: they have nothing to open.
- **README examples, typechecked by hand.** Done on 2026-12-19, after the build, the way the Confirmation and Questionnaire examples were: every `vue` and `ts` code block of the Sources, Chain of Thought, Stack Trace and Test Results sections, nine in all, was copied unchanged into a fresh Nuxt 4.7.1 app with `@nuxt/ui` 4.13.3, `ai` 7.1.15, `@ai-sdk/vue` 4.0.205, TypeScript 6.0.3 and this package from its tarball, and `nuxt typecheck` passed. The only file there that is not from the README is `shared/utils/tools.ts`, which the server example imports. A deliberate type error in the server file and in the utility file was reported, so both are covered. The check is not automated: repeat it when one of those examples changes. What it found and what was changed in the README for it:
  - The Sources mapping failed. `message.parts.flatMap(part => ...)` returned a source part in one branch and `{ title, suffix }` in another, and TypeScript inferred the callback's type from the first branch alone. The callback is now annotated `(part): ChatSource[] =>`.
  - Three examples were not complete enough to be checked at all, and would have failed as written. The Sources and Test Results templates used `messages` and `status` without a `useChat()` call. The Stack Trace mapping was a single tag that used `part` with no slot around it, and is now a whole component with the `#part` slot and `isToolUIPart`. The Test Results example read `part.input?.command` and `part.output.suites` from an untyped message, where both are `unknown`; it now types the message with the `runTests` tool, and takes `streaming` from the `#part` slot in place of working it out from `status`.
  - The other five blocks passed unchanged.
- **Browser review.** Not done by the agent, for the reason given under As built for Batch 2: its browser does not start here without turning off its sandbox, which is not allowed. Tried again for this batch: Chrome exits with "No usable sandbox". The components were verified through the tests, the snapshots of both projects, the two playground builds, and the server-rendered markup of the four new playground pages, fetched from a running dev server, where each title reads as designed. They were not looked at.

### Fixes after the Batch 3 review

The review read the branch at commit 51e3806. Its findings are fixed one per commit, and each entry below says what was wrong and what the code does now.

- **The stack parser is linear, with two limits.** The parser matched each frame with `/^at (.+?) \((.+):(\d+):(\d+)\)$/`. A lazy group followed by a greedy one backtracks quadratically on a line that starts with `at ` and repeats ` (`: the review measured 64 seconds for a 1 MB line, and the stack is tool and model text read while rendering, on the server too. `src/runtime/utils/stack.ts` now has no regular expression over a frame. It reads `file:line:column` from the end of the line with `lastIndexOf`, checks the two numbers character by character, and takes the name as what stands before the first ` (`. Two limits apply before anything is read: a line longer than `MAX_FRAME_LENGTH` (2000 characters) is not parsed and only its start is kept, followed by `...`, and at most `MAX_FRAMES` (1000) frames are read, the rest being left out. Both are exported constants, not props. What is lost by them: the tail of an absurdly long line and the frames past the thousandth, which no reader opens a chat to read. Every parser test from before still passes unchanged, and `test/utils/stack.spec.ts` gained cases that time 1 MB of five hostile shapes, a thousand hostile lines just under the limit, 100,000 frames and a 1 MB error, each under 100 ms.
- **`at async <file>` gives the file alone.** Node prints `at async file:///app/server.mjs:12:7` for a frame after an await at the top of a module. The parser took `async file:///app/server.mjs` for the file, so `frameTo` built a link that opens nothing. The word is now left out of the file of a frame that has no function name. In a frame that has a name, `at async run (src/run.ts:3:5)`, it stays in the name, as V8 prints it.
- **Frames of the runtime are internal.** Only `node_modules` and `node:` marked a frame as internal, so `at Array.map (<anonymous>)`, `at JSON.parse (<anonymous>)`, `at new Promise (<anonymous>)`, `at async Promise.all (index 0)`, the `internal/process/task_queues.js` frames of Node before 16 and the `ext:core/...` frames of Deno were listed with the caller's own frames, with the file icon, and `frameTo` was asked for a link to each. A frame is now also internal when it has no file, ending in `(<anonymous>)`, `(native)` or `(index N)`, when its path starts with `internal/`, or when it mentions `ext:`. `at eval (<anonymous>:1:26)` has a place and stays with the caller's frames, and so does a path of the app that merely holds `internal`, as `src/internal/render.ts`. Two existing tests changed for it: the parser test that pinned `at async Promise.all (index 0)` as not internal now expects internal, and the component test that used that line as its example of a line that cannot be read now uses `Caused by: Error: y`.
- **An error line that starts with "at " stays in the error.** The first line that started with `at `, after trimming, was taken for the first frame, so `new Error('line one\nat least 3 items are required')` lost the rest of its message to the frame list. V8 indents its frames, so the first frame is now the first line that is indented and starts with `at `. A stack whose indent was removed on the way, where no line is indented that way, is read as before, by the first line that starts with `at `: that keeps such stacks readable, at the price that an error line starting with "at " is still taken for a frame in them. No existing test changed.
- **An eval frame is kept as its text.** `at evald (eval at <anonymous> (file:///x.mjs:13:7), <anonymous>:1:26)` was read with the file `eval at <anonymous> (file:///x.mjs:13:7), <anonymous>`, and its line read "evald in eval at ...". Such a frame holds two places, where the code was evaluated and where in the evaluated text it failed, and neither is a file a link can open. A place that starts with `eval at ` is now not read, so the frame is shown as V8 wrote it and `frameTo` gets it with no `file`.
- **Sources: a relative address is a link only when it looks like one.** The scheme check read every address against a base, `new URL(url, 'http://localhost')`. That kept `javascript:` and the other schemes out, and let everything else in: `not a url`, `ui.nuxt.com/install` and a single space all resolved against the base and became links into the app, which open a page that is not there in a new tab. An address is now a link in two cases only: it starts with `/`, `./`, `../`, `?` or `#`, or it parses by itself, with no base, to `http:` or `https:`. Everything else is a plain line that shows its text. `//example.com/docs` starts with `/` and is linked, to the scheme of the page. `ui.nuxt.com/install` is not linked: the component does not guess a scheme for it. The spec now checks that `not a url` is not an `a`, which the earlier case missed by looking at its label alone, and has a row for each form, linked and not, with the `javascript:` forms that carry a leading space, tab, newline or control character.
- **The Test Results mapping of the README is a function, and it is tested.** The example bound two expressions in the template: `:streaming="isToolStreaming(part, streaming)"` and `:error="part.state === 'output-error' || (part.state !== 'output-available' && !streaming)"`. Two states came out wrong. A run in `approval-requested` or `output-denied` read "Failed to run" once the chat was not streaming, which is every time the chat waits for the reader, the class of bug the Batch 2 review found in `confirmation()`. And `isToolStreaming` is false for `output-available`, so a `preliminary: true` output read "Ran 2 tests" while the run went on, against the mapping table above. The example now has a function `testResults(part, streaming)` that returns the props for each state, with a table of the states under it. `test/readmeMappings.spec.ts` holds the function word for word, checks its result for every state streaming and not, and mounts the component with it for the states that were wrong. The example was typechecked again in the fresh app of the note above.
- **Every mapping function of the new README sections is pinned.** `test/readmeMappings.spec.ts` held `toErrorText` alone of the Batch 3 examples. It now also holds `testResults`, `getSources`, `isLastSource`, `getSteps` and `isThinking`, each word for word as the README shows it, with its cases. Writing the tests changed two of them. `getSteps` mapped `approval-requested` to a running step, which the chain shows as failed once the chat stops, and the chat stops exactly then, to wait for the reader: such a part is now a step that is not running, "Waiting to run ...", and an approval answered with no is "Denied ...". It also named a `dynamic-tool` part "dynamic-tool", from its `type`, and now takes the name from `getToolName` of `ai`. The Sources example had its condition, a long expression, in the template where no test could reach it: it is now the function `isLastSource(message, part)`. The same spec checks that each of these functions and each `##` and `###` heading is in the README once, after an edit of this batch pasted a part of the README in twice without any check noticing. The four examples were typechecked again in the fresh app.
- **Chain of Thought renders nothing with no steps.** With an empty `steps` the component rendered a line that read "Finished 0 steps", so a message with no tool call got a chain. `UChatSources` renders nothing with no sources. `UChatChainOfThought` now does the same: no steps, no element, whatever `streaming`, `text` and `defaultOpen` say. That includes the time before the first step: the "Working" line with a spinner and no steps is gone, and the chain appears, running and open, with its first step. What the reader sees before that is the indicator of `UChatMessages`, which is there for exactly this wait. Four tests changed for it: the snapshot of the component without steps is now empty, the case that pinned "Working" with no steps now pins that nothing is rendered, and two open state tests that mounted an empty chain as their starting point now start from one with steps.
- **Test Results has no render function: a test is an internal component.** Two things in `UChatTestResults` were written with `h()`: `TestRows`, a functional component inside the SFC that rendered the tests of a suite and the tests with no suite, and `ScrollBlock`, a component with runtime props in `utils/`. Nuxt UI keeps all markup in templates, and its internal parts are SFCs in `components/`. Both are replaced by one file, `src/runtime/components/ChatTestResultsTest.vue`: one test, as a `UChatTraceLine` with its error block, all in the template. It calls `useScrollBlock` for its own block, which is what `ScrollBlock` existed for, so that file is deleted. It follows `UDropdownMenuContent` of Nuxt UI: it takes the parent's theme as `ui` and the caller's classes as `uiOverride`, has no theme or app.config key of its own, and passes the `test-error` slot through. Like that component it is registered, as `UChatTestResultsTest`, because everything in `components/` is, and like it it is not documented as something to use by itself. The options considered:
  - `createReusableTemplate` of `@vueuse/core`, which is what Nuxt UI uses for repeated markup in one file. It loses here for one reason: `@vueuse/core` is a dependency of Nuxt UI and not of this package, the rule already recorded for `useVModel` in Questionnaire, and it would not have removed `ScrollBlock`, since a template that is reused still shares one `setup`. A port into nuxt/ui may fold the file back into `ChatTestResults.vue` with `createReusableTemplate` if the scroll block is solved another way there.
  - Writing the markup of a test twice in the template, once under a suite and once for loose tests. It loses to one component used twice, and it also keeps `ScrollBlock`.
  - Keeping the internal part out of registration, in a subfolder. It loses because Nuxt UI has no such folder, so a maintainer moving the files would have to undo it.
  - Doing nothing. It loses because the review is right that both would be rewritten on a move.

  The rendered HTML is the same but for the order of two attributes on the `pre`, `data-slot` and `dir`, which is the whole diff of the 26 snapshots.
- **Tests for behavior that had none.** The review listed what no test covered. The parser cases, the link filter and the suite's toggle and focus got their tests with their fixes above. Added on top:
  - `rel` on a source that opens a new tab, `noopener` and `noreferrer`, which only the snapshots held, and that the `target` prop is followed.
  - The `ResizeObserver` path of `useScrollBlock`, which is what measures a block when a closed line opens and when the page gets narrower: with a stub observer the spec checks that the block is observed once mounted, that a resize alone, with no render, turns the tab stop on and off and tells the scroll shadow, that a block rendered later is observed and measured then, and that a removed block and an unmounted component stop being observed. `useScrollShadow` of Nuxt UI observes the same element, so the tests do not count observers: they look at `tabindex` and the `scroll` event, which only this composable produces. Four of them fail when its `observe` call is taken out.
  - `ChatTestResultsTest` by itself, in `test/components/ChatTestResultsTest.spec.ts`, in both projects: when it expands, the error as written, the `test-error` slot and what it is given, the classes of `ui` and `uiOverride`, and that each block measures itself. It takes the place of a spec for `ScrollBlock`, which no longer exists.

  Not covered: the branch of `useScrollBlock` for an environment with no `ResizeObserver` at all. Removing the global in a test also breaks `useScrollShadow`, which does not have that branch.
- **A stack with more frames than are read says so.** After the limit of `MAX_FRAMES`, the frame list of `UChatStackTrace` ended with no sign that anything was missing. `parseStack` now also returns `omitted`, how many lines it left out, and the component ends the list with one plain line, after the line of frames outside the app: `moreLabel`, `'and {count} more frame | and {count} more frames'`, a counted label with the theme key `more` and the locale key `chatStackTrace.more`. The line is text only, not a link and not a button, since there is nothing behind it. A line past the limit is counted when it starts with `at ` once trimmed, the test the parser uses to tell a frame, and nothing else is done with it: it is not parsed, not kept, and not sorted into the caller's frames or the others, so the count is of both kinds together. As first written the count took every line that was not empty, so a `Caused by:` line and the lines of its message were counted as frames; that was corrected in the commit after Phase B. Such lines past the limit are now neither shown nor counted. The parser stays linear: the 100,000 frame case still runs under 100 ms with its count of 99,000 checked, and so do three 1 MB hostile lines past the limit. Frames given through the `frames` prop are all shown and have no such line, the limit being on the reading of `stack` alone. Three parser tests that compare the whole result gained `omitted: 0`, and the 28 snapshots of the component gained one `<!--v-if-->` each, where the line is not rendered.
- **A suite is never mounted again to open it.** A suite's line had `:key` set to its index and its failure flag, with `defaultOpen` from the flag, so the first failure of a suite replaced the line with a new, open one. That lost more than the design recorded: the reader's toggle on that suite, the focus of a keyboard reader on its trigger, which fell back to `body`, and every test row under it. A preliminary output that turned the suite back to passing mounted it again, closed. `UChatTestResults` now holds one state per suite (`open`, `failed`, `toggled`) in a reactive map and passes `open` to the line, with the rule of `useAutoOpen`: a suite opens when it goes from passing to failed, nothing closes it by itself, and once the reader has opened or closed it, it stays as they left it, through later failures and flips. The map lives in the parent and not in a suite component that calls `useAutoOpen`, because that composable reports through the component's own `update:open` emit, and a suite has no emit to the caller. A suite's toggle is not emitted: `update:open` of the component is still the run's line alone. Suites are keyed by `suite.name`, so a suite keeps its elements and its state when the list is reordered or another suite is added above it. Two suites with one name get a number after the name, in order, so each has a key and a state of its own. A state is kept when its suite leaves the list, so it is found again if a later output brings the suite back. The spec pins, in both projects: the same elements before and after the first failure, the toggle surviving it in both directions, the focus staying on the suite's trigger and on a test's trigger, the scroll position of an error block, the flip back to passing and a second failure, the reorder, and two suites with one name. Six of those fail on the code before the fix.
- **A suite stays open after it returns to passing.** Decided on 2026-12-19. When a preliminary output shows a suite with a failure and a later one shows it passing, the suite's line loses its error color and stays open. This follows the rule of `useAutoOpen` that nothing closes a line by itself when a failure opened it: the reader may be reading the tests under it, and a line that closes while it is being read is worse than one that is open with nothing wrong in it. It replaces what the first build did, where the suite was mounted again, closed, at that moment. The same holds for the run's line, which a failure opens and nothing closes. The reader can close either, and it then stays closed. The spec pins it in "stays open and mounted when a preliminary output flips a suite back to passing".
- **`UChatTestResultsTest` is internal.** Decided on 2026-12-19. The file `ChatTestResultsTest.vue` is one test of `UChatTestResults`, and exists only for that component. It is registered, under the name `UChatTestResultsTest`, for one reason: it follows the pattern of `UDropdownMenuContent` in Nuxt UI, an internal part kept as an SFC in `components/`, and everything in that folder is registered. That a tag resolves does not make it part of the API:
  - It has no docs page and no playground page, and gets none.
  - It carries no stability promise. Its props (`test`, `suite`, `line`, `testErrorLabel`, `ui`, `uiOverride`), its slot and its name can change or go in any release, with no deprecation, and it may be folded back into `ChatTestResults.vue`.
  - It is not listed in the README: not in the status table, not in the component list, not in an example. The README has no mention of it, and a later edit must keep it so.
  - Its types are not exported from the package.
  - It has no theme file and no `app.config` key: it is styled through `chatTestResults`.

  The same holds for any later internal part: the file may sit in `components/`, and none of the above follows from that.
- **A counted label holds two forms, and says so.** The comment on `fillLabel` said "as in vue-i18n", which reads three forms as none, one and many. `fillLabel` takes the first form for a count of 1 and the second for every other, so a label written with three forms in the vue-i18n way came out wrong for every count with no warning. The code is unchanged: the comment and the design text now say two forms and no more, and the spec pins what a third form does, which is nothing. Handling three forms loses to this because no label of this package needs a form for zero, and a locale that needs more than two plural forms needs the rules of its language, which is what `useLocale` is for once these labels move to locale keys.
- **Test Results: `error` names one thing.** In `UChatTestResults` the name `error` was three things: a boolean prop, the run could not be run; a slot, the error of one test; and a theme key, the box around that error. And `errorLabel` was the accessible name of that box, where on `UChatPlan` and `UChatQuestionnaire` the prop of that name is status text. Batch 2 renamed `chatSubagent.content` for the same reason. Renamed, with nothing kept under the old name since nothing is released:

  | Was | Is | What it names |
  | --- | --- | --- |
  | `error` prop | `error` prop, unchanged | The run could not be run, the `ChatTool` boolean. |
  | `error` slot | `test-error` slot | The error of one failed test, with `{ test, suite }`. |
  | `error` theme key and `data-slot` | `testError` | The box around a test's error. |
  | `errorBody` theme key and `data-slot` | `testErrorBody` | The `pre` that scrolls inside it. |
  | `errorLabel` prop | `testErrorLabel` | The accessible name of that block when it scrolls. |
  | `chatTestResults.error` locale key | `chatTestResults.testError` | The same label, once it moves to a locale. |

  The slot, the two keys and the label now share one stem, as `output`, `outputBody` and `outputLabel` do on Terminal, and a prop, a slot and a theme key of this component no longer share a name for different things. `error` on a test, `{ name, status, error }`, is data and keeps its name. The rule for later components: before naming a slot or a theme key, check the props of the component and the same name on the other components.
- **`useScrollBlock`: the port note.** Two things in `src/runtime/composables/useScrollBlock.ts` are not how Nuxt UI would write them, and both are now said in the file, as was done for `useVModel` in Questionnaire:
  - It sets up a `ResizeObserver` by hand, in a watcher on the element with a cleanup. Nuxt UI uses `useResizeObserver` of `@vueuse/core`, and `useScrollShadow`, which this composable wraps, does exactly that on the same element. `@vueuse/core` is a dependency of Nuxt UI and not of this package, so it is not imported here. A port into nuxt/ui replaces the watcher with `useResizeObserver(el, measure)`, and can then drop the check for an environment with no `ResizeObserver`, which that function makes itself.
  - It takes `el` as a `Ref<HTMLElement | null | undefined>`, where `useScrollShadow` takes a `MaybeRef` of the same. A ref is enough for its three callers, each of which has a template ref, and the watcher needs one. A port may widen it to `MaybeRef` with `toRef`, to match.

  One change to the code came with the note: the element was passed on as `el as Ref<HTMLElement | null>`, a cast that `useScrollShadow` never needed, since its parameter already allows `undefined`. The cast is removed.
- **Every field of a stack frame has a description.** `file`, `line` and `column` of `StackFrame` had no JSDoc, so the props table generated for `ChatStackTraceFrame` would have had three empty cells. They are described now, as `text`, `name` and `internal` already were.
- **Stack Trace: where a frame is, is its suffix.** A frame read `'{name} in {file}:{line}'`, all of it in the label, and the label truncates. With a real path, `file:///home/deploy/...`, the end of the text was cut and the line number with it, which is the one part a reader needs. This repo's own rule, A suffix that survives truncation, puts such a part in `suffix`. A frame of the caller is now:
  - `text`: `frameLabel`, whose default is now `'{name}'`. It still takes `{file}`, `{line}` and `{column}`. A frame with no function name shows the name of its file, the last part of the path.
  - `suffix`: the new prop `frameSuffixLabel`, `'{file}:{line}'`, which also takes `{column}`. A frame given with no `line` shows the file alone, and a frame that could not be read has no suffix.

  A suffix does not truncate, so a long path in it would push the line off the chat. `{file}` in the suffix is therefore cut by `shortenPath` of `src/runtime/utils/stack.ts`: a path of at most 40 characters is whole, and a longer one is `.../` and as many of its last parts as fit, never less than the file name. It splits on `/` and `\`, with no regular expression that can backtrack. The whole path is still what `frameTo` and `frame.file` hold. When it is cut, the suffix element has a `title` with the same text and the whole path, `file:///home/deploy/.../checkout.post.mjs:1412`, in the form of `frameSuffixLabel`, so the whole path can be read on hover. A suffix whose path is shown whole has no `title`: it would repeat the text. The `title` is for a pointer only. It is not reachable from the keyboard on a frame that is plain text, and screen readers treat it unevenly, so it is not what carries the place: the visible suffix is, and a frame's link still holds the whole path. It is passed through a new prop of the line, `suffixTitle` on `UChatTraceLine`, which sets `title` on the `suffix` element and nothing else. Added after Phase C, at the user's request. `frameSuffixLabel` has no locale key: it holds no words. Tests that pinned the old text now pin the label and the suffix apart, and the snapshots of the component changed with them.
- **Sources: two spellings of one address are one source.** Repeats were matched on the exact string, so `https://a.com` and `https://a.com/` were two rows of one page. An address that parses by itself is now compared in the form the URL parser writes it, which makes these the same: a host with or without the slash after it, the case of the scheme and of the host, the default port, and spaces around the address. Nothing that can name another page is folded: the path with and without a last slash, the case of the path, the query, the fragment and the scheme all stay apart. Text that does not parse, a relative address included, is matched by the string as before. The first of two repeats is the one shown, with its own spelling as the link.
- **`suffixTitle` extends the `ChatTool` vocabulary.** Recorded on 2026-12-19. The props of `UChatTraceLine` follow `ChatTool` on purpose, by Decision 1, and `ChatTool` has no `suffixTitle`. The prop was added for one caller, `UChatStackTrace`, which needs a `title` on the suffix element of a frame whose path it shortened. The way that does not widen the line was looked at first: render the suffix through a slot of the line, with the `title` on the caller's own element. The line has no such slot. Its slots are `default` and `actions`, and `suffix` is a prop alone, as on `ChatTool`. So the choice was between two additions to the line, and doing without:
  - A `suffix` slot. It loses: a slot is the wider addition, since it lets any markup into the suffix, which the design keeps as plain text so that it stays whole next to a truncating label, and it would be a second way to give the same thing as the `suffix` prop.
  - A `suffixTitle` prop, chosen. It is the narrowest thing that does the job: one optional string that sets `title` on the `suffix` element and does nothing when there is no suffix.
  - Setting the `title` from `UChatStackTrace` through `ui.suffix` or an attribute on the line. It loses because classes cannot set an attribute, and an attribute on the line lands on its root, where the hover would cover the whole frame and repeat its label.
  - Doing nothing, no `title`. It loses to the request: a cut path could then not be read in full without following the link.

  What follows: `suffixTitle` is on the list of props a port has to settle with `ChatTool`, with `pending`, `statusLabel` and the others this line adds. It is not offered for anything but the whole form of a shortened suffix, and no other component of this package sets it.

## Aligned with Nuxt UI

Built on branch `feat/parity`, 2026-12-19 and 2026-12-20, under decision 13, Source of truth. Every component was compared with `@nuxt/ui` 4.13.3: the generated themes in `.nuxt/ui/` (`chat-tool.ts`, `chat-reasoning.ts`, `radio-group.ts`, `checkbox-group.ts`, `form-field.ts`, `kbd.ts`, `badge.ts`, `button.ts`), the components in `dist/runtime/components/` (`ChatTool.vue`, `ChatReasoning.vue`, `ChatMessages.vue`, `RadioGroup.vue`, `FormField.vue`), the `ProsePre` theme, and the docs pages of the same components. Where this section and an earlier one disagree, this section holds: the batches above are the record of how each component was first designed.

Nothing in this section was seen in a browser by the agent that built it. Each visual claim is read from a theme file or pinned by a test, and each build ends with a list of what a person has to look at.

### The line and the list, against ChatTool

| Part | `ChatTool` 4.13.3 | `UChatTraceLine` |
| --- | --- | --- |
| Chevron | `icons.chevronDown`, `rotate-180` when open (`ChatTool.vue` line 66, `chat-tool.ts` lines 10 and 13) | The same. A down chevron needs no mirroring in a right to left page. |
| Gap | `gap-1.5` on the trigger, no negative margin on an icon (`chat-tool.ts` line 5) | The same. |
| Trigger | `group flex w-full min-w-0 items-center text-sm text-muted`, with no `cursor-pointer` and no `text-start` | The same. The whole row is the click target. |
| Suffix | A child of the label, `text-dimmed ms-1` (`chat-tool.ts` line 12) | The same. A long `text` truncates the suffix away with it, which is recorded as a fix to propose for `ChatTool`. |
| Body | `text-sm text-dimmed whitespace-pre-wrap`, with `pt-2` in the `inline` variant (`chat-tool.ts` lines 15 and 22) | The same for a body of text: flat, with no indent and no start border. A list or a line in a body is indented, see After the browser check. |
| Actions | `flex items-center justify-end gap-1.5`, with `pt-2` in the `inline` variant, buttons at `size="xs"` (`ChatTool.vue` line 129) | The same. |
| Variant | `inline` and `card`, default `inline` (`chat-tool.ts` lines 19 to 32) | The same, key for key, see below. |

**The card is Nuxt UI's card.** `variant: 'inline' | 'card'`, default `'inline'`, is on `UChatTraceLine`, on `UChatTrace` and on every component built on the line. The classes are copied from the generated `chat-tool.ts`:

| Key | `inline` | `card` |
| --- | --- | --- |
| `root` | | `rounded-md ring ring-default overflow-hidden outline-primary/25 has-focus-visible:outline-3 has-focus-visible:ring-primary` |
| `trigger` | `rounded-sm outline-primary/25 focus-visible:outline-3` | `px-2 py-1 focus:outline-none` |
| `trailingIcon` | | `ms-auto` |
| `body` | `pt-2` | `border-t border-default p-2 max-h-[200px] overflow-y-auto focus:outline-none` |
| `actions` | `pt-2` | `border-t border-default p-2` |

`test/variant.spec.ts` compares these keys with `#build/ui/chat-tool`, so a change to the card upstream fails here.

- **On the list.** `UChatTrace` passes its `variant` to the lines it renders from `items` and provides it to the lines in its default slot (`src/runtime/composables/useTraceVariant.ts`), as Nuxt UI provides the size of grouped fields. A line's own `variant` wins.
- **Cards do not nest.** A line provides `inline` to its own body, so a line inside a card is inline unless it sets `variant="card"` itself.
- **On the components.** Plan, Task, Terminal, Subagent, Sources, Chain of Thought, Stack Trace and Test Results pass `variant` to their header line. Queue passes it to its trace, so each of its two sections is a card. Confirmation is `card` while it waits and `inline` once answered, unless `variant` is set.
- **`data-variant` is an internal hook.** The root of a line carries `data-variant="inline"` or `"card"`. `ChatTool` has no such attribute. It exists for one rule, the scroll block inside a card, below, and is not part of the API: nothing else may style or select on it, and a port into nuxt/ui may replace it with whatever `ChatTool` gains for the same purpose.

### Scroll blocks, against ProsePre

The blocks of `useScrollBlock`, which are the Terminal output, the error of a failed test and the folded frames of a stack, take the classes of Nuxt UI's `ProsePre`. They do not import it, because its theme only exists when prose is enabled.

- **The block:** `overflow-hidden rounded-md border border-muted bg-muted`, with `outline-primary/25 has-focus-visible:outline-3 has-focus-visible:border-primary` for keyboard focus.
- **The text inside:** `px-4 py-3 font-mono text-sm/6 text-default whitespace-pre-wrap wrap-break-word`, with the default scrollbar.
- **Height.** At most 200px, `max-h-[200px]`, the limit of the card body of `ChatTool` and of the body of `ChatReasoning`. Inside a card the block has no limit of its own (`in-data-[variant=card]:max-h-none`), so the card body is the only scroll area.

### Confirmation, against the approval flow of the ChatTool docs

- **Waiting.** The `card` variant of the line: the title, the detail under it as the card body, then the actions row. The theme of `chatConfirmation` has no variants of its own.
- **Buttons.** Approve first, then Deny as `color="neutral" variant="soft"`, both at `size="xs"`, as in "With approval flow".
- **Answered.** A plain line in the same place. The docs example does the same: it drops `actions` and keeps the line.
- **`description` is ours.** `ChatTool` has none. It is a paragraph in the card body, after the detail of the default slot and above the actions row, for `approval.requestReason`. Kept by the user's decision of 2026-12-19.

### Questionnaire, against RadioGroup, CheckboxGroup, FormField, Kbd and Button

| Part | Nuxt UI 4.13.3 | `UChatQuestionnaire` |
| --- | --- | --- |
| Option boxes | `variant="card"` of `URadioGroup` and `UCheckboxGroup` (`radio-group.ts` lines 79 to 84), `p-3.5` at `md` | That variant as it is, with no padding, gap or border of ours. |
| Question title | The group's legend, `mb-1 block font-medium text-default` (`radio-group.ts` line 40) | The same legend. The `buttons` variant has no group, so its theme repeats those classes. |
| Required message | `UFormField` renders the error with an id and gives the error color to the controls in it (`FormField.vue` line 88) | Each question is in a `UFormField` whose `error` is `requiredLabel` while the answer is missing. |
| Shortcut key | `UKbd` | `UKbd` at the end of each option. |
| Option buttons | `UButton` | `variant="buttons"`: `neutral` `outline` buttons in a wrapping row, the chosen one `solid` in the questionnaire's color. |
| Action buttons | Primary first, secondary `neutral` `soft` (docs) | Previous at the start, `neutral` `soft`. Then Next or Submit, then Skip, `neutral` `soft`. |

Nuxt UI has no questionnaire, so these are ours and have no counterpart to follow: one question at a time under a counter (`progressLabel`, `'Question {current} of {total}'`) with Previous and Next, the bound question (`v-model:item`, `defaultItem`), the free text input that is always shown under the options of a question with `other`, and the shortcut keys (`shortcuts: 'letters' | 'numbers'`), which are handled on the root so that they work only while focus is inside the questionnaire, are ignored while the reader types, and are exposed with `aria-keyshortcuts`. `defineShortcuts` of Nuxt UI is global and would take keys from the prompt field. Once answered, skipped or failed, every question shows and the counter goes. While the questions stream in the step view stays, see After the browser check.

- **The required message has no live region.** `UFormField` has none. The controls get `aria-invalid` and `aria-describedby` pointing at the message, and focus moves to the first option of the question, so a screen reader hears the message with the control it lands on. This is consistent with No live region of our own.
- **Unanswered options keep Nuxt UI's border** while the message shows. The error color changes the focus border and the checked state, and the text input gets the error ring.

### The other components

- **Subagent badges.** `UBadge` at its default shape and `md` size: the model `color="neutral" variant="soft"`, each tool `color="neutral" variant="outline"` with `font-mono`.
- **Plan description.** Body text at the body's `text-sm`, with `mb-3 text-pretty`.
- **Queue.** `defaultValue` is `['todo']`: To do open, Completed closed, as an accordion opens nothing that was not asked for.
- **Stack Trace frames.** A frame reads its function name, with the place as the line's dimmed suffix, `frameSuffixLabel`, `'{file}:{line}'`. The path is cut to its last parts, with the whole place in `suffixTitle`.
- **Sources rows.** A source with a title has the host of its address as the line's dimmed suffix, with a leading `www.` dropped. A `suffix` of the caller's replaces it, and a row with no title already shows the host.
- **Default labels.** Reworded on 2026-12-20: `todoLabel` `'To do ({count})'`, `completedLabel` `'Completed ({count})'`, and on Stack Trace `failedLabel` `'Threw {error}'`, `internalLabel` `'{count} frame outside the app | {count} frames outside the app'`, `framesLabel` `'Frames outside the app'`.
- **`theme.colors` is gone.** The option of the module and of the Vite plugin existed to write one class per color of the app. No theme does that any more, so it was removed with its docs and tests. `theme.transitions` is the only theme option.

### The playground

The playground is the review surface. It follows the Nuxt UI docs in shape and uses Nuxt UI components for everything around an example.

- **Shell.** `UHeader` with the title and the color mode button, and under it `UPage` with a left `UPageAside` holding a vertical `UNavigationMenu` of the pages. On a small screen the same menu is in the header's drawer.
- **Pages.** `UPageHeader` with a title and a one line description, then one `ExampleBlock` per example: a heading, the live preview in one bordered box that follows the site's color mode, and under it the code of the example.
- **Code view.** The code under a preview is a whole example, script and template, and it is built from the page's own file so it cannot drift from what is rendered. `playground/examples.ts` reads each page with the TypeScript parser, and for each `ExampleBlock` keeps the markup between its tags and the page level statements that markup needs. A Vite plugin in the same file serves the result as `virtual:playground-examples`. The code sits in a collapsed `UCollapsible`, in a `pre`.
- **Replay and Reset live inside each example.** An example that streams passes `@replay` and `:replaying` to its `ExampleBlock`, and one that takes an answer passes `@reset` and `:reset-disabled`. The block draws the button inside the preview, and the code view adds a plain `UButton` with the block's own expressions, the only lines of the shown code that are not read from the page as written. No page header holds a control. Each handler restarts its own example only. Reset and Replay mount a new component through a counter used as its `key`, and a Questionnaire replay stops as soon as the reader acts.
- **A static example says so.** An example that cannot respond carries a Static badge with the reason.
- **Color mode and color.** The playground keeps the reader's choice under its own key, `nuxt-agent-ui-color-mode`, and sets `ui.colors.neutral` to `neutral`.
- **The conversation is Nuxt UI's.** In the first example of a page the question and the reply are `UChatMessage`: the question with `role="user" side="right" variant="soft"`, as `UChatMessages` renders a user message, and the reply with `role="assistant" side="left" variant="naked"`. On every page the reply is under the trace and shows whole at the moment the example stops playing, see After the browser check.
- **The demo text is ours.** Written on 2026-12-20, one subject per page: Trace a dependency upgrade, Plan a blog moved to a CMS, Queue a CSV export, Task a sitemap, Terminal the checks and build of a Nuxt app, Subagent a nightly digest sent twice, Confirmation a dropped staging database, Sources setting up Nuxt UI, Chain of Thought a slow search, Stack Trace an invoice export that throws, Test Results an inventory module, Questionnaire a release. The README, the Vue playground, the prop docs and the test fixtures use the same subjects.
- **One card example** closes the Terminal, Test Results and Stack Trace pages.

### Forwarding, the color test and the editor setting

- **Forwarding.** Every component built on the line passes the keys of its header line through its own `ui`, under the line's names (`trigger`, `leading`, `leadingIcon`, `chevronIcon`, `label`, `suffix`, `trailingIcon`, `content`, `body`, `actions`), and passes the `actions` slot and `variant`. The rows of a component get the same through one object key per row kind, so `ui.step` stays the root class and `ui.stepLine` holds the keys of that row's line. The keys are passed by one helper, `lineUi` in `src/runtime/utils/lineUi.ts`, and one shared test, `describeForwarding` in `test/forwarding.ts`, runs in every spec. Plan keeps `content` for its own block above the steps. Queue is a list of sections with no header line, so it has `sectionLine` and `itemLine`. This closed item 2 of Deferred.
- **Color test.** `test/rawColors.spec.ts` reads every file under `src/` and fails on a palette class, a `--color-*` palette variable, a hex color or a color function. Every color goes through a Nuxt UI semantic token.
- **README.** The Theme section gives the editor settings of Nuxt UI's Installation page for class completion inside `app.config.ts` theme strings.

### After the browser check

The branch was compared in a browser with the Nuxt UI docs on 2026-12-20. Each finding of that check is recorded here under its number, with what was done.

- **F265, nested rows are indented.** With the flat body of `ChatTool`, the steps of a Plan or a Task, the rows of a Subagent, the suites and tests of Test Results (four levels) and the steps of a chain sat in the same column and the same muted color as their parent, so nothing read as nested. A `UChatTrace` in the body of a line now has `ps-5.5`, the width of the icon (`size-4`) plus the gap (`gap-1.5`), so its rows start under the parent's text. In a card the body's `p-2` equals the trigger's `px-2`, so the same indent lines up there. There is no guide line. A line that sits in a body with no list around it gets the same indent on its root, in the `inline` variant only. A body of text is not indented, as in `ChatTool`, and neither is anything else in a body: the prompt and the result of a Subagent, the message of a stack and a scroll block stay flat. A line provides "in a body" to what is under it and a list resets it (`src/runtime/composables/useTraceVariant.ts`), so each level is indented once, and the class is set on the server as on the client. The theme keys are the `nested` variant of `chatTrace` and of `chatTraceLine`. The reason is readability of structure, an accessibility reason under decision 13. Pinned by `test/components/ChatTrace.spec.ts`.
- **F268, focus after Reset.** Reset disables its own button once the example is back, and the browser then drops focus to the body. `ExampleBlock` now moves focus to the first control of the example that can take it, after the new component has mounted: the line's trigger in a Confirmation, the first option group in a Questionnaire. Replay is left alone, because a Questionnaire replay stops as soon as the reader acts on the form. Pinned by `test/playground.spec.ts`. Corrected after the second browser check: the control is the first one inside the component that was reset, found as the root that is a named group while it waits, and not the first one of the example, which on the Confirmation page was the line above the card.
- **F269, locked options that were not chosen.** They had `opacity-50` of ours. They now have nothing of ours and show Nuxt UI's own disabled state: `opacity-75` on the item of a disabled `URadioGroup` or `UCheckboxGroup` (`radio-group.ts`, `checkbox.ts`) and `disabled:opacity-75` on a `UButton`. A chosen option keeps `opacity-100`, so the answer of a locked question reads at full contrast. Pinned by `test/components/ChatQuestionnaire.spec.ts`.
- **F270, the description of a Confirmation.** It was the first child of the actions row, so a request with a description and no detail had a trigger with no body, and the sentence shared a row with the buttons. As in "With approval flow" of the `ChatTool` docs, where what is asked about is the card body and the actions row holds the buttons alone, the description is now a paragraph in the body of the line, after the detail of the default slot, with `not-first:mt-2 text-pretty` and the body's own size and color. A description alone gives the line a body, so its trigger is a button and the card opens on it, by the rule that actions open the line. It is removed with the answer, as before, and the root still points to it with `aria-describedby`. Pinned by `test/components/ChatConfirmation.spec.ts`.
- **F271, the body of a step of a chain has a height limit.** A step with a long `content` grew without end. Rendering a step with `UChatReasoning` itself was looked at first and does not fit, for these reasons read from `ChatReasoning.vue` 4.13.3: its title is fixed by the locale ("Thinking...", "Thought for 5 seconds"), so the text of a step, "Read the slow query log", could not show, nor its `suffix`. It has no error and no loading state, and a step has both. It cannot be a link, and a step can. It opens and closes by itself with `streaming` inside a chain that already does, so two lines would move at once. And the chain is for tool calls, as the README says: a `reasoning` part is still rendered by `UChatReasoning`, next to the chain. So the step keeps its line and takes what the body of `ChatReasoning` has: `max-h-[200px] overflow-y-auto` on the body, with `pt-2 text-sm text-dimmed whitespace-pre-wrap` already there, and the scroll shadow of `useScrollShadow`. The classes are the theme key `stepBody` of `chatChainOfThought`, with `in-data-[variant=card]:max-h-none` so that a card stays the only scroll area, and `ui.stepBody` or `ui.stepLine.body` changes them. Not taken from `ChatReasoning`: it follows its text to the newest line while it streams, and the content of a step arrives whole.
  - **Where a body has a height limit.** In two places only: the body of a card, `max-h-[200px] overflow-y-auto` from `chat-tool.ts`, and the body of a step of a chain, `stepBody`. Every other inline body has none, as in `ChatTool`, and that includes the bodies that hold lists: a Plan, a Task, a Queue section, a Subagent and Test Results grow with their rows and never scroll. The body of a `UChatTraceLine` calls `useScrollBlock` with the option `whenContainer`, so it counts as scrolling only while its computed `overflow` makes it a scroll container. Only then is it a tab stop with `role="region"` named by the text of the line, by the rule already kept for the other scroll blocks, and only then, outside a card, does it show the scroll shadow, as `ChatReasoning`. A card body shows none, as `ChatTool`. As first built on 2026-12-20 the shadow style was bound to every inline body, and `useScrollShadow` gives a mask to any element whose content measures taller than its box, scroll container or not. That was corrected the same day: the style is bound only while the body scrolls.
  - Pinned by `test/scrollScope.spec.ts`, which also reads every theme for a limit on a body, and by `test/components/ChatChainOfThought.spec.ts`, `test/components/ChatTraceLine.spec.ts` and `test/composables/useScrollBlock.spec.ts`.
- **F273, a Questionnaire that streams in keeps the step view.** While `loading`, every question received so far showed as a disabled stack with no buttons, and the stack then collapsed to "Question 1 of 3" with its buttons, so the height jumped twice. `loading` now renders what the ready form renders: one question under the counter, and the actions row, with every control and every button disabled. The counter reads the questions that have come, "Question 1 of 2", then "of 3", and it appears with the second question, as a form of one question has none. Only answered, skipped and failed show every question, as the record of what was asked. Nothing is emitted while it loads, shortcuts are off, and the `buttons` variant has no actions row in either state unless it is `dismissible`. Pinned by `test/components/ChatQuestionnaire.spec.ts`.
- **F266, one timing for the reply.** On the Sources page the reply streamed in word by word above the sources, and on the Chain of Thought page it showed one step before the example ended, while every other page showed it when its stream ended. Every page now does the same thing: while the first example plays there is no reply, and when it ends, at the moment Replay is enabled again, the reply shows whole, under the trace. Sources streams its sources one every 0.6 seconds and the reply follows them. The chain closes when its steps are done. The Replay of a Confirmation now stays disabled while the approved command runs, until the reply shows. Pinned for the ten pages that have a reply by `test/playground.spec.ts`.
- **F300, a step body scrolled by 3px.** The body of the "Searched the web" step was 56px tall with 59px of content, well under the cap, so it showed a scrollbar and the fade and took Tab focus. The spill is the leading icon of the last row. `ChatTool` puts the icon, an inline block of 16px, in a `leading` box of 16px (`relative size-4 shrink-0`). An inline block sits on a line box with the line height of the text, 20px, on its baseline, so that line box starts at the top of the 16px box and ends about 3px under the 20px row. The overflow is invisible until the row is the last thing in a scroll container, which the step body now is. `leading` is now `relative flex size-4 shrink-0`: the icon is a flex item and makes no line box. This was found by reading the layout, not measured, since the agent has no browser: the numbers fit, 8px of `pt-2` plus two rows of 20px and a gap of 8px is 56, and the check after this build has to confirm it. The same spill is in `ChatTool`, where a row with an icon is the last thing in a card body that scrolls, and is listed under What a port has to settle. Pinned by `test/variant.spec.ts`.
- **F301, the width of the Test Results examples.** They were `max-w-sm`, 384px at most, so a line of error text wrapped in the middle of a place such as `transfers.spec.ts:31:10`. They are now `max-w-xl`, 576px, as the Terminal examples, the other page whose examples hold code. Pinned by `test/playground.spec.ts`.
- **F302, a disabled row.** The disabled Stack Trace row has full opacity, a default cursor and its chevron. That is what `ChatTool` 4.13.3 does, so nothing was changed. Read from `chat-tool.ts`: the trigger has `disabled:cursor-default disabled:hover:text-muted`, and `disabled:hover:text-error` in the error state, with no opacity and no `cursor-not-allowed`. Read from `ChatTool.vue`: `disabled` goes to the collapsible root, which disables the trigger button, and the chevron is rendered whenever there is content, lines 80 and after, with no test of `disabled`. The line has the same classes and the same rule for the chevron. Nuxt UI's general disabled style, `opacity-75` with `cursor-not-allowed`, is that of form controls and buttons and is not used here, because `ChatTool` sets its own. Pinned by "looks disabled as the trigger of ChatTool does" in `test/components/ChatTraceLine.spec.ts`, which compares the disabled classes with `#build/ui/chat-tool`.
- **F303, the text of the steps of a Task is in one column.** A done step with no `icon` of its own had none, and a running step had none either, while a failed step had the error icon, so in one list some text started 22px before the rest. Every step now has an icon, by the rule the chain already had: a done step shows its own `icon`, or else the task's, which is `icons.success` by default. A running step shows the loading icon with the shimmer, and a failed step the error icon. Pinned by `test/components/ChatTask.spec.ts`.
- **F304, the command of a Confirmation is monospace.** The detail of the playground example and of the README example was a `span`, so it took the sans serif of the body. "With approval flow" of the `ChatTool` docs writes the command as a `pre` in the default slot, and a `pre` is monospace by the base styles. Both examples now do the same. The component is unchanged: the default slot is the caller's, as in `ChatTool`, and its theme gives the body no font. Pinned by `test/playground.spec.ts`.
- **F307, the color scheme of the playground page.** In dark mode `html` computed `color-scheme: normal`, so the scrollbar of the page was light on a dark page. Read from the generated `ui.css` of Nuxt UI 4.13.3: `scheme-light dark:scheme-dark` is applied to `body`, and the scrollbar of the page takes its scheme from `html`. Read from `src/templates.ts` of the v4 branch of Nuxt UI: the rule has moved to `html`, as `html { @apply scheme-light dark:scheme-dark; }` in `@layer base`, which is why the docs site computes `dark`. The playground's `main.css` now has that same rule. It is not in the package: the color scheme of the page is the app's and Nuxt UI's to set. Remove it once the installed Nuxt UI sets it on `html`. Pinned by `test/playground.spec.ts`.
- **F309, `disabled` reaches the lines a component renders inside itself.** In the "Disabled" example of the Stack Trace the group "4 frames outside the app" still opened: `disabled` went to the outer line only. Every component that renders lines of its own was read for the same gap, and `disabled` now goes to each of those lines that opens: the group of frames outside the app of a Stack Trace, the steps of a Chain of Thought, the steps of a Plan (they open with the `step` slot), the rows of a Subagent given as `items`, and the suites and the tests of Test Results. A row of a Subagent that sets `disabled` itself keeps it. What was read and left: the steps of a Task and the items of Sources never open, a Terminal and a Confirmation have no inner line, and a Queue has no `disabled` prop, as its root is a list and not a line. What `disabled` does not reach, and why: a link stays a link, because an anchor has no disabled state, as a link in the body of a disabled `ChatTool`; and a line the caller composes in a slot is the caller's to disable, the rule already held for markup in the `actions` slot. The prop is passed down line by line and not provided to every descendant, so that rule holds. Pinned by `test/disabledScope.spec.ts`.

Closed with no change:

- **F263, the pointer cursor on a row that is a link.** A row with `to` is an anchor, and the pointer on an anchor is the default of the browser and of Nuxt UI's `ULink`. The trigger of a row that opens has no `cursor-pointer`, as `ChatTool` has none. Nothing here sets a cursor.
- **F264, a row that cannot open is a `span`.** `ChatTool` renders a disabled button there. Kept, for accessibility: a disabled button announces a control that does nothing and puts it in the list of controls. See Kept differences.
- **F267, the shortcut keys of a Questionnaire work only with focus inside it.** By design: the keys are handled on the root, so a letter typed in the prompt field or anywhere else on the page is not taken as an answer. See Questionnaire above.
- **F272.** Not a finding about this repository: the check was given a wrong address for the page to compare with.
- **The error block of a failed test starts at the edge of its test row, not under its text.** That is the rule of F265: only a list or a line in a body is indented, and anything else in a body stays flat, as the body of `ChatTool`. The error block is a box of text, so it is flat.
- **F308, the name of the color mode button before hydration.** The HTML from the server names the button "Switch to dark mode" while dark mode is on, and the name is right once the page has hydrated. The playground has no button of its own: its header already holds `UColorModeButton`, with no props. Read from `ColorModeButton.vue` 4.13.3: the name is `isDark ? switchToLight : switchToDark`, and `isDark` is `mounted.value && colorMode.value === 'dark'`, so the server always writes the name for light mode. The same file in the v4 branch says why: "The resolved color mode is only known on the client, so the label matches the server until mounted." The mode is kept in the browser's storage, which the server cannot read. So this is Nuxt UI's own behavior and is left as it is. It has nothing to do with F307: the button sets a class on `html` and no color scheme. `test/playground.spec.ts` pins that the playground uses the button of Nuxt UI and nothing of its own.
- **F305, no focus ring after a click with the mouse.** A trigger that is clicked takes focus and shows no ring, and shows it when focus comes from the keyboard. That is the browser's `:focus-visible` rule, and the rings here are `focus-visible:` classes, as in Nuxt UI. Nothing here decides it.
- **F306, Reset where the trigger cannot take focus.** When the line of the component that was reset is a `span`, or its trigger is disabled, Reset puts focus on the first control inside that component that can take it, such as the Approve button. That is the rule of F268 as it was written: the first control inside the component, not its trigger as such.

### What was reversed

Each entry is something this repository once did and no longer does, with what it does now.

| Was | Is | Why |
| --- | --- | --- |
| Decision 12, and the rule that the components follow another library's pages by default | Decision 13: Nuxt UI is the source of truth | The goal is adoption by Nuxt UI. |
| A right chevron turning 90 degrees, mirrored in a right to left page | `ChatTool`'s down chevron turning 180 | Decision 6 stands as first written. |
| `gap-2`, and `-ms-1` on an icon after the title | `gap-1.5`, no negative margin | `chat-tool.ts`. |
| A trigger of `w-fit` with `cursor-pointer` and `text-start` | `w-full`, neither class | `chat-tool.ts`. |
| A body with an indent and a start border | The flat body | `chat-tool.ts`. A nested list got an indent back on 2026-12-20, with no border, see After the browser check. |
| The suffix as a sibling of the label, so that it survived truncation | The suffix inside the label | `ChatTool.vue`. The fix belongs upstream. |
| `variant` on hold | Built, on the line, the list and the components | Decision 11. |
| Scroll blocks as filled boxes with no border, `rounded-lg p-3`, 12px text, `wrap-anywhere`, a thin scrollbar and a limit of 256px | `ProsePre`'s border, radius, padding, text size and wrapping, a limit of 200px | The `ProsePre` theme and the card body of `ChatTool`. |
| Terminal output that scrolled sideways | It wraps | `ProsePre` wraps. |
| A waiting Confirmation drawn with an outline around a two column grid, a medium weight title, Deny first as an outline button at `size="sm"` | The `card` variant, the line's own title, Approve first, Deny `neutral` `soft`, `size="xs"` | "With approval flow" in the `ChatTool` docs. |
| Questionnaire options with padding, a gap and an error border of ours, and one class per app color for the chosen button | The `card` variant of the groups as it is | `radio-group.ts`. |
| A question title at `text-base` in `text-highlighted` | The group's legend | `radio-group.ts`. |
| A required message in a paragraph of ours with `role="alert"` | `UFormField` | `FormField.vue`. |
| A shortcut badge as a styled `kbd` of ours | `UKbd` | `kbd.ts`. |
| The `buttons` variant drawn as option boxes | Plain `UButton`s, `neutral` `outline`, the chosen one `solid` | Decision 2 of Batch 2 stands as first written. |
| Skip and Previous as `outline`, the main action last | `neutral` `soft`, the main action first of its group | The Nuxt UI docs. |
| Every question shown at once, and "Other" as an option that reveals its input | One question at a time, the input always shown | Kept from the branch: Nuxt UI has no opinion, and a long form in a chat pushes the reply away. |
| Subagent badges as pills with `py-0.5` | `UBadge` at its default shape | `badge.ts`. |
| The Plan description at 15px | `text-sm` | The body of `ChatTool`. |
| Queue with both sections open | `['todo']` | Decision 1 of Batch 1 stands as first written. |
| A stack frame reading its name and place as one text in one color | The name, with the place as the dimmed suffix | The suffix of `ChatTool`. |
| A source row as one text with the host after a divider | The host as the dimmed suffix | The suffix of `ChatTool`. |
| The `theme.colors` option | Removed | No theme writes per-color classes. |
| A docs page with an article structure of its own | The Nuxt UI component page | Decision 13. See Docs page format. |
| Playground text, README examples and test fixtures taken from elsewhere, with the question and reply as plain paragraphs | Text of our own, `UChatMessage` for the question and the reply | Nothing copied remains. |
| Default labels `'{count} to do'`, `'{count} completed'`, `'Failed: {error}'`, `'{count} framework frame'` | See The other components | Written in our own words. |
| A credit in the README, a second name in its disclaimer, and a third party notice in LICENSE (decision 9) | Removed. The README still says the project is unofficial and not affiliated with Nuxt or NuxtLabs | Nothing copied remains, so there is nothing to credit. |
| Playground pages as a grid in a forced light and a forced dark panel | One preview per example that follows the color mode | The Nuxt UI docs format. |
| Deferred, item 2: `ui` not forwarded to the line | Closed, for every component | See Forwarding. |

### Kept differences from Nuxt UI, each with its reason

By decision 13 a difference needs a reason, accessibility or security. An addition that Nuxt UI has no counterpart for is listed after them.

**Differences in what a shared part does.**

| Difference | Reason |
| --- | --- |
| A list or a line in the body of a line is indented by `ps-5.5`. The body of `ChatTool` has no indent. | Accessibility, readability of structure: without it a child row sits in the same column and color as its parent, and up to four levels read as one flat list. A body of text stays flat. |
| `leading` has `flex`, which `ChatTool` lacks. | Accessibility: without it the icon's line box spills 3px under its row, and a body that scrolls became a scroll area, with a tab stop, for content that fits. See F300. |
| A row with nothing to open and no `to` is a `span`, where `ChatTool` renders a disabled button. | Accessibility: text that does nothing is not announced as an unavailable button and is not in the list of controls. |
| `statusLabel`, a visually hidden status after the text of a Plan step, a todo and a test. | Accessibility: the status is otherwise carried by an icon and a color alone. |
| `externalLabel`, visually hidden text on a link that opens a new tab. | Accessibility: the reader is told before the context changes. |
| `dir="auto"` on the text and on the suffix of a line. | Accessibility: in a right to left page a left to right suffix such as "4 of 4 done" was reordered to "of 4 done 4". Each span takes the direction of its own text. |
| A line that its actions opened closes again when the actions go, unless the reader toggled it. In `ChatTool` it stays open. | Accessibility: an answered line then reads the same right after the answer as on a fresh load, and nothing moves once the reader has toggled it. |
| The reader's toggle wins for the life of a Task, Terminal or chain. `ChatReasoning` forgets it at the next run. | Accessibility: content that the reader opened or closed does not move again without them. |
| Work that ends in failure opens the line and keeps it open. `ChatReasoning` has no error state and always closes. | Accessibility: the failure is not hidden behind a closed line that only color marks. |
| When an answer removes a focused button of a Confirmation or locks a Questionnaire, focus moves to the line's trigger or to the root. | Accessibility: the keyboard reader's place in the page is not lost. |
| A scroll block is a tab stop with `role="region"` and a name, only while it scrolls. | Accessibility: a keyboard reader can reach and scroll it, and a block that fits adds no tab stop. |
| A locked Questionnaire keeps each chosen option at full contrast, `opacity-100`, while the options that were not chosen have Nuxt UI's disabled opacity, `opacity-75`. A disabled group of Nuxt UI dims every option alike. | Accessibility: the answer is what a locked question is read for, and it must stay readable. |
| No live region on the required message of a Questionnaire, where a message of ours had `role="alert"`. | Not a difference from Nuxt UI but the lack of one: `UFormField` has none, and `aria-describedby` with the focus move carries the message. |
| `UChatSources` links only `http:` and `https:` addresses and relative ones that start with `/`, `./`, `../`, `?` or `#`. | Security: the list comes from the model and its tools, and a `javascript:` address must not become a link. |
| The stack parser reads a frame with no regular expression, skips a line over 2000 characters and reads at most 1000 frames. | Security: the stack is model and tool text read while rendering, on the server too, and a hostile line must not stall it. |
| The README sends a stack to the client in development only. | Security: a stack shows file paths of the server. |
| The root of a Questionnaire is a `div` with `role="group"`, not a `form`. | Accessibility: a named form is a landmark, and a chat would gain one for every question ever asked. |

**Additions, with no counterpart in Nuxt UI.**

| Addition | What it is for |
| --- | --- |
| `to`, `target` and `externalIcon` on the line | A row that is a link: a source, a file, a frame. |
| `pending` on the line | Work that has not started. Plan steps need it. |
| `suffixTitle` on the line | The whole form of a suffix that was shortened, for `UChatStackTrace` alone. |
| `variant` on `UChatTrace` | One prop for every line of a list. |
| `data-variant` on the root of a line | Internal, see above. |
| `description` on `UChatConfirmation` | The reason an approval is asked for. |
| `useAutoOpen`, `useScrollBlock`, `fillLabel` with two forms | Internal. See the batches. |

Settings of an app's theme are not differences: the font, the neutral tint, the radius and the `primary` color all come from the app.

### What a port has to settle

- **The suffix and truncation.** Proposed for `ChatTool`: let the suffix survive a truncated label. The line takes it when `ChatTool` does.
- **The leading box.** Proposed for `ChatTool`: `flex` on `leading`, so that an icon does not spill under its row. See F300.
- **The props this line adds:** `pending`, `statusLabel`, `suffixTitle`, the link props, and `variant` on the list.
- **`data-variant`.** Replace it with whatever `ChatTool` offers for a block that must know it is inside a card.
- **Locale keys.** Every label prop has a key under Locale keys and in the tables of each batch. The defaults in those tables are the current ones.

## Vue without Nuxt

Read from the `@nuxt/ui` 4.13.3 package installed here (`dist/unplugin.mjs`, `dist/vite.mjs`, `dist/shared/`, `dist/runtime/vue/`) and from the nuxt/ui repository at tag `v4.13.3` (`src/plugins/*.ts`, `src/templates.ts`, `build.config.ts`, `vitest.config.ts`, `playgrounds/vue`). The plugin below is built: `src/vite.ts`, exported as `nuxt-agent-ui/vite`.

### How Nuxt UI does it

`@nuxt/ui/vite` is `NuxtUIPlugin.vite`, an unplugin made of eight plugins. The ones that matter to us:

| Job | How Nuxt UI 4.13.3 does it |
| --- | --- |
| Theme templates | `src/templates.ts` exports `getTemplates(options, uiConfig, nuxt?, resolve?, vue?)`, which returns a list of `{ filename, write, getContents }` and touches no Nuxt API when `nuxt` is undefined. The Nuxt module passes the list to `addTemplate`. The Vite plugin (`nuxt:ui:templates`) writes the same list to `<root>/node_modules/.nuxt-ui/` in its `config` hook, skipping files whose contents did not change. |
| `#build/ui` | The `config` hook returns one `resolve.alias` entry per written file (`#build/ui/button.ts`, `#build/ui.css`, ...), each an absolute path. A `resolveId` hook maps the extensionless import (`#build/ui/button`) to a virtual module that returns the same contents. |
| Tailwind | The plugin adds `@tailwindcss/vite` itself. `@import "@nuxt/ui"` loads `dist/runtime/index.css`, which imports `#build/ui.css` through the alias. That file holds `@source "./ui";`, so Tailwind scans the written theme files. |
| Components | `unplugin-vue-components` with one resolver built from a glob of `dist/runtime/components`, named `<prefix><FileName>`. A second internal plugin (`nuxt:ui:components`) swaps `Icon.vue` and `Link.vue` for the Vue versions in `runtime/vue/`, for any import matching `@nuxt/ui/components/<Name>.vue`. The plugin throws if a second `unplugin-vue-components` instance is in the Vite config. |
| `#imports` | Resolved for every importer to `runtime/vue/stubs/<router mode>.js`, which exports `useAppConfig`, `useHead`, `useRoute`, `useColorMode` and stubs for the rest. |
| App config | There is no `app.config.ts`. The `ui` plugin option is merged over the defaults (`getDefaultConfig`) and served as JSON from the virtual module `#build/app.config`. `useAppConfig()` wraps it in `reactive()`. |
| Icons | `appConfig.ui.icons` is the same object. A virtual module, `virtual:nuxt-ui-icons`, bundles the icons named in it from the installed `@iconify-json/*` collections. `Icon.vue` renders through `@iconify/vue`, which fetches from the Iconify API any icon that is not bundled. |
| App plugin | `@nuxt/ui/vue-plugin` is a virtual module. `app.use(ui)` installs head, router, icons and color mode. |
| Pre-bundling | `optimizeDeps.exclude: ['@nuxt/ui']`, so its `.vue` files go through the Vite pipeline and the aliases above apply. `test.server.deps.inline` does the same for Vitest. |
| Build | `build.config.ts` adds the unbuild entries `./src/unplugin` and `./src/vite` next to the module build, and package.json exports them as `./unplugin` and `./vite`. |

Its Vue playground is `playgrounds/vue`: `vite.config.ts` with `vue()` and `ui({...})`, `src/main.ts` with `app.use(router)` and `app.use(ui)`, `main.css` with the two imports, and tsconfig `paths` for `#build/ui/*` and `#imports`. Its tests add a second Vitest project, `vue`, that runs the same component specs under happy-dom with `vue()` and `ui({ dts: false })`, maps `@nuxt/test-utils/runtime` to a local `mountSuspended`, and stores snapshots as `<Name>-vue.spec.ts.snap`.

### What already works for our components

Our components import only public paths, and Nuxt UI's plugin resolves each of them for any importer, not only for its own files:

- `#imports` (for `useAppConfig`) resolves to the Nuxt UI stub.
- `@nuxt/ui/components/Icon.vue` and `Link.vue` match the override pattern, so we get the Vue versions.
- `@nuxt/ui/utils/tv` and `@nuxt/ui/composables/useComponentProps` read `#build/app.config`, which the Nuxt UI plugin serves.

What is missing is `#build/agent-ui/<name>`, `#build/agent-ui.css`, component registration and our icon keys, the ones listed under Icon keys. That is the whole job of our plugin.

### Our plugin: `nuxt-agent-ui/vite`

A plain Vite plugin, used next to `@nuxt/ui/vite`, never instead of it.

- **Templates.** Written to `<root>/node_modules/.nuxt-agent-ui/` in the `config` hook, with the same skip when unchanged. Aliases for `#build/agent-ui.css`, `#build/agent-ui/index.ts` and each theme file, and a `resolveId` for the extensionless `#build/agent-ui/<name>`. `index.css` stays `@import "#build/agent-ui.css";` and works unchanged in both setups.
- **Pre-bundling.** `optimizeDeps.exclude: ['nuxt-agent-ui']` and `test.server.deps.inline: ['nuxt-agent-ui']`.
- **Components.** We cannot add a second `unplugin-vue-components`, so we export a resolver and the consumer hands it to Nuxt UI through `components.resolvers`. Nuxt UI merges its options with defu, which concatenates arrays, so ours is added and theirs is kept.
- **Icons.** `plan`, `stepRunning` and `stepPending` must be in Nuxt UI's `ui.icons` option, because that one object feeds both `#build/app.config` and the icon bundle. Our plugin cannot reach it from outside.
- **One helper for both.** `withAgentUi(uiOptions, agentOptions)` returns the Nuxt UI options with our resolver appended and our icons added under the consumer's own (theirs win, as in the Nuxt module). The consumer wraps the options they already pass to `ui()`.
- **Options.** `prefix` (default `U`), read by `withAgentUi`, and `theme.transitions` (default `true`) and `root`, read by the plugin. Both functions accept the same options object.
- **Types.** `withAgentUi` takes `NuxtUIOptionsWithAgentUi`: Nuxt UI's options with `TVConfig` of our themes and our icon keys added to `ui`. The types are built from `src/theme`, so `ui.chatTrace` in `vite.config.ts` needs no declaration file from the consumer.

Options considered for registration and icons, and why each loses to the helper:

1. Do nothing: the consumer imports each component by path and adds six icon keys by hand. No build work, but the tags are not auto-imported and a missed icon key renders an empty icon.
2. Our plugin reaches into the resolved Vite config and edits Nuxt UI's `unplugin-vue-components` instance and its app config virtual module. One line for the consumer, but it depends on Nuxt UI internals that are not public and the icon bundle would still miss our icons.
3. One wrapper, `agentUi(uiOptions)`, that calls `@nuxt/ui/vite` itself and returns both plugins. Cannot go out of sync, but it hides Nuxt UI's plugin, which is not "next to", and breaks when the consumer already has `ui()` in their config.
4. Components fall back to an icon name in code when the key is missing. Breaks the rule in Icon keys that no component names an icon.

### What is shared, what is not

| Code | Nuxt module | Vite plugin |
| --- | --- | --- |
| `src/theme/*` | shared | shared |
| `src/icons.ts` | shared | shared |
| `src/templates.ts` `getThemeContents` | shared | shared |
| `src/templates.ts` `getTemplates(options)` (new): the theme files, `agent-ui/index.ts`, `agent-ui.css`, as a plain list | shared, passed to `addTemplate` by `addTemplates` | shared, written to disk by the plugin |
| `types/agent-ui.d.ts` (the `#build/ui` augmentation) | in the list, registered with `addTypeTemplate` | in the list, skipped (not `write: true`), as Nuxt UI skips its own |
| `src/runtime/components/*` | `addComponentsDir` | resolver, same files |
| Merging icons into app config | mutates `nuxt.options.appConfig.ui.icons` | `withAgentUi` |
| Reading `theme.transitions` | from `nuxt.options.ui` | from our plugin option |

`src/templates.ts` keeps importing `@nuxt/kit` for `addTemplates`, as upstream's does. `@nuxt/kit` is already a dependency and Nuxt UI's Vite plugin loads it too. New files: `src/vite.ts` (plugin, `withAgentUi` and `AgentUIResolver`) and `build.config.ts` with the `./src/vite` entry, which `@nuxt/module-builder` builds to `dist/vite.mjs` next to the module. `vite` and `unbuild` are dev dependencies for their types.

### What the consumer writes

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
        colors: { primary: 'green', neutral: 'slate' }
      }
    })),
    agentUi()
  ]
})
```

```ts
// src/main.ts
import './assets/css/main.css'
import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import ui from '@nuxt/ui/vue-plugin'
import App from './App.vue'

const app = createApp(App)

app.use(createRouter({ routes: [], history: createWebHistory() }))
app.use(ui)
app.mount('#app')
```

```css
/* src/assets/css/main.css */
@import "tailwindcss";
@import "@nuxt/ui";
@import "nuxt-agent-ui";
```

`main.ts` is Nuxt UI's own and has no line of ours: we add no Vue plugin, because the components need nothing installed on the app. `index.html` wraps the app in `<div id="app" class="isolate">`, as Nuxt UI asks.

### Tests and playground

- `playground-vue`: a Vite app in the workspace with the three files above and one page showing `UChatTrace` and `UChatPlan`. `just check` builds and typechecks it in `build-vue`, after the package build, so it runs against `dist` as a consumer would. Typechecking it against the stubbed build fails, because the stub points at `src` and the Vue stub of `useAppConfig` is typed differently.
- A second Vitest project, `vue`, following upstream: happy-dom, `vue()`, `ui(withAgentUi({ dts: false }))`, `agentUi()`, `test/vue/mount.ts` in place of `@nuxt/test-utils/runtime`, and the same component specs with `-vue` snapshots. `test/vue/vite.spec.ts` covers the plugin, the resolver and `withAgentUi`, and `test/vue/app.spec.ts` mounts `test/fixtures/vue/App.vue`, which uses the tags with no imports.
- Specs read an icon through `iconName()` in `test/component-render.ts`, which returns the `name` given to `UIcon`. The markup differs: Nuxt renders a class per icon, Vue an inline svg with no name in it.

### Answers from building it

1. **Types of `ui` in `vite.config.ts`.** Typed by `withAgentUi` itself. Our keys are checked whenever Nuxt UI's are, which needs `"moduleResolution": "bundler"` and a `#build/ui` path in `tsconfig.node.json`. Under the `nodenext` resolution that `create-vite` generates, Nuxt UI's `ui` option is `any` and so is ours.
2. **Consumer tsconfig.** `components.d.ts` must be in `include` or the tags are not checked at all. The `#build/agent-ui/*` path is needed for the keys of the `ui` prop to be checked. `@nuxt/schema` resolved from the tarball install under pnpm.
3. **Tailwind and the written files.** Works. A class only our theme uses is in the built CSS of `playground-vue` and of a fresh app.
4. **`@nuxt/module-builder` and `build.config.ts`.** Works. The entry lands in `dist/vite.mjs` with `dist/vite.d.mts`, and `./runtime/components` resolves in both the stub and the real build.
5. **Router.** Tested from a tarball in a fresh `create-vite` app both ways: with `vue-router` and Nuxt UI's default mode, and with `router: false` and no `vue-router` installed. The README documents both.
6. **Not built.** `nuxt-agent-ui/unplugin`, component detection (`experimental.componentDetection`), and the theme options listed under Deferred 3 and 4.

## Theme reload in dev

Nuxt UI 4.13.3 does this in `src/templates.ts` behind `process.argv.includes('--uiDev')`, which its `dev` scripts pass and its `build.config.ts` replaces with `false`. With the flag, a theme template is not the inlined JSON but an import of the theme source file, evaluated in the app, so Vite's module graph reaches `src/theme/*.ts` and an edit is a normal HMR update. It is a tool for working on the library. A published build has no such path, and Nuxt UI has no test for it.

We do the same with our own flag, `--agentUiDev`, so that Nuxt UI's flag and ours never switch each other on:

- `getTemplates` reads the flag. With it, `agent-ui/<name>.ts` imports `src/theme/<name>` and exports the evaluated theme, typed by the inlined JSON, which is kept in the file for its type.
- `agent-ui.css` gains a second `@source` line for `src/theme`, so a class added while the server runs is generated. The inlined JSON only holds the classes from startup.
- Both the Nuxt module and the Vite plugin get this from the shared `getTemplates`. `pnpm dev` and `pnpm dev:vue` pass the flag. Vite rejects unknown options, so there it goes after `--`.
- `build.config.ts` replaces the check with `false`, and `dist` has no trace of it.

Checked by hand on 2026-12-19 in both setups: with the dev server running, changing `gap-2` to `gap-7` in `src/theme/chat-trace.ts` sent an HMR update for `ChatTrace.vue` and the CSS, the served CSS gained `gap-7`, and in Nuxt the server rendered page carried the new class with no restart.

## Nuxt UI v5

Read on 2026-12-19. Nothing in this repository changes for it yet: this section records what a port would touch.

Sources:

- Discussion [nuxt/ui#7534](https://github.com/nuxt/ui/discussions/7534), "Reka UI or UI SDK for Nuxt UI v5?", opened 2026-12-01 by the maintainer.
- Draft PR [nuxt/ui#7621](https://github.com/nuxt/ui/pull/7621), "feat(components)!: build on UI SDK", branch `v5-ui-sdk` into `v5`, opened 2026-12-15. Read at commit 65281e8.
- The preview docs page for ChatTool, `https://ui-git-v5-ui-sdk-nuxt-js.vercel.app/docs/components/chat-tool`.
- `src/runtime/components/ChatTool.vue` on the branches `v5-ui-sdk` (65281e8) and `v5` (1af2ed8), and the theme `src/runtime/theme/chat-tool.ts` on `v5-ui-sdk`.

### Where the decision stands

It is a proposal, not a decision. The discussion opens with "Nothing is decided yet", and the PR calls itself "a draft for discussion, not a decision". On 2026-12-16 the maintainer proposed a compromise in the discussion: v4 stays on Reka UI and keeps being maintained, with Reka UI v3 landing in a minor, and v5 moves to UI SDK together with the other breaking changes on the roadmap, with a codemod (`npx @nuxt/ui migrate`). He added the same day that going back to Reka UI is still possible if the alphas do not work out. UI SDK is `@ui-sdk/core` and `@ui-sdk/vue`, at `0.1.0-beta.25` on the PR branch.

What this means here: this module targets Nuxt UI 4 and Reka UI, and under the proposal that target stays supported. A v5 version would be a port of `UChatTraceLine`, since every other component is built on it.

### ChatTool on the v5 preview

Compared with `ChatTool` 4.13.3, whose props `UChatTraceLine` uses:

- **Unchanged props:** `text`, `suffix`, `icon`, `loading`, `loadingIcon`, `error`, `errorIcon`, `streaming`, `variant`, `chevron`, `chevronIcon`, `shimmer`, `actions`, `open`, `defaultOpen`, `disabled`, `ui`.
- **`unmountOnHide` is gone.** Two props replace it. `hiddenUntilFound` (default `true`) keeps the closed panel in the page as `hidden="until-found"`, so the browser's find in page matches its text and opens it. `keepMounted` (default `false`) keeps the closed panel in the page with `display: none`, and only matters with `hiddenUntilFound` false. With both false the closed panel is unmounted. So the v4 default, mounted while closed, becomes mounted and findable, and `unmountOnHide: true` becomes `hiddenUntilFound: false`.
- **New props:** `controller`, an object from `createCollapsibleController()` with `isOpen`, `setOpen`, `open`, `close`, `toggle` and `focus`, also exposed on the template ref; and `debug`, which logs every state change with its reason in development.
- **`disabled`** stops the trigger from opening or closing the panel, and the trigger stays focusable. In v4, and here, a disabled trigger is a `button` with the `disabled` attribute, which is not focusable.
- **New emits:** `openChange(open, details)`, before `update:open`, with `details.reason` and `details.cancel()`, and `openChangeComplete(open)` after the animation. `update:open` is unchanged.
- **Theme key `content` is renamed `panel`.** Its classes change with it: `h-(--collapsible-panel-height) overflow-y-clip transition-[height] ... data-starting-style:h-0 data-ending-style:h-0`, a height transition measured by UI SDK, in place of the `collapsible-down` and `collapsible-up` keyframes on `data-[state=...]`. The other keys keep their names.
- **State attributes.** No `data-state` anywhere in the theme. Open is `data-open` (`group-data-open:rotate-180`), and disabled is `data-disabled` (`data-disabled:cursor-default`) where v4 uses the `disabled:` variant.
- **Markup.** The trigger is always UI SDK's `CollapsibleTrigger`, disabled when there is no default slot. `data-slot` values are prefixed with the component name (`chat-tool-label`, `chat-tool-body`); that prefix is already on the `v5` branch, before UI SDK.

### The suffix truncation bug

Not fixed. On both `v5-ui-sdk` (65281e8) and `v5` (1af2ed8) the `suffix` span is still a child of the `label` span in `ChatTool.vue`, and `label` is still `truncate` in the theme (`suffix` is `text-faint ms-1`), exactly as in 4.13.3. A long `text` still pushes the suffix past the ellipsis. Since 2026-12-19 our line has the same layout and the same bug, and the fix is still worth proposing upstream.

### What a v5 port would touch in this repository

**The Reka UI Collapsible, in one file.** `src/runtime/components/ChatTraceLine.vue` imports `CollapsibleRoot`, `CollapsibleTrigger`, `CollapsibleContent` and `Primitive` from `reka-ui`, and takes its open state props from `CollapsibleRootProps`. A port swaps these for `Collapsible`, `CollapsibleTrigger` and `CollapsiblePanel` from `@ui-sdk/vue/collapsible`. Three things in that file do not map one to one:

- The trigger is a `Primitive` that becomes a `CollapsibleTrigger`, a `ULink` or a plain `span` depending on whether the line has content or `to`. In v5 ChatTool the trigger is always a `CollapsibleTrigger`. The link and plain line cases need their own answer.
- The slot prop `open` comes from `v-slot="{ open }"` on the root. In v5 it is `state.open`.
- A line with no content renders no `CollapsibleContent` at all (`v-if="hasContent()"`). v5 ChatTool always renders the panel.

**Other `reka-ui` imports.** `Primitive` in `ChatTrace.vue` for the `as` prop, and `useEmitAsProps` in `ChatPlan.vue`, `ChatSubagent.vue`, `ChatTask.vue` and `ChatTerminal.vue` (Nuxt UI's branch has its own `useForwardProps`). The `reka-ui` peer dependency pinned to `2.11.0` in `package.json`, with its paragraph in the README, would be replaced by the UI SDK packages.

**The `content` theme keys.**

- `content` in `src/theme/chat-trace-line.ts`, with `data-slot="content"` and `ui.content` in `ChatTraceLine.vue`, becomes `panel`. This is the collapsible itself, the same element as ChatTool's.
- `content` in `src/theme/chat-plan.ts` and `ChatPlan.vue` is a different thing, the text above the steps, with a prop and a slot of the same name. It does not have to change, and after the rename its `data-slot` no longer repeats the line's.
- `ui.content` overrides in an app's `app.config.ts` under `chatTraceLine` break with the rename. The README theme example uses `chatPlan.content`, which is the Plan key.
- Tests select `[data-slot="content"]` once in `ChatTraceLine.spec.ts` and once in `ChatTask.spec.ts` (for `aria-controls`).

**`unmountOnHide`.** A prop on all six collapsible components: declared in `ChatTraceLine.vue` and passed through by `ChatPlan`, `ChatQueue`, `ChatSubagent`, `ChatTask` and `ChatTerminal`. It becomes `hiddenUntilFound` and `keepMounted` on each. The tests that cover it are in the Queue, Subagent, Task and Terminal specs, the prop tables in this document name it, and the README does not mention it. Two behaviors depend on the closed body staying mounted and need a second look: the Terminal's follow output, which reads the scroll position of the `pre`, and `hidden="until-found"` opening a line by itself, which is one more automatic change next to `useAutoOpen` and the reader's toggle.

**`data-state` selectors.**

- Themes: only `src/theme/chat-trace-line.ts`. `group-data-[state=open]:` four times, for the chevron rotation (`chevronIcon`, `trailingIcon`) and the icon swap (`leadingIcon` and `chevronIcon` under `alone: false`), all of which become `group-data-open:`. `data-[state=open]:` and `data-[state=closed]:` three times on `content`, for the two animations and `overflow-hidden`, replaced by the `panel` height transition. No other theme file has a state selector.
- The keyframes `collapsible-down` and `collapsible-up` those classes name come from Nuxt UI's `keyframes.css` and read `--reka-collapsible-content-height`. They go with them.
- `disabled:cursor-default` and `disabled:hover:text-*` on the trigger become `data-disabled:` variants, since the v5 trigger is not natively disabled.
- Tests read the `data-state` attribute of the root to know whether a line is open: 22 times across `ChatPlan.spec.ts` (4), `ChatQueue.spec.ts` (10), `ChatTraceLine.spec.ts` (5), `ChatSubagent.spec.ts`, `ChatTask.spec.ts` and `ChatTerminal.spec.ts` (1 each, in a `state()` helper that most of their tests call). All of them would read `data-open` or the trigger's `aria-expanded`.
- Every snapshot of a collapsible line contains `data-state`: the Plan, Queue, Subagent, Task, Terminal, Trace and TraceLine snapshot files of both test projects, and `test/vue/__snapshots__/app-vue.spec.ts.snap`. They are regenerated, not edited.
- `data-slot` values would also gain a component prefix if we follow v5 (`trigger` to `chat-trace-line-trigger`), which touches nearly every selector in the specs. That is a v5 convention, separate from UI SDK.

**Disabled.** Three tests assert the `disabled` attribute on the trigger (Subagent, Task, Terminal specs). In v5 the trigger stays focusable and carries `data-disabled`.

**Not touched.** `useAutoOpen` only sets `open` and listens to `update:open`, which both survive. The label helper, the icons, the templates, the Vite plugin and the theme reload do not depend on Reka UI. The Vite plugin wraps `@nuxt/ui/vite`, whose v5 shape was not read.

## Decisions (2026-12-19)

1. **app.config key.** `ui.chatTrace`, `ui.chatTraceLine` and `ui.chatPlan`. The type augmentation works: the playground typecheck accepts valid slots and rejects unknown slots and wrong value types. No `agentUi` fallback key is needed.
2. **Tailwind scanning.** One extra `@import "nuxt-agent-ui";` line, documented in the README install section and verified in the playground.
3. **Component names.** Chat family naming, as Nuxt UI does for `ChatTool` and `ChatReasoning`: `UChatTrace`, `UChatTraceLine`, `UChatPlan`, with app.config keys `chatTrace`, `chatTraceLine`, `chatPlan`. The `agentUi.prefix` option renames the tags.
4. **State API.** `ChatTool`'s booleans (`loading`, `error`, `streaming`) plus our `pending`, replacing the earlier single `status` prop.
5. **reka-ui.** A peer dependency pinned to the exact version `@nuxt/ui` declares (`2.11.0` for 4.13.x), so one copy resolves. Bump it together with the Nuxt UI peer range.
6. **Chevron and gap.** We follow `ChatTool` (Nuxt UI 4.13.3 theme): `icons.chevronDown` rotating 180 when open, `gap-1.5` between icon and title, and a `chevron: 'leading' | 'trailing'` prop. Changed on `feat/parity` on 2026-12-19 to a right chevron with `gap-2`, and restored the same day by decision 13: it stands as first written.
7. **i18n.** Visible and announced strings are props with English defaults (`externalLabel`, `progressLabel`), because `useLocale` messages cannot be extended from outside Nuxt UI. See Locale keys for what adoption needs.
8. **Vue without Nuxt.** Supported through the `nuxt-agent-ui/vite` plugin, used next to `@nuxt/ui/vite`. See Vue without Nuxt. This replaces the earlier decision that it was out of scope.
9. **License.** MIT, Copyright (c) 2026 tekjava. The third party notice the file once carried was removed on 2026-12-20, once nothing copied remained.
10. **Docs page format.** A docs page follows the Nuxt UI component page and is built with Nuxt UI components only. See Docs page format. Another article structure was decided on 2026-12-19 and withdrawn the same day by decision 13.
11. **`variant` on the line and the list.** Off hold on 2026-12-19. `UChatTraceLine` has `variant: 'inline' | 'card'`, the prop of `ChatTool`, default `inline`. The classes of both variants are those of the `variant` of Nuxt UI's `chat-tool` theme, key for key (`root`, `trigger`, `trailingIcon`, `body`, `actions`), and `test/variant.spec.ts` compares the two themes so that a change upstream fails here. A line with no `variant` takes the one its `UChatTrace` gives. A line in the body of another line is `inline` unless it asks for `card` itself, so a card never holds a card by accident.
12. **Withdrawn.** Replaced on 2026-12-19 by decision 13. It named the pages of another library as what the components were compared with.
13. **Source of truth.** Decided on 2026-12-19. Nuxt UI is the source of truth for look, behavior, prop vocabulary, theme tokens and component choice. Its Chat components (ChatTool, ChatReasoning, ChatMessage, ChatShimmer) come first, then its general components. A difference from Nuxt UI needs a recorded reason, either accessibility or security. No other library's text, code or class strings are used. This replaces decision 12. What was built under it on `feat/parity` was aligned with Nuxt UI before any merge, see Aligned with Nuxt UI. Research sources are Nuxt UI, Reka UI and the AI SDK docs only.

## Open questions

1. **Overlap with ChatTool.** `UChatTraceLine` with a slot does much of what `UChatTool` does. Upstream may prefer extending `ChatTool`, with `to`, `pending` and a list around it. Worth raising with the Nuxt UI team before proposing adoption.
2. **Peer warnings.** `@nuxt/module-builder` 1.0.4 declares a TypeScript 5 peer while the official module starter installs TypeScript 6. The build passes. Revisit when module-builder updates its peer range.
3. **Name collision.** If Nuxt UI ships its own `chatTrace` theme, our augmentation of `#build/ui` would declare the same export twice. The `prefix` option renames the tags but not the app.config key.

## Deferred

Known gaps, left out on purpose so the first components stay small. Each one is needed before the components could move into Nuxt UI unchanged.

1. **Items following Timeline's item pattern.** `Timeline` items carry `slot`, `class` and a per-item `ui`, and the component exposes each part as a slot (`indicator`, `title`, `description`) plus a dynamic `#[item.slot]-<part>` variant. `UChatTrace` items are line props plus `content`, with one `content` slot for all items. Per-item slots, `class` and `ui` are not built, so an item cannot yet render custom content of its own or be restyled alone.
2. **`UChatPlan` and `UChatConfirmation` forwarding `ui` and slots to their line.** The plan's `ui` covers only its own keys (`root`, `content`, `steps`, `step`). The trigger, label, suffix and icons of the header line and of each step line can only be themed through `app.config.ts` `chatTraceLine`, which changes every line in the app. The plan also exposes only its `content` slot, not a slot per step. `UChatConfirmation` has the same gap, recorded after the Batch 2 review: of its `ui`, only `actions` reaches its line, so the trigger, the label and the icons of one confirmation cannot be themed per instance, only through `chatTraceLine` for every line.
3. **Nuxt UI theme options.** `ui.theme.transitions` is passed to our theme files. `ui.theme.colors` is not, since 2026-12-20: no theme of this module writes a class per color. The one component with a `color` prop, `ChatQuestionnaire`, passes it to Nuxt UI's own components, which already have classes for every color of the app. The option `theme.colors` of the module and of the Vite plugin, and `resolveColors`, were removed with the per color classes of the chosen button.
4. **Upstream `templates.ts` parity.** Nuxt UI's `src/templates.ts` runs every theme through `applyDefaultVariants`, `applyUnstyled` and `applyPrefixToObject`, imports themes from source in dev, and narrows the Tailwind sources under `experimental.componentDetection`. Ours writes the theme files, an index, the `@source` CSS file and the `#build/ui` type augmentation, and has the dev import (see Theme reload in dev), and nothing else. Item 3 is fixed by closing this gap, not by patching components.
5. **Import paths for a move into Nuxt UI.** The components import Nuxt UI through its public package paths (`@nuxt/ui/utils/tv`, `@nuxt/ui/composables/useComponentProps`, `@nuxt/ui/components/Icon.vue`, types from `@nuxt/ui`) and their themes from `#build/agent-ui/<name>`. Inside Nuxt UI these become relative imports (`../utils/tv`, `./Icon.vue`, `../types`) and `#build/ui/<name>`, the icon defaults move from `src/icons.ts` to `src/theme/icons.ts`, and the string props take their defaults from `useLocale` (see Locale keys). The change is mechanical but has not been scripted or tried.
