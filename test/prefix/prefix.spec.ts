import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
// @ts-expect-error the root tsconfig only knows the default prefix, the fixture registers `Agent`
import { AgentChatPlan, AgentChatTrace, AgentChatTraceLine } from '#components'
import { componentNames } from '#build/component-names'

describe('custom prefix', () => {
  it('registers the components under the configured prefix only', () => {
    expect(componentNames).toContain('AgentChatTrace')
    expect(componentNames).toContain('AgentChatTraceLine')
    expect(componentNames).toContain('AgentChatPlan')
    expect(componentNames).not.toContain('UChatTrace')
    expect(componentNames).not.toContain('UChatTraceLine')
    expect(componentNames).not.toContain('UChatPlan')
    expect(AgentChatTraceLine).toBeDefined()
  })

  it('leaves the Nuxt UI prefix untouched', () => {
    expect(componentNames).toContain('UButton')
    expect(componentNames).not.toContain('AgentButton')
  })

  it('renders under the custom prefix', async () => {
    const wrapper = await mountSuspended(AgentChatTrace, {
      props: { items: [{ text: 'Ran pnpm install' }] }
    })

    expect(wrapper.find('[data-slot="label"]').text()).toBe('Ran pnpm install')
  })

  it('reads the plan icons from app.config, falling back to the module defaults', async () => {
    const wrapper = await mountSuspended(AgentChatPlan, {
      props: {
        text: 'Move the blog to the CMS',
        streaming: true,
        steps: [
          { text: 'Export the posts as JSON', status: 'done' },
          { text: 'Create the content types', status: 'running' },
          { text: 'Redirect the old addresses', status: 'pending' }
        ]
      }
    })
    const icons = wrapper.findAll('[data-slot="leadingIcon"]').map((icon: any) => icon.classes().find((name: string) => name.startsWith('i-lucide')))

    expect(icons).toEqual(['i-lucide:map', 'i-lucide:circle-check', 'i-lucide:circle-dot', 'i-lucide:circle-dashed'])
  })

  it('applies app.config ui overrides', async () => {
    const wrapper = await mountSuspended(AgentChatTrace, {
      props: { items: [{ text: 'Ran pnpm test', suffix: '14s' }] }
    })

    expect(wrapper.find('[data-slot="root"]').classes()).toContain('gap-4')
    expect(wrapper.find('[data-slot="root"]').classes()).not.toContain('gap-2')
    expect(wrapper.find('[data-slot="suffix"]').classes()).toContain('font-mono')
  })
})
