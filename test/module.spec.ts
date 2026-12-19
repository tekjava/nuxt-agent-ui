import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { UButton, UTrace, UTraceLine } from '#components'
import { componentNames } from '#build/component-names'
import module from '../src/module'

describe('module', () => {
  it('is named nuxt-agent-ui and configured under agentUi', async () => {
    const meta = await module.getMeta!()

    expect(meta.name).toBe('nuxt-agent-ui')
    expect(meta.configKey).toBe('agentUi')
  })

  it('loads in a Nuxt app alongside Nuxt UI', async () => {
    const wrapper = await mountSuspended(UButton, { props: { label: 'Ready' } })

    expect(wrapper.find('button').text()).toBe('Ready')
  })

  it('registers the components under the default U prefix', async () => {
    expect(componentNames).toContain('UTrace')
    expect(componentNames).toContain('UTraceLine')
    expect(componentNames).toContain('UPlan')
    expect(UTraceLine).toBeDefined()

    const wrapper = await mountSuspended(UTrace, { props: { items: [{ title: 'Ran pnpm install' }] } })

    expect(wrapper.find('[data-slot="title"]').text()).toBe('Ran pnpm install')
  })
})
