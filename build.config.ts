import { defineBuildConfig } from 'unbuild'

export default defineBuildConfig({
  entries: [
    // Vue support
    './src/vite'
  ],
  rollup: {
    replace: {
      delimiters: ['', ''],
      values: {
        // Used in development to import the themes from source
        'process.argv.includes(\'--agentUiDev\')': 'false'
      }
    }
  },
  externals: ['vite', '@nuxt/ui', '@nuxt/ui/unplugin']
})
