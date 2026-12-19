# nuxt-agent-ui

Agent interface components for [Nuxt UI](https://ui.nuxt.com): traces, plans and the other steps an agent takes inside a chat turn. Each component is built and themed like a native Nuxt UI component, so it follows your `app.config.ts` and your color mode.

> [!WARNING]
> This is an unofficial community project. It is not affiliated with, endorsed by or maintained by Nuxt, NuxtLabs or shadcn.

- [Online playground](https://stackblitz.com/github/tekjava/nuxt-agent-ui?file=playground%2Fapp%2Fpages%2Fchat-plan.vue)

The first load installs dependencies in the browser and can take a few minutes.

## Status

Early and unreleased. The package is not on npm yet, so install it from a tarball as shown below.

| Component | Status |
| --- | --- |
| `UChatTrace`, `UChatTraceLine` | Available |
| `UChatPlan` | Available |

## Install

Requires Nuxt 4.1 or later and Nuxt UI 4.13 or later, below 5.0.

### Before the npm release

Build a tarball from a checkout of this repository, then add it to your app by path. `pnpm pack` builds the module first.

```bash
# in the nuxt-agent-ui checkout
pnpm install
pnpm pack --pack-destination /tmp

# in your Nuxt app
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

### Setup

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

## Usage

```vue
<template>
  <UChatTrace>
    <UChatTraceLine text="Searched for useChat" icon="i-lucide-search" suffix="8 results" />
    <UChatTraceLine text="Ran pnpm --version" icon="i-lucide-terminal">11.1.1</UChatTraceLine>
    <UChatTraceLine text="Running pnpm build" icon="i-lucide-terminal" loading streaming />
    <UChatTraceLine text="Failed to run pnpm lint" error />
    <UChatTraceLine text="Run pnpm test" icon="i-lucide-circle" pending />
    <UChatTraceLine text="Read the pnpm docs" icon="i-lucide-globe" to="https://pnpm.io" target="_blank" />
  </UChatTrace>
</template>
```

`UChatTraceLine` uses the same prop names as Nuxt UI's `UChatTool`: `text`, `suffix`, `icon`, `loading`, `error`, `streaming`, `chevron` and the rest. A line is plain text by default. Give it a default slot and it expands. Give it a `to` prop and it becomes a link. `pending` dims a line for work that has not started.

The expanded content keeps line breaks (`whitespace-pre-wrap`, as in `UChatTool`), so write plain text on the same line as the tags, or wrap it in an element.

### Plan

`UChatPlan` is a trace line that opens onto a list of steps. Each step is `done`, `running`, `pending` or `error`, and the suffix counts how many are done. Pass `streaming` while the agent is still working. Once `streaming` is false, a step still marked `running` is shown as pending, because the plan stopped before it finished.

```vue
<script setup lang="ts">
import type { ChatPlanStep } from 'nuxt-agent-ui'

const steps: ChatPlanStep[] = [
  { text: 'Install the package', status: 'done' },
  { text: 'Replace the imports', status: 'running' },
  { text: 'Run the type checker', status: 'pending' }
]
</script>

<template>
  <UChatTrace>
    <UChatPlan text="Plan: migrate the dialog" :steps="steps" streaming />
  </UChatTrace>
</template>
```

### With the AI SDK

Stream the plan as a data part with a fixed `id` so it updates in place, then render it from the `#part` slot of `UChatMessages`. Parts the slot does not render keep their default output. This needs the `ai` package, which Nuxt UI's chat components also use.

The example holds one message in a `shallowRef` so that it runs on its own. In an app, `messages` and `status` come from the `Chat` class of `@ai-sdk/vue`, typed with the same `Message`.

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
      text: 'Plan: migrate the dialog',
      steps: [
        { text: 'Install the package', status: 'done' },
        { text: 'Replace the imports', status: 'running' },
        { text: 'Run the type checker', status: 'pending' }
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

Components read `app.config.ts` under the same `ui` key as Nuxt UI, and accept the `ui` and `class` props. Default icons live in `ui.icons` next to Nuxt UI's: the module adds `plan`, `stepRunning` and `stepPending`.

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

### Limitations

Of the Nuxt UI `ui.theme` options in `nuxt.config.ts`, only `transitions` is applied to these components so far. `prefix` (a Tailwind class prefix) and `unstyled` are not applied yet. `colors` and `defaultVariants` have no effect because the components have no `color` or `size` variants.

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

## Development

```bash
pnpm install
just dev     # run the playground
just check   # lint, typecheck, tests and module build
```

See [docs/CONVENTIONS.md](docs/CONVENTIONS.md) for naming, props, slots and theme rules.

## Credits

The component patterns are ported from the AI Elements of [shadcn/ui](https://ui.shadcn.com), which is MIT licensed. The components are built on [Nuxt UI](https://ui.nuxt.com).

## License

[MIT](LICENSE)
