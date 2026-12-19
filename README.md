# nuxt-agent-ui

Agent interface components for [Nuxt UI](https://ui.nuxt.com): traces, plans and the other steps an agent takes inside a chat turn. Each component is built and themed like a native Nuxt UI component, so it follows your `app.config.ts` and your color mode.

> [!WARNING]
> This is an unofficial community project. It is not affiliated with, endorsed by or maintained by Nuxt, NuxtLabs or shadcn.

## Status

Early and unreleased. The package is not on npm yet.

| Component | Status |
| --- | --- |
| `UTrace`, `UTraceLine` | Available |
| `UPlan` | Planned |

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
  <UTrace>
    <UTraceLine title="Searched for useChat" icon="i-lucide-search" description="8 results" />
    <UTraceLine title="Ran pnpm --version" icon="i-lucide-terminal" content="11.1.1" />
    <UTraceLine title="Running pnpm build" status="running" />
    <UTraceLine title="Run pnpm test" icon="i-lucide-circle" status="pending" />
  </UTrace>
</template>
```

A line is plain text by default. Give it a `content` prop or a default slot and it expands. Give it a `to` prop and it becomes a link. `status` is `running`, `error` or `pending`, and empty for work that is done. A running line with no `icon` shows a spinner.

## Theme

Components read `app.config.ts` under the same `ui` key as Nuxt UI, and accept the `ui` and `class` props.

```ts
// app.config.ts
export default defineAppConfig({
  ui: {
    traceLine: {
      slots: {
        description: 'font-mono text-xs'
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
