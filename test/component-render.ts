import { mountSuspended } from '@nuxt/test-utils/runtime'
import { it, expect } from 'vitest'

type MountOptions<T> = Parameters<typeof mountSuspended<T>>[1]

export function renderEach<T>(component: T, cases: [string, MountOptions<T>][]) {
  it.each(cases)('renders %s correctly', async (_name, options) => {
    const wrapper = await mountSuspended<T>(component, options)

    expect(wrapper.html()).toMatchSnapshot()
  })
}
