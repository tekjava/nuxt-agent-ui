import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
// @ts-expect-error the root tsconfig only knows the default prefix, the fixture registers `Agent`
import { AgentTrace, AgentTraceLine } from '#components'
import { componentNames } from '#build/component-names'

describe('custom prefix', () => {
  it('registers the components under the configured prefix only', () => {
    expect(componentNames).toContain('AgentTrace')
    expect(componentNames).toContain('AgentTraceLine')
    expect(componentNames).toContain('AgentPlan')
    expect(componentNames).not.toContain('UTrace')
    expect(componentNames).not.toContain('UTraceLine')
    expect(componentNames).not.toContain('UPlan')
    expect(AgentTraceLine).toBeDefined()
  })

  it('leaves the Nuxt UI prefix untouched', () => {
    expect(componentNames).toContain('UButton')
    expect(componentNames).not.toContain('AgentButton')
  })

  it('renders under the custom prefix', async () => {
    const wrapper = await mountSuspended(AgentTrace, {
      props: { items: [{ title: 'Ran pnpm install' }] }
    })

    expect(wrapper.find('[data-slot="title"]').text()).toBe('Ran pnpm install')
  })

  it('applies app.config ui overrides', async () => {
    const wrapper = await mountSuspended(AgentTrace, {
      props: { items: [{ title: 'Ran pnpm test', description: '14s' }] }
    })

    expect(wrapper.find('[data-slot="root"]').classes()).toContain('gap-4')
    expect(wrapper.find('[data-slot="root"]').classes()).not.toContain('gap-2')
    expect(wrapper.find('[data-slot="description"]').classes()).toContain('font-mono')
  })
})
