import { afterEach, describe, it, expect, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatTask from '../../src/runtime/components/ChatTask.vue'
import type { ChatTaskStep } from '../../src/runtime/components/ChatTask.vue'
import { iconName, renderEach, labelText } from '../component-render'
import { describeForwarding } from '../forwarding'

describe('ChatTask', () => {
  const done: ChatTaskStep[] = [
    { text: 'Listed app/pages' },
    { text: 'Read nuxt.config.ts', icon: 'i-lucide-file-text', suffix: '48 lines' },
    { text: 'Read public/robots.txt', to: '/files/public/robots.txt' }
  ]

  const running: ChatTaskStep[] = [
    { text: 'Listed app/pages', status: 'done' },
    { text: 'Reading nuxt.config.ts', status: 'running' }
  ]

  const failed: ChatTaskStep[] = [
    { text: 'Edited nuxt.config.ts', status: 'done' },
    { text: 'Could not edit public/robots.txt', status: 'error' }
  ]

  const props = {
    text: 'Found the project files',
    steps: done
  }

  const state = (wrapper: { find: (selector: string) => { attributes: (key: string) => string | undefined } }) => wrapper.find('[data-slot="root"]').attributes('data-state')
  const icon = (wrapper: Parameters<typeof iconName>[0]) => iconName(wrapper, '[data-slot="trigger"] [data-slot="leadingIcon"]')

  afterEach(() => {
    vi.useRealTimers()
  })

  renderEach(ChatTask, [
    // Props
    ['with text and steps', { props }],
    ['with suffix', { props: { ...props, suffix: '12s' } }],
    ['with defaultOpen', { props: { ...props, defaultOpen: true } }],
    ['with a running step while streaming', { props: { text: 'Finding the project files', steps: running, streaming: true } }],
    ['with a running step after streaming stopped', { props: { text: 'Finding the project files', steps: running, defaultOpen: true } }],
    ['with a failed step', { props: { text: 'Failed to update the page metadata', steps: failed, defaultOpen: true } }],
    ['with autoOpen false', { props: { text: 'Finding the project files', steps: running, streaming: true, autoOpen: false } }],
    ['with icon', { props: { ...props, icon: 'i-lucide-folder-search' } }],
    ['with loadingIcon', { props: { text: 'Finding the project files', steps: running, streaming: true, loadingIcon: 'i-lucide-loader' } }],
    ['with errorIcon', { props: { text: 'Failed to update the page metadata', steps: failed, defaultOpen: true, errorIcon: 'i-lucide-circle-alert' } }],
    ['with chevron leading', { props: { ...props, chevron: 'leading' as const } }],
    ['without steps', { props: { text: props.text } }],
    ['with class', { props: { ...props, class: 'max-w-sm' } }],
    ['with ui', { props: { ...props, defaultOpen: true, ui: { steps: 'gap-1', step: 'ps-1' } } }]
  ])

  it('lists one line per step', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { ...props, defaultOpen: true } })

    expect(wrapper.findAll('[data-slot="step"]').map(step => labelText(step))).toEqual(done.map(step => step.text))
  })

  it('renders a step with to as a link and passes its icon and suffix', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { ...props, defaultOpen: true } })
    const steps = wrapper.findAll('[data-slot="step"]')

    expect(steps[2]!.find('[data-slot="trigger"]').element.tagName).toBe('A')
    expect(steps[2]!.find('[data-slot="trigger"]').attributes('href')).toBe('/files/public/robots.txt')
    expect(iconName(steps[1]!, '[data-slot="leadingIcon"]')).toBe('i-lucide-file-text')
    expect(steps[1]!.find('[data-slot="suffix"]').text()).toBe('48 lines')
    expect(iconName(steps[0]!, '[data-slot="leadingIcon"]')).toBe('i-lucide-circle-check')
  })

  it('gives every step an icon, so the text of the steps is in one column: done, running and failed', async () => {
    const steps = [{ text: 'Listed app/pages' }, { text: 'Read nuxt.config.ts', icon: 'i-lucide-file-text' }, { text: 'Could not read public/robots.txt', status: 'error' as const }, { text: 'Reading server/routes', status: 'running' as const }]
    const streaming = await mountSuspended(ChatTask, { props: { text: 'Looking at the routes', steps, streaming: true, icon: 'i-lucide-check', defaultOpen: true } })
    const names = (wrapper: typeof streaming) => wrapper.findAll('[data-slot="step"]').map(step => iconName(step, '[data-slot="leadingIcon"]'))

    expect(names(streaming)).toEqual(['i-lucide-check', 'i-lucide-file-text', 'i-lucide-circle-x', 'i-lucide-loader-circle'])
    expect(streaming.findAll('[data-slot="step"]')[3]!.find('[data-slot="leadingIcon"]').classes()).toContain('animate-spin')

    // Stopped: the step left running reads as failed, and still has an icon
    const stopped = await mountSuspended(ChatTask, { props: { text: 'Looking at the routes', steps, defaultOpen: true } })

    expect(names(stopped)).toEqual(['i-lucide-circle-check', 'i-lucide-file-text', 'i-lucide-circle-x', 'i-lucide-circle-x'])
    expect(stopped.findAll('[data-slot="step"]').every(step => step.find('[data-slot="leading"]').exists())).toBe(true)
  })

  it('is done and closed when every step is done', async () => {
    const wrapper = await mountSuspended(ChatTask, { props })

    expect(state(wrapper)).toBe('closed')
    expect(icon(wrapper)).toBe('i-lucide-circle-check')
    expect(wrapper.find('[data-slot="trigger"]').classes()).not.toContain('text-error')
    expect(wrapper.find('[data-slot="base"]').exists()).toBe(false)
  })

  it('is running while a step runs and the task streams', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Finding the project files', steps: running, streaming: true } })
    const leading = wrapper.find('[data-slot="trigger"] [data-slot="leadingIcon"]')

    expect(icon(wrapper)).toBe('i-lucide-loader-circle')
    expect(leading.classes()).toContain('animate-spin')
    expect(wrapper.find('[data-slot="trigger"] [data-slot="base"]').text()).toBe('Finding the project files')
    expect(wrapper.find('[data-slot="step"] [data-slot="base"]').text()).toBe('Reading nuxt.config.ts')
  })

  it('shows a step left running as failed once streaming stopped', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Finding the project files', steps: running, streaming: true } })

    await wrapper.setProps({ streaming: false })

    const step = wrapper.findAll('[data-slot="step"]')[1]!

    expect(icon(wrapper)).toBe('i-lucide-circle-x')
    expect(wrapper.find('[data-slot="trigger"]').classes()).toContain('text-error')
    expect(step.find('[data-slot="trigger"]').classes()).toContain('text-error')
    expect(wrapper.find('[data-slot="base"]').exists()).toBe(false)
  })

  it('lets a failed step win over a running one', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Updating the page metadata', steps: [...failed, ...running], streaming: true } })

    expect(icon(wrapper)).toBe('i-lucide-circle-x')
    expect(wrapper.find('[data-slot="trigger"]').classes()).toContain('text-error')
    expect(wrapper.find('[data-slot="trigger"]').find('[data-slot="base"]').exists()).toBe(false)
    expect(wrapper.findAll('[data-slot="step"]')[3]!.find('[data-slot="base"]').exists()).toBe(true)
    expect(state(wrapper)).toBe('closed')
  })

  it('opens when the task starts streaming and emits update:open', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Finding the project files', steps: [] } })

    expect(state(wrapper)).toBe('closed')

    await wrapper.setProps({ streaming: true })

    expect(wrapper.emitted('update:open')).toEqual([[true]])

    await wrapper.setProps({ steps: running })

    expect(state(wrapper)).toBe('open')
    expect(wrapper.emitted('update:open')).toEqual([[true]])
  })

  it('stays closed through the next step when the reader closed it during the first', async () => {
    const first: ChatTaskStep[] = [{ text: 'Reading nuxt.config.ts', status: 'running' }]
    const second: ChatTaskStep[] = [{ text: 'Read nuxt.config.ts' }, { text: 'Editing public/robots.txt', status: 'running' }]
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Finding the project files', steps: first, streaming: true } })

    await wrapper.find('[data-slot="trigger"]').trigger('click')

    expect(state(wrapper)).toBe('closed')

    await wrapper.setProps({ steps: [{ text: 'Read nuxt.config.ts' }] })
    await wrapper.setProps({ steps: second })

    expect(state(wrapper)).toBe('closed')
    expect(wrapper.emitted('update:open')).toEqual([[true], [false]])
  })

  it('does not close or reopen in a gap between steps longer than autoCloseDelay', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Finding the project files', steps: running, streaming: true } })

    vi.useFakeTimers()

    await wrapper.setProps({ steps: done })

    vi.advanceTimersByTime(5000)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('open')

    await wrapper.setProps({ steps: [...done, { text: 'Reading app/robots.ts', status: 'running' as const }] })

    vi.advanceTimersByTime(5000)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('open')
    expect(wrapper.emitted('update:open')).toEqual([[true]])
  })

  it('stays as the reader left it in a later run', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Finding the project files', steps: running, streaming: true } })

    await wrapper.find('[data-slot="trigger"]').trigger('click')
    await wrapper.setProps({ steps: done, streaming: false })
    await wrapper.setProps({ steps: running, streaming: true })

    expect(state(wrapper)).toBe('closed')
    expect(wrapper.emitted('update:open')).toEqual([[true], [false]])
  })

  it('does not open in a later run when the reader toggled it between runs', async () => {
    const wrapper = await mountSuspended(ChatTask, { props })

    await wrapper.find('[data-slot="trigger"]').trigger('click')
    await wrapper.find('[data-slot="trigger"]').trigger('click')
    await wrapper.setProps({ steps: running, streaming: true })

    expect(state(wrapper)).toBe('closed')
  })

  it('starts open when mounted while running', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Finding the project files', steps: running, streaming: true } })

    expect(state(wrapper)).toBe('open')
  })

  it('does not open by itself with autoOpen false', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Finding the project files', steps: running, streaming: true, autoOpen: false } })

    expect(state(wrapper)).toBe('closed')
    expect(wrapper.emitted('update:open')).toBeUndefined()
  })

  it('closes after autoCloseDelay once the work ends', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Finding the project files', steps: running, streaming: true } })

    vi.useFakeTimers()

    await wrapper.setProps({ text: 'Found the project files', steps: done, streaming: false })

    vi.advanceTimersByTime(499)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('open')

    vi.advanceTimersByTime(1)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('closed')
    expect(wrapper.emitted('update:open')).toEqual([[true], [false]])
  })

  it('stays open when a step fails', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Updating the page metadata', steps: running, streaming: true } })

    vi.useFakeTimers()

    await wrapper.setProps({ text: 'Failed to update the page metadata', steps: failed, streaming: false })

    vi.advanceTimersByTime(5000)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('open')
    expect(wrapper.emitted('update:open')).toEqual([[true]])
  })

  it('stays open when the task stops with a step still running', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Finding the project files', steps: running, streaming: true } })

    vi.useFakeTimers()

    await wrapper.setProps({ streaming: false })

    vi.advanceTimersByTime(5000)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('open')
  })

  it('opens when a step fails on a task that was closed', async () => {
    const wrapper = await mountSuspended(ChatTask, { props })

    expect(state(wrapper)).toBe('closed')

    await wrapper.setProps({ steps: failed })

    expect(state(wrapper)).toBe('open')
    expect(wrapper.emitted('update:open')).toEqual([[true]])
  })

  it('opens again when a failure arrives after the close fired', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Updating the page metadata', steps: running, streaming: true } })

    vi.useFakeTimers()

    await wrapper.setProps({ steps: done, streaming: false })
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('closed')

    await wrapper.setProps({ steps: failed })

    expect(state(wrapper)).toBe('open')
    expect(wrapper.emitted('update:open')).toEqual([[true], [false], [true]])
  })

  it('still lets the reader close a failed task', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Updating the page metadata', steps: running, streaming: true } })

    await wrapper.setProps({ steps: failed, streaming: false })
    await wrapper.find('[data-slot="trigger"]').trigger('click')

    expect(state(wrapper)).toBe('closed')
  })

  it('waits for a custom autoCloseDelay', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Finding the project files', steps: running, streaming: true, autoCloseDelay: 2000 } })

    vi.useFakeTimers()

    await wrapper.setProps({ steps: done, streaming: false })

    vi.advanceTimersByTime(1999)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('open')

    vi.advanceTimersByTime(1)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('closed')
  })

  it('stays open with autoCloseDelay 0', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Finding the project files', steps: running, streaming: true, autoCloseDelay: 0 } })

    vi.useFakeTimers()

    await wrapper.setProps({ steps: done, streaming: false })

    vi.advanceTimersByTime(5000)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('open')
  })

  it('does not close by itself once the reader toggled it', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Finding the project files', steps: running, streaming: true } })

    vi.useFakeTimers()

    await wrapper.find('[data-slot="trigger"]').trigger('click')
    await wrapper.find('[data-slot="trigger"]').trigger('click')

    expect(state(wrapper)).toBe('open')

    await wrapper.setProps({ steps: done, streaming: false })

    vi.advanceTimersByTime(5000)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('open')
  })

  it('cancels a waiting close when the work starts again', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Finding the project files', steps: running, streaming: true } })

    vi.useFakeTimers()

    await wrapper.setProps({ steps: done, streaming: false })
    vi.advanceTimersByTime(300)
    await wrapper.setProps({ steps: [...done, { text: 'Reading app/robots.ts', status: 'running' as const }], streaming: true })

    vi.advanceTimersByTime(5000)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('open')
  })

  it('starts as defaultOpen says when it is not running', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { ...props, defaultOpen: true } })

    expect(state(wrapper)).toBe('open')
    expect(wrapper.emitted('update:open')).toBeUndefined()
  })

  it('toggles on click and emits update:open', async () => {
    const wrapper = await mountSuspended(ChatTask, { props })

    await wrapper.find('[data-slot="trigger"]').trigger('click')

    expect(state(wrapper)).toBe('open')
    expect(wrapper.emitted('update:open')).toEqual([[true]])
  })

  it('is controlled by the open prop', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Finding the project files', steps: running, streaming: true, open: false } })

    expect(state(wrapper)).toBe('closed')
    expect(wrapper.emitted('update:open')).toEqual([[true]])

    await wrapper.setProps({ open: true })

    expect(state(wrapper)).toBe('open')
  })

  it('does not toggle on click when disabled, and still opens and closes with the work', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { ...props, disabled: true } })

    expect(wrapper.find('[data-slot="trigger"]').attributes('disabled')).toBeDefined()

    await wrapper.find('[data-slot="trigger"]').trigger('click')

    expect(state(wrapper)).toBe('closed')
    expect(wrapper.emitted('update:open')).toBeUndefined()

    await wrapper.setProps({ steps: running, streaming: true })

    expect(state(wrapper)).toBe('open')

    vi.useFakeTimers()

    await wrapper.setProps({ steps: done, streaming: false })
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('closed')
  })

  it('keeps the steps in the DOM while closed, and removes them with unmountOnHide', async () => {
    const kept = await mountSuspended(ChatTask, { props })
    const removed = await mountSuspended(ChatTask, { props: { ...props, unmountOnHide: true } })

    expect(kept.findAll('[data-slot="step"]')).toHaveLength(3)
    expect(removed.findAll('[data-slot="step"]')).toHaveLength(0)

    await removed.find('[data-slot="trigger"]').trigger('click')

    expect(removed.findAll('[data-slot="step"]')).toHaveLength(3)
  })

  it('has a native button as its trigger, so Enter and Space toggle it', async () => {
    const wrapper = await mountSuspended(ChatTask, { props })
    const trigger = wrapper.find('[data-slot="trigger"]')

    expect(trigger.element.tagName).toBe('BUTTON')
    expect(trigger.attributes('type')).toBe('button')
    expect(trigger.attributes('tabindex')).toBeUndefined()
    expect(trigger.attributes('aria-expanded')).toBe('false')

    await trigger.trigger('click')

    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(trigger.attributes('aria-controls')).toBe(wrapper.find('[data-slot="content"]').attributes('id'))
  })

  it('is a plain line without steps', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: props.text } })

    expect(wrapper.find('[data-slot="trigger"]').element.tagName).toBe('SPAN')
    expect(wrapper.find('[data-slot="steps"]').exists()).toBe(false)
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(ChatTask, { props: { text: 'Finding the project files', steps: running, streaming: true } })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  describeForwarding(ChatTask, { props: { ...props, suffix: '3 steps', open: true }, rows: { stepLine: '[data-slot="step"]' } })
})
