import { fileURLToPath } from 'node:url'
import { defineVitestProject } from '@nuxt/test-utils/config'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'
import agentUi, { withAgentUi } from './src/vite'
import { playgroundExamples } from './playground/examples'

const setupFiles = fileURLToPath(new URL('test/setup.ts', import.meta.url))

export default defineConfig({
  test: {
    // The `vue` project renders through the Vue versions of `UIcon` and `ULink`, so it keeps its own snapshots
    resolveSnapshotPath(path, extension, { config }) {
      const suffix = config.name === 'vue' ? '-vue' : ''

      return path.replace(/\/([^/]+)\.spec\.ts$/, `/__snapshots__/$1${suffix}.spec.ts${extension}`)
    },
    projects: [
      await defineVitestProject({
        extends: true,
        // The playground pages are mounted to test their Replay buttons, and their code view reads this module
        plugins: [playgroundExamples(fileURLToPath(new URL('playground/app/pages', import.meta.url)))],
        test: {
          name: 'nuxt',
          dir: './test',
          include: ['*.spec.ts', 'components/**/*.spec.ts', 'composables/**/*.spec.ts', 'utils/**/*.spec.ts'],
          environment: 'nuxt',
          environmentOptions: {
            nuxt: {
              rootDir: fileURLToPath(new URL('test/nuxt/', import.meta.url))
            }
          },
          setupFiles
        }
      }),
      await defineVitestProject({
        extends: true,
        test: {
          name: 'prefix',
          dir: './test',
          include: ['prefix/**/*.spec.ts'],
          environment: 'nuxt',
          environmentOptions: {
            nuxt: {
              rootDir: fileURLToPath(new URL('test/fixtures/prefix/', import.meta.url))
            }
          },
          setupFiles
        }
      }),
      {
        extends: true,
        test: {
          name: 'vue',
          dir: './test',
          include: ['components/**/*.spec.ts', 'composables/**/*.spec.ts', 'utils/**/*.spec.ts', 'vue/**/*.spec.ts'],
          environment: 'happy-dom',
          setupFiles: fileURLToPath(new URL('test/vue/setup.ts', import.meta.url))
        },
        plugins: [
          vue(),
          ui(withAgentUi({ dts: false })),
          agentUi(),
          {
            name: 'nuxt-agent-ui-test:mount',
            enforce: 'pre',
            resolveId(id) {
              if (id === '@nuxt/test-utils/runtime') {
                return fileURLToPath(new URL('test/vue/mount.ts', import.meta.url))
              }
            }
          }
        ]
      }
    ]
  }
})
