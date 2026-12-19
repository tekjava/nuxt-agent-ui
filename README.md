# nuxt-agent-ui

Agent interface components for [Nuxt UI](https://ui.nuxt.com): traces, plans and the other steps an agent takes inside a chat turn. Each component is built and themed like a native Nuxt UI component, so it follows your `app.config.ts` and your color mode.

> [!WARNING]
> This is an unofficial community project. It is not affiliated with, endorsed by or maintained by Nuxt, NuxtLabs or shadcn.

## Status

Early and unreleased. The package is not on npm yet.

| Component | Status |
| --- | --- |
| `UChatTrace`, `UChatTraceLine` | Available |
| `UChatPlan` | Available |

## Install

Requires Nuxt 4.1 or later and Nuxt UI 4.13 or later.

```bash
pnpm add nuxt-agent-ui
```

Add the module after `@nuxt/ui`:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@nuxt/ui', 'nuxt-agent-ui']
})
```

Then import the styles after Nuxt UI in your main CSS file. Without this line Tailwind does not see the component classes and the components render unstyled.

```css
/* app/assets/css/main.css */
@import "tailwindcss";
@import "@nuxt/ui";
@import "nuxt-agent-ui";
```

## Usage

```vue
<template>
  <UChatTrace>
    <UChatTraceLine text="Searched for useChat" icon="i-lucide-search" suffix="8 results" />
    <UChatTraceLine text="Ran pnpm --version" icon="i-lucide-terminal">
      11.1.1
    </UChatTraceLine>
    <UChatTraceLine text="Running pnpm build" icon="i-lucide-terminal" loading streaming />
    <UChatTraceLine text="Failed to run pnpm lint" error />
    <UChatTraceLine text="Run pnpm test" icon="i-lucide-circle" pending />
  </UChatTrace>
</template>
```

`UChatTraceLine` uses the same prop names as Nuxt UI's `UChatTool`: `text`, `suffix`, `icon`, `loading`, `error`, `streaming`, `chevron` and the rest. A line is plain text by default. Give it a default slot and it expands. Give it a `to` prop and it becomes a link. `pending` dims a line for work that has not started.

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

With the AI SDK, stream the plan as a data part with a fixed `id` so it updates in place, then render it from the `#part` slot of `UChatMessages`:

```vue
<UChatPlan
  v-if="part.type === 'data-plan'"
  :text="part.data.text"
  :steps="part.data.steps"
  :streaming="streaming"
/>
```

## Theme

Components read `app.config.ts` under the same `ui` key as Nuxt UI, and accept the `ui` and `class` props.

```ts
// app.config.ts
export default defineAppConfig({
  ui: {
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

## Options

```ts
export default defineNuxtConfig({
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
