import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin, UserConfig } from 'vite'
import type { TVConfig } from '@nuxt/ui'
import type { NuxtUIOptions } from '@nuxt/ui/unplugin'
import { getTemplates } from './templates'
import type * as theme from './theme'
import icons from './icons'

export interface AgentUIOptions {
  /**
   * Prefix for components, read by `withAgentUi`
   * @defaultValue `U`
   */
  prefix?: string
  theme?: {
    /**
     * Enable or disable transitions on components, read by the plugin
     * @defaultValue `true`
     */
    transitions?: boolean
  }
  /**
   * Root directory where the `.nuxt-agent-ui` directory (generated theme templates) is created
   * @defaultValue `config.root`
   */
  root?: string
}

type Themes = {
  [K in keyof typeof theme]: typeof theme[K] extends (...args: any[]) => infer Result ? Result : typeof theme[K]
}

/**
 * The options of `@nuxt/ui/vite`, with the themes and icon keys of this package added to `ui`
 */
export type NuxtUIOptionsWithAgentUi = Omit<NuxtUIOptions, 'ui'> & {
  ui?: NuxtUIOptions['ui'] & TVConfig<Themes> & {
    icons?: Partial<typeof icons>
  }
}

const packageName = 'nuxt-agent-ui'
const virtualPrefix = 'virtual:nuxt-agent-ui-templates/'
const componentsDir = fileURLToPath(new URL('./runtime/components', import.meta.url))

/**
 * Resolves `<UChatTrace>` and the other components for `unplugin-vue-components`.
 * `withAgentUi` adds it to the Nuxt UI options.
 */
export function AgentUIResolver(options: Pick<AgentUIOptions, 'prefix'> = {}) {
  const prefix = options.prefix ?? 'U'
  const components = new Map(
    fs.readdirSync(componentsDir)
      .filter(file => file.endsWith('.vue'))
      .map(file => [`${prefix}${file.slice(0, -'.vue'.length)}`, path.join(componentsDir, file)])
  )

  return (name: string) => {
    const from = components.get(name)
    if (from) {
      return { name: 'default', from }
    }
  }
}

/**
 * Adds the component resolver and the default icons of this package to the options of `@nuxt/ui/vite`.
 * Icons the app already set are kept.
 */
export function withAgentUi(uiOptions: NuxtUIOptionsWithAgentUi = {}, options: Pick<AgentUIOptions, 'prefix'> = {}): NuxtUIOptions {
  const { ui, components } = uiOptions

  return {
    ...uiOptions,
    ui: {
      ...ui,
      icons: { ...icons, ...ui?.icons }
    },
    components: components === false
      ? false
      : {
          ...components,
          resolvers: [...[components?.resolvers ?? []].flat(), AgentUIResolver(options)]
        }
  }
}

export default function AgentUIPlugin(options: AgentUIOptions = {}): Plugin {
  const templates = getTemplates({
    theme: {
      transitions: options.theme?.transitions ?? true
    }
  })
  const templateKeys = new Map(templates.map(template => [`#build/${template.filename}`, template]))

  async function writeTemplates(root: string) {
    const alias: Record<string, string> = {}
    const dir = path.join(root, 'node_modules', '.nuxt-agent-ui')

    for (const template of templates) {
      if (!template.write || !template.filename) {
        continue
      }

      const filePath = path.join(dir, template.filename)
      fs.mkdirSync(path.dirname(filePath), { recursive: true })

      const contents = await template.getContents!({} as any)
      // Unchanged files are left alone so watchers and the Tailwind scan are not invalidated
      const existing = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null
      if (existing !== contents) {
        fs.writeFileSync(filePath, contents)
      }

      alias[`#build/${template.filename}`] = filePath
    }

    return alias
  }

  return {
    name: 'nuxt-agent-ui:templates',
    enforce: 'pre',
    async config(config) {
      // Alias targets must be absolute, and `config.root` can still be relative here
      const root = path.resolve(options.root || config.root || '.')

      const result: UserConfig & { test?: unknown } = {
        resolve: {
          alias: await writeTemplates(root)
        },
        // The components import `#imports` and `#build/*`, which only resolve in Vite's own pipeline
        optimizeDeps: {
          exclude: [packageName]
        },
        test: {
          server: {
            deps: {
              inline: [packageName]
            }
          }
        }
      }

      return result
    },
    resolveId(id) {
      if (templateKeys.has(`${id}.ts`)) {
        return `${id.replace('#build/', virtualPrefix)}.ts`
      }
    },
    load(id) {
      if (id.startsWith(virtualPrefix)) {
        return templateKeys.get(id.replace(virtualPrefix, '#build/'))?.getContents!({} as any)
      }
    }
  }
}
