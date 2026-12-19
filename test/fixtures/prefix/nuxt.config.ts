export default defineNuxtConfig({
  modules: ['@nuxt/ui', '../../../src/module'],
  ui: {
    fonts: false
  },
  agentUi: {
    prefix: 'Agent'
  }
})
