import { defineNuxtModule, addComponentsDir, createResolver } from '@nuxt/kit'
import { addTemplates } from './templates'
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
      version: '>=4.13.0'
    }
  },
  setup(options, nuxt) {
    const { resolve } = createResolver(import.meta.url)

    const ui = (nuxt.options as { ui?: { theme?: { transitions?: boolean } } }).ui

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
