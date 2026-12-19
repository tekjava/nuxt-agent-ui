# nuxt-agent-ui

Agent interface components for [Nuxt UI](https://ui.nuxt.com): traces, plans and the other steps an agent takes inside a chat turn. Each component is built and themed like a native Nuxt UI component, so it follows your `app.config.ts` and your color mode.

> [!WARNING]
> This is an unofficial community project. It is not affiliated with, endorsed by or maintained by Nuxt, NuxtLabs or shadcn.

## Status

Early scaffold. No components are released yet and the package is not on npm.

## Install

Requires Nuxt 4.1 or later and Nuxt UI 4.13 or later.

```bash
pnpm add nuxt-agent-ui
```

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@nuxt/ui', 'nuxt-agent-ui']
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
just check   # lint, typecheck and tests
```

See [docs/CONVENTIONS.md](docs/CONVENTIONS.md) for naming, props, slots and theme rules.

## Credits

The component patterns are ported from the AI Elements of [shadcn/ui](https://ui.shadcn.com), which is MIT licensed. The components are built on [Nuxt UI](https://ui.nuxt.com).

## License

[MIT](LICENSE)
