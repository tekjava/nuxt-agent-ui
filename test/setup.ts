import * as matchers from 'vitest-axe/matchers'
import type { AxeMatchers } from 'vitest-axe/matchers'
import { afterEach, expect } from 'vitest'
import { enableAutoUnmount } from '@vue/test-utils'
import { configureAxe } from 'vitest-axe'

declare module 'vitest' {
  export interface Assertion extends AxeMatchers {}
  export interface AsymmetricMatchersContaining extends AxeMatchers {}
}

configureAxe({
  globalOptions: {
    rules: [{
      // Components are rendered in isolation, outside any landmark
      id: 'region',
      enabled: false
    }]
  }
})

expect.extend(matchers)

// A wrapper left mounted keeps its timers: the close of `useAutoOpen` then fired after the last test of a file,
// and rendered into an environment that was already torn down
enableAutoUnmount(afterEach)
