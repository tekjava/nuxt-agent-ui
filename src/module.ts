import { defineNuxtModule, addComponentsDir, createResolver } from '@nuxt/kit'
import { addTemplates } from './templates'
import icons from './icons'
import { name, version } from '../package.json'

export type * from './runtime/types'

export interface ModuleOptions {
  /**
   * Prefix for components
   * @defaultValue `U`
   */
  prefix?: string
}

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name,
    version,
    configKey: 'agentUi',
    compatibility: {
      nuxt: '>=4.1.0'
    }
  },
  defaults: {
    prefix: 'U'
  },
  moduleDependencies: {
    '@nuxt/ui': {
      version: '>=4.13.0 <5.0.0'
    }
  },
  setup(options, nuxt) {
    const { resolve } = createResolver(import.meta.url)

    const ui = (nuxt.options as { ui?: { theme?: { transitions?: boolean } } }).ui

    // Mutated in place: Nuxt UI holds a reference to this object and builds the typed
    // `appConfig.ui.icons` key union from it when it writes its types
    const appConfig = nuxt.options.appConfig as { ui?: { icons?: Record<string, string> } }
    appConfig.ui ||= {}
    appConfig.ui.icons ||= {}
    for (const [key, icon] of Object.entries(icons)) {
      appConfig.ui.icons[key] ??= icon
    }

    addTemplates({
      theme: {
        transitions: ui?.theme?.transitions ?? true
      }
    })

    addComponentsDir({
      path: resolve('./runtime/components'),
      pathPrefix: false,
      prefix: options.prefix
    })
  }
})
