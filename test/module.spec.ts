import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { UButton, UChatTrace, UChatTraceLine } from '#components'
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
    expect(componentNames).toContain('UChatTrace')
    expect(componentNames).toContain('UChatTraceLine')
    expect(componentNames).toContain('UChatPlan')
    expect(componentNames).toContain('UChatQueue')
    expect(componentNames).toContain('UChatTask')
    expect(componentNames).toContain('UChatTerminal')
    expect(componentNames).toContain('UChatSubagent')
    expect(componentNames).toContain('UChatConfirmation')
    expect(componentNames).toContain('UChatQuestionnaire')
    expect(componentNames).toContain('UChatSources')
    expect(componentNames).toContain('UChatChainOfThought')
    expect(componentNames).toContain('UChatStackTrace')
    expect(componentNames).toContain('UChatTestResults')
    expect(UChatTraceLine).toBeDefined()

    const wrapper = await mountSuspended(UChatTrace, { props: { items: [{ text: 'Ran pnpm install' }] } })

    expect(wrapper.find('[data-slot="label"]').text()).toBe('Ran pnpm install')
  })
})
