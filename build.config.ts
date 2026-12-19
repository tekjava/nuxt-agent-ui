import { defineBuildConfig } from 'unbuild'

export default defineBuildConfig({
  entries: [
    // Vue support
    './src/vite'
  ],
  externals: ['vite', '@nuxt/ui', '@nuxt/ui/unplugin']
})
