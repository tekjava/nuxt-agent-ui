import { fileURLToPath } from 'node:url'
import { playgroundExamples } from './examples'

export default defineNuxtConfig({
  modules: ['@nuxt/ui', 'nuxt-agent-ui'],
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  // Another app on the same localhost origin left its color mode key
  colorMode: {
    storageKey: 'nuxt-agent-ui-color-mode'
  },
  compatibilityDate: '2026-12-01',
  vite: {
    plugins: [playgroundExamples(fileURLToPath(new URL('app/pages', import.meta.url)))]
  }
})
