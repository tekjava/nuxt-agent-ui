import { fileURLToPath } from 'node:url'
import { defineVitestProject } from '@nuxt/test-utils/config'
import { defineConfig } from 'vitest/config'

const setupFiles = fileURLToPath(new URL('test/setup.ts', import.meta.url))

export default defineConfig({
  test: {
    projects: [
      await defineVitestProject({
        test: {
          name: 'nuxt',
          dir: './test',
          include: ['*.spec.ts', 'components/**/*.spec.ts'],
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
      })
    ]
  }
})
