import { afterEach, describe, it, expect, vi } from 'vitest'
import { h } from 'vue'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatChainOfThought from '../../src/runtime/components/ChatChainOfThought.vue'
import type { ChatChainOfThoughtStep } from '../../src/runtime/components/ChatChainOfThought.vue'
import { iconName, renderEach, labelText } from '../component-render'
import { describeForwarding } from '../forwarding'

describe('ChatChainOfThought', () => {
  const done: ChatChainOfThoughtStep[] = [
    { text: 'Read the slow query log', content: 'GET /api/search   1840ms\n  select notes    1831ms' },
    { text: 'Searched the web for postgres index on lower', suffix: '2 results', icon: 'i-lucide-search' },
    { text: 'Read the Image component docs', to: 'https://nextjs.org/docs/app/api-reference/components/image', target: '_blank' }
  ]

  const running: ChatChainOfThoughtStep[] = [
    { text: 'Read the slow query log', status: 'done' },
    { text: 'Searching the web for postgres index on lower', status: 'running' }
  ]

  const failed: ChatChainOfThoughtStep[] = [
    { text: 'Read the slow query log' },
    { text: 'Failed to search the web for postgres index on lower', status: 'error', content: 'Request timed out' },
    { text: 'Searched the code for ilike' }
  ]

  const props = { steps: done }

  const state = (wrapper: { find: (selector: string) => { attributes: (key: string) => string | undefined } }) => wrapper.find('[data-slot="root"]').attributes('data-state')
  const title = (wrapper: { find: (selector: string) => { text: () => string } }) => wrapper.find('[data-slot="trigger"] [data-slot="label"]').text()
  const icon = (wrapper: Parameters<typeof iconName>[0]) => iconName(wrapper, '[data-slot="trigger"] [data-slot="leadingIcon"]')

  afterEach(() => {
    vi.useRealTimers()
  })

  renderEach(ChatChainOfThought, [
    // Props
    ['with steps', { props }],
    ['with defaultOpen', { props: { ...props, defaultOpen: true } }],
    ['with one step', { props: { steps: done.slice(0, 1), defaultOpen: true } }],
    ['with a running step while streaming', { props: { steps: running, streaming: true } }],
    ['with a running step after streaming stopped', { props: { steps: running, defaultOpen: true } }],
    ['with a failed step', { props: { steps: failed, defaultOpen: true } }],
    ['with a failed step while streaming', { props: { steps: failed, streaming: true } }],
    ['with a step open from the start', { props: { steps: [{ ...done[0]!, defaultOpen: true }], defaultOpen: true } }],
    ['with text', { props: { ...props, text: 'Researched in 3 steps' } }],
    ['with suffix', { props: { ...props, suffix: '12s' } }],
    ['with labels', { props: { ...props, doneLabel: 'Researched in {count} step | Researched in {count} steps' } }],
    ['with autoOpen false', { props: { steps: running, streaming: true, autoOpen: false } }],
    ['with icon', { props: { ...props, icon: 'i-lucide-brain', defaultOpen: true } }],
    ['with loadingIcon', { props: { steps: running, streaming: true, loadingIcon: 'i-lucide-loader' } }],
    ['with errorIcon', { props: { steps: failed, defaultOpen: true, errorIcon: 'i-lucide-circle-alert' } }],
    ['with chevron leading', { props: { ...props, chevron: 'leading' as const, defaultOpen: true } }],
    ['without steps', { props: {} }],
    ['with class', { props: { ...props, class: 'max-w-sm' } }],
    ['with ui', { props: { ...props, defaultOpen: true, ui: { steps: 'gap-1', step: 'ps-1' } } }],
    // Slots
    ['with content slot', { props: { ...props, defaultOpen: true }, slots: { content: ({ step, index }: { step: ChatChainOfThoughtStep, index: number }) => h('code', `${index}: ${step.content}`) } }]
  ])

  describe('title', () => {
    it('says the chain is working while it streams', async () => {
      expect(title(await mountSuspended(ChatChainOfThought, { props: { steps: running, streaming: true } }))).toBe('Working')
    })

    it('counts the steps once it is done, in the singular for one', async () => {
      expect(title(await mountSuspended(ChatChainOfThought, { props }))).toBe('Finished 3 steps')
      expect(title(await mountSuspended(ChatChainOfThought, { props: { steps: done.slice(0, 1) } }))).toBe('Finished 1 step')
    })

    it('counts the failed steps', async () => {
      expect(title(await mountSuspended(ChatChainOfThought, { props: { steps: failed } }))).toBe('Finished 3 steps, 1 failed')
      expect(title(await mountSuspended(ChatChainOfThought, { props: { steps: failed.slice(1, 2) } }))).toBe('Finished 1 step, 1 failed')
    })

    it('counts a step left running as failed', async () => {
      expect(title(await mountSuspended(ChatChainOfThought, { props: { steps: running } }))).toBe('Finished 2 steps, 1 failed')
    })

    it('fills the labels, and lets text replace them', async () => {
      expect(title(await mountSuspended(ChatChainOfThought, { props: { ...props, doneLabel: 'Researched in {count} steps' } }))).toBe('Researched in 3 steps')
      expect(title(await mountSuspended(ChatChainOfThought, { props: { steps: failed, failedLabel: '{failed} of {count} failed' } }))).toBe('1 of 3 failed')
      expect(title(await mountSuspended(ChatChainOfThought, { props: { steps: running, streaming: true, runningLabel: 'Researching' } }))).toBe('Researching')
      expect(title(await mountSuspended(ChatChainOfThought, { props: { steps: running, streaming: true, text: 'Looking into it' } }))).toBe('Looking into it')
    })
  })

  describe('state', () => {
    it('is done and closed when every step is done', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props })

      expect(state(wrapper)).toBe('closed')
      expect(icon(wrapper)).toBe('i-lucide-circle-check')
      expect(wrapper.find('[data-slot="trigger"]').classes()).not.toContain('text-error')
      expect(wrapper.find('[data-slot="base"]').exists()).toBe(false)
    })

    it('is running while it streams: the spinner, and the shimmer on the title and on the running step', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: running, streaming: true } })
      const steps = wrapper.findAll('[data-slot="step"]')

      expect(icon(wrapper)).toBe('i-lucide-loader-circle')
      expect(wrapper.find('[data-slot="trigger"] [data-slot="leadingIcon"]').classes()).toContain('animate-spin')
      expect(wrapper.find('[data-slot="trigger"] [data-slot="base"]').text()).toBe('Working')
      expect(iconName(steps[0]!, '[data-slot="leadingIcon"]')).toBe('i-lucide-circle-check')
      expect(iconName(steps[1]!, '[data-slot="leadingIcon"]')).toBe('i-lucide-loader-circle')
      expect(steps[1]!.find('[data-slot="base"]').text()).toBe('Searching the web for postgres index on lower')
    })

    it.each([
      ['no steps prop', {}],
      ['an empty list', { steps: [] }],
      ['an empty list while streaming', { steps: [], streaming: true }],
      ['an empty list and a text', { steps: [], text: 'Researched' }],
      ['an empty list and defaultOpen', { steps: [], defaultOpen: true }]
    ])('renders nothing with %s', async (_name, props) => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props })

      expect(wrapper.find('[data-slot="root"]').exists()).toBe(false)
      expect(wrapper.text()).toBe('')
      expect(wrapper.html()).not.toContain('Finished')
    })

    it('appears, running and open, when the first step arrives', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: [] as ChatChainOfThoughtStep[], streaming: true } })

      await wrapper.setProps({ steps: running.slice(1) })

      expect(title(wrapper)).toBe('Working')
      expect(icon(wrapper)).toBe('i-lucide-loader-circle')
      expect(state(wrapper)).toBe('open')
    })

    it('goes away again when its steps do', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props })

      await wrapper.setProps({ steps: [] })

      expect(wrapper.find('[data-slot="root"]').exists()).toBe(false)
    })

    it('goes on past a failed step: still running while it streams', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: [...failed.slice(0, 2), running[1]!], streaming: true } })
      const steps = wrapper.findAll('[data-slot="step"]')

      expect(title(wrapper)).toBe('Working')
      expect(icon(wrapper)).toBe('i-lucide-loader-circle')
      expect(wrapper.find('[data-slot="trigger"]').classes()).not.toContain('text-error')
      expect(steps[1]!.find('[data-slot="trigger"]').classes()).toContain('text-error')
      expect(iconName(steps[1]!, '[data-slot="leadingIcon"]')).toBe('i-lucide-circle-x')
    })

    it('is failed once the work is over with a failed step', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: failed, streaming: true } })

      await wrapper.setProps({ streaming: false })

      expect(icon(wrapper)).toBe('i-lucide-circle-x')
      expect(wrapper.find('[data-slot="trigger"]').classes()).toContain('text-error')
      expect(title(wrapper)).toBe('Finished 3 steps, 1 failed')
    })

    it('shows a step left running as failed once streaming stopped', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: running, streaming: true } })

      await wrapper.setProps({ streaming: false })

      const step = wrapper.findAll('[data-slot="step"]')[1]!

      expect(icon(wrapper)).toBe('i-lucide-circle-x')
      expect(step.find('[data-slot="trigger"]').classes()).toContain('text-error')
      expect(wrapper.find('[data-slot="base"]').exists()).toBe(false)
    })
  })

  describe('steps', () => {
    it('lists one line per step', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { ...props, defaultOpen: true } })

      expect(wrapper.findAll('[data-slot="step"]').map(step => labelText(step))).toEqual(done.map(step => step.text))
    })

    it('makes a step with content a button that opens onto it', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { ...props, defaultOpen: true } })
      const step = wrapper.findAll('[data-slot="step"]')[0]!

      expect(step.find('[data-slot="trigger"]').element.tagName).toBe('BUTTON')
      expect(step.attributes('data-state')).toBe('closed')

      await step.find('[data-slot="trigger"]').trigger('click')

      expect(step.attributes('data-state')).toBe('open')
      expect(step.find('[data-slot="body"]').text()).toBe(done[0]!.content)
      expect(wrapper.emitted('update:open')).toBeUndefined()
    })

    it('caps the body of a step at the 200px of the body of ChatReasoning, and not inside a card', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: [{ text: 'Read the slow query log', content: 'GET /api/search 1840ms', defaultOpen: true }], defaultOpen: true } })
      const [body, stepBody] = wrapper.findAll('[data-slot="body"]')

      expect(stepBody!.classes()).toEqual(expect.arrayContaining(['max-h-[200px]', 'overflow-y-auto', 'pt-2', 'text-sm', 'text-dimmed', 'whitespace-pre-wrap', 'in-data-[variant=card]:max-h-none']))
      expect(body!.classes()).not.toContain('max-h-[200px]')
    })

    it('makes the body of a step a named tab stop while it scrolls, as the other scroll blocks', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { attachTo: document.body, props: { steps: [{ text: 'Read the slow query log', content: 'one', defaultOpen: true }], defaultOpen: true } })
      const stepBody = wrapper.findAll('[data-slot="body"]')[1]!

      expect(stepBody.attributes('tabindex')).toBeUndefined()

      ;(stepBody.element as HTMLElement).style.overflowY = 'auto'
      Object.defineProperty(stepBody.element, 'scrollHeight', { configurable: true, get: () => 500 })
      Object.defineProperty(stepBody.element, 'clientHeight', { configurable: true, get: () => 200 })
      await wrapper.setProps({ steps: [{ text: 'Read the slow query log', content: 'one\ntwo', defaultOpen: true }] })
      await new Promise(resolve => setTimeout(resolve, 0))

      expect(stepBody.attributes('tabindex')).toBe('0')
      expect(stepBody.attributes('role')).toBe('region')
      expect(stepBody.attributes('aria-label')).toBe('Read the slow query log')
      expect(stepBody.attributes('style')).toContain('mask-image')

      wrapper.unmount()
    })

    it('lets ui.stepBody and ui.stepLine.body change the cap', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: [{ text: 'Read the slow query log', content: 'one', defaultOpen: true }], defaultOpen: true, ui: { stepBody: 'max-h-40', stepLine: { body: 'text-xs' } } } })
      const stepBody = wrapper.findAll('[data-slot="body"]')[1]!

      expect(stepBody.classes()).toEqual(expect.arrayContaining(['max-h-40', 'text-xs']))
      expect(stepBody.classes()).not.toContain('max-h-[200px]')
    })

    it('opens a step with defaultOpen from the start', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: [{ ...done[0]!, defaultOpen: true }, done[0]!], defaultOpen: true } })

      expect(wrapper.findAll('[data-slot="step"]').map(step => step.attributes('data-state'))).toEqual(['open', 'closed'])
    })

    it('leaves a step without content as plain text, and one with to as a link', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { ...props, defaultOpen: true } })
      const steps = wrapper.findAll('[data-slot="step"]')

      expect(steps[1]!.find('[data-slot="trigger"]').element.tagName).toBe('SPAN')
      expect(steps[2]!.find('[data-slot="trigger"]').element.tagName).toBe('A')
      expect(steps[2]!.find('[data-slot="trigger"]').attributes('href')).toBe(done[2]!.to)
      expect(steps[2]!.find('[data-slot="externalLabel"]').text()).toBe('(opens in a new tab)')
    })

    it('uses the step icon when it is done, and the suffix', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { ...props, defaultOpen: true } })
      const steps = wrapper.findAll('[data-slot="step"]')

      expect(iconName(steps[0]!, '[data-slot="leadingIcon"]')).toBe('i-lucide-circle-check')
      expect(iconName(steps[1]!, '[data-slot="leadingIcon"]')).toBe('i-lucide-search')
      expect(steps[1]!.find('[data-slot="suffix"]').text()).toBe('2 results')
    })

    it('passes the icon props to the steps', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: [...failed, running[1]!], streaming: true, icon: 'i-lucide-check', loadingIcon: 'i-lucide-loader', errorIcon: 'i-lucide-circle-alert' } })
      const steps = wrapper.findAll('[data-slot="step"]')

      expect(iconName(steps[0]!, '[data-slot="leadingIcon"]')).toBe('i-lucide-check')
      expect(iconName(steps[1]!, '[data-slot="leadingIcon"]')).toBe('i-lucide-circle-alert')
      expect(iconName(steps[3]!, '[data-slot="leadingIcon"]')).toBe('i-lucide-loader')
    })

    it('renders the content slot only for the steps that have content', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, {
        props: { ...props, defaultOpen: true },
        slots: { content: ({ step, index }: { step: ChatChainOfThoughtStep, index: number }) => h('code', { 'data-test': 'detail' }, `${index}: ${step.text}`) }
      })

      expect(wrapper.findAll('[data-test="detail"]').map(detail => detail.text())).toEqual([`0: ${done[0]!.text}`])
    })

    it('keeps the open state of a step while the chain is closed', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { ...props, defaultOpen: true } })
      const step = () => wrapper.findAll('[data-slot="step"]')[0]!

      await step().find('[data-slot="trigger"]').trigger('click')
      await wrapper.find('[data-slot="trigger"]').trigger('click')

      expect(state(wrapper)).toBe('closed')

      await wrapper.find('[data-slot="trigger"]').trigger('click')

      expect(step().attributes('data-state')).toBe('open')
    })
  })

  describe('open state', () => {
    it('opens when the chain starts streaming and emits update:open', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: done } })

      expect(state(wrapper)).toBe('closed')

      await wrapper.setProps({ streaming: true })

      expect(wrapper.emitted('update:open')).toEqual([[true]])

      await wrapper.setProps({ steps: running })

      expect(state(wrapper)).toBe('open')
      expect(wrapper.emitted('update:open')).toEqual([[true]])
    })

    it('starts open when mounted while running', async () => {
      expect(state(await mountSuspended(ChatChainOfThought, { props: { steps: running, streaming: true } }))).toBe('open')
    })

    it('does not open by itself with autoOpen false', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: running, streaming: true, autoOpen: false } })

      expect(state(wrapper)).toBe('closed')
      expect(wrapper.emitted('update:open')).toBeUndefined()
    })

    it('closes after autoCloseDelay once the work ends', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: running, streaming: true } })

      vi.useFakeTimers()

      await wrapper.setProps({ steps: done, streaming: false })

      vi.advanceTimersByTime(499)
      await wrapper.vm.$nextTick()

      expect(state(wrapper)).toBe('open')

      vi.advanceTimersByTime(1)
      await wrapper.vm.$nextTick()

      expect(state(wrapper)).toBe('closed')
      expect(wrapper.emitted('update:open')).toEqual([[true], [false]])
    })

    it('does not close with autoCloseDelay 0', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: running, streaming: true, autoCloseDelay: 0 } })

      vi.useFakeTimers()

      await wrapper.setProps({ steps: done, streaming: false })

      vi.advanceTimersByTime(5000)
      await wrapper.vm.$nextTick()

      expect(state(wrapper)).toBe('open')
    })

    it('does not close in a gap between two steps', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: running, streaming: true } })

      vi.useFakeTimers()

      await wrapper.setProps({ steps: done })

      vi.advanceTimersByTime(5000)
      await wrapper.vm.$nextTick()

      expect(state(wrapper)).toBe('open')
      expect(wrapper.emitted('update:open')).toEqual([[true]])
    })

    it('stays open while it streams when a step fails', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: running, streaming: true } })

      vi.useFakeTimers()

      await wrapper.setProps({ steps: failed.slice(0, 2) })

      vi.advanceTimersByTime(5000)
      await wrapper.vm.$nextTick()

      expect(state(wrapper)).toBe('open')
    })

    it('stays open after the work when a step failed', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: running, streaming: true } })

      vi.useFakeTimers()

      await wrapper.setProps({ steps: failed, streaming: false })

      vi.advanceTimersByTime(5000)
      await wrapper.vm.$nextTick()

      expect(state(wrapper)).toBe('open')
      expect(wrapper.emitted('update:open')).toEqual([[true]])
    })

    it('stays open when the chat stops with a step still running', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: running, streaming: true } })

      vi.useFakeTimers()

      await wrapper.setProps({ streaming: false })

      vi.advanceTimersByTime(5000)
      await wrapper.vm.$nextTick()

      expect(state(wrapper)).toBe('open')
    })

    it('follows defaultOpen when it is mounted already failed', async () => {
      expect(state(await mountSuspended(ChatChainOfThought, { props: { steps: failed } }))).toBe('closed')
      expect(state(await mountSuspended(ChatChainOfThought, { props: { steps: failed, defaultOpen: true } }))).toBe('open')
    })

    it('stays as the reader left it', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: running, streaming: true } })

      await wrapper.find('[data-slot="trigger"]').trigger('click')

      expect(state(wrapper)).toBe('closed')

      await wrapper.setProps({ steps: failed, streaming: false })
      await wrapper.setProps({ steps: running, streaming: true })

      expect(state(wrapper)).toBe('closed')
      expect(wrapper.emitted('update:open')).toEqual([[true], [false]])
    })

    it('follows a controlled open and still emits', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: running, streaming: true, open: false } })

      expect(state(wrapper)).toBe('closed')
      expect(wrapper.emitted('update:open')).toEqual([[true]])

      await wrapper.setProps({ open: true })

      expect(state(wrapper)).toBe('open')
    })

    it('still opens and closes with its work when disabled', async () => {
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: done, disabled: true } })

      await wrapper.setProps({ steps: running, streaming: true })

      expect(state(wrapper)).toBe('open')
      expect(wrapper.find('[data-slot="trigger"]').attributes('disabled')).toBeDefined()
    })

    it('unmounts the closed steps with unmountOnHide', async () => {
      expect((await mountSuspended(ChatChainOfThought, { props })).findAll('[data-slot="step"]').length).toBe(3)
      expect((await mountSuspended(ChatChainOfThought, { props: { ...props, unmountOnHide: true } })).findAll('[data-slot="step"]').length).toBe(0)
    })
  })

  it('has no live region of its own', async () => {
    const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: failed, defaultOpen: true } })

    expect(wrapper.find('[aria-live], [role="status"], [role="alert"], [role="log"]').exists()).toBe(false)
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: [...failed, running[1]!], streaming: true } })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  describeForwarding(ChatChainOfThought, { props: { ...props, suffix: '4s', open: true }, rows: { stepLine: '[data-slot="step"]' } })
})
