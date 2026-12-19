import { defineNuxtModule, addComponentsDir, createResolver } from '@nuxt/kit'
import { name, version } from '../package.json'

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
  setup(options) {
    const { resolve } = createResolver(import.meta.url)

    addComponentsDir({
      path: resolve('./runtime/components'),
      pathPrefix: false,
      prefix: options.prefix
    })
  }
})
