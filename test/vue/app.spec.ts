import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import App from '../fixtures/vue/App.vue'
import { iconName } from '../component-render'

describe('plain Vue app', () => {
  it('renders the auto-imported components with the icons from withAgentUi', async () => {
    const wrapper = await mountSuspended(App)

    expect(wrapper.findAll('[data-slot="label"]').map(label => label.text())).toEqual([
      'Searched for useChat8 results',
      'Move the blog to the CMS1 of 3 done',
      'Install the package',
      'Replace the imports',
      'Redirect the old addresses'
    ])
    expect(wrapper.find('[data-slot="suffix"]').text()).toBe('8 results')
    expect(iconName(wrapper, '[data-slot="step"] [data-slot="leadingIcon"]')).toBe('i-lucide-circle-check')
    expect(iconName(wrapper, '[data-slot="trigger"]:not([data-slot="step"] *) [data-slot="leadingIcon"]')).toBe('i-lucide-search')
    expect(iconName(wrapper.findAll('[data-slot="root"]')[2]!, '[data-slot="leadingIcon"]')).toBe('i-lucide-route')
    expect(wrapper.html()).toContain('flex w-full min-w-0 flex-col gap-2')
    expect(wrapper.html()).toMatchSnapshot()
  })
})
