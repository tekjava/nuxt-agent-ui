import { describe, it, expect } from 'vitest'
import type { DOMWrapper } from '@vue/test-utils'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatPlan from '../../src/runtime/components/ChatPlan.vue'
import type { ChatPlanStep } from '../../src/runtime/components/ChatPlan.vue'
import { iconName, renderEach } from '../component-render'

describe('ChatPlan', () => {
  const steps: ChatPlanStep[] = [
    { text: 'Install @base-ui/react', status: 'done' },
    { text: 'Replace the Radix imports', status: 'done' },
    { text: 'Rename asChild to render', status: 'running' },
    { text: 'Run the type checker', status: 'pending' }
  ]

  const failed: ChatPlanStep[] = [
    { text: 'Install @base-ui/react', status: 'done' },
    { text: 'Replace the Radix imports', status: 'error' },
    { text: 'Run the type checker', status: 'pending' }
  ]

  const props = {
    text: 'Plan: migrate to Base UI',
    steps
  }

  const icon = (step: DOMWrapper<Element>) => iconName(step, '[data-slot="leadingIcon"]')

  renderEach(ChatPlan, [
    // Props
    ['with text and steps', { props }],
    ['with streaming', { props: { ...props, streaming: true } }],
    ['with suffix', { props: { ...props, suffix: 'Half way' } }],
    ['with progressLabel', { props: { ...props, progressLabel: '{done} sur {total}' } }],
    ['with content', { props: { ...props, content: 'Move one component at a time so the app keeps building.' } }],
    ['with step suffix', { props: { text: props.text, steps: [{ text: 'Run the type checker', status: 'done' as const, suffix: '14s' }] } }],
    ['with a failed step', { props: { text: props.text, steps: failed } }],
    ['with defaultOpen false', { props: { ...props, defaultOpen: false } }],
    ['with icon', { props: { ...props, icon: 'i-lucide-list-checks' } }],
    ['with step icons', { props: { text: props.text, steps: failed, streaming: true, doneIcon: 'i-lucide-check', runningIcon: 'i-lucide-play', pendingIcon: 'i-lucide-minus', errorIcon: 'i-lucide-x' } }],
    ['with chevron leading', { props: { ...props, chevron: 'leading' as const } }],
    ['without steps', { props: { text: props.text } }],
    ['with class', { props: { ...props, class: 'max-w-sm' } }],
    ['with ui', { props: { ...props, content: 'Details', ui: { content: 'text-default', steps: 'gap-1', step: 'ps-1' } } }],
    // Slots
    ['with content slot', { props, slots: { content: () => 'Custom details' } }]
  ])

  it('starts open and lists one line per step', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('open')
    expect(wrapper.findAll('[data-slot="step"]')).toHaveLength(steps.length)
  })

  it('counts the steps that are done in the suffix', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props })

    expect(wrapper.find('[data-slot="suffix"]').text()).toBe('2 of 4 done')

    await wrapper.setProps({ steps: steps.map(step => ({ ...step, status: 'done' as const })) })

    expect(wrapper.find('[data-slot="suffix"]').text()).toBe('4 of 4 done')
  })

  it('fills progressLabel with the step counts', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props: { ...props, progressLabel: '{done} sur {total} terminées' } })

    expect(wrapper.find('[data-slot="suffix"]').text()).toBe('2 sur 4 terminées')
  })

  it('fills a placeholder every time it appears and leaves unknown ones in place', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props: { ...props, progressLabel: '{done}/{total} ({done} done, {left} left)' } })
    const total = props.steps.length
    const done = props.steps.filter(step => step.status === 'done').length

    expect(wrapper.find('[data-slot="suffix"]').text()).toBe(`${done}/${total} (${done} done, {left} left)`)
  })

  it('lets the suffix prop replace the count', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props: { ...props, suffix: 'Half way' } })

    expect(wrapper.find('[data-slot="suffix"]').text()).toBe('Half way')
  })

  it('maps each step status onto the line while streaming', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props: { ...props, streaming: true } })
    const lines = wrapper.findAll('[data-slot="step"]')

    expect(lines.map(icon)).toEqual(['i-lucide-circle-check', 'i-lucide-circle-check', 'i-lucide-circle-dot', 'i-lucide-circle'])
    expect(lines.map(line => line.find('[data-slot="base"]').exists())).toEqual([false, false, true, false])
    expect(lines.map(line => line.find('[data-slot="trigger"]').classes().includes('opacity-60'))).toEqual([false, false, false, true])
    expect(wrapper.find('[data-step-status]').exists()).toBe(false)
  })

  it('announces the status of each step to screen readers', async () => {
    const wrapper = await mountSuspended(ChatPlan, {
      props: {
        text: 'Plan',
        streaming: true,
        steps: [
          { text: 'One', status: 'done' as const },
          { text: 'Two', status: 'error' as const },
          { text: 'Three', status: 'running' as const },
          { text: 'Four', status: 'pending' as const }
        ]
      }
    })
    const labels = () => wrapper.findAll('[data-slot="step"] [data-slot="statusLabel"]').map(label => label.text())

    expect(labels()).toEqual(['(done)', '(failed)', '(in progress)', '(not started)'])
    expect(wrapper.findAll('[data-slot="statusLabel"]').every(label => label.classes().includes('sr-only'))).toBe(true)

    await wrapper.setProps({ streaming: false })

    expect(labels()).toEqual(['(done)', '(failed)', '(not started)', '(not started)'])

    await wrapper.setProps({ doneLabel: '(terminée)', errorLabel: '(échouée)', pendingLabel: '' })

    expect(labels()).toEqual(['(terminée)', '(échouée)'])
  })

  it('renders a failed step with the error icon and color', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props: { text: props.text, steps: failed } })
    const step = wrapper.findAll('[data-slot="step"]')[1]!

    expect(icon(step)).toBe('i-lucide-circle-x')
    expect(step.find('[data-slot="trigger"]').classes()).toContain('text-error')
    expect(wrapper.find('[data-slot="suffix"]').text()).toBe('1 of 3 done')
  })

  it('passes errorIcon to failed steps', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props: { text: props.text, steps: failed, errorIcon: 'i-lucide-x' } })

    expect(icon(wrapper.findAll('[data-slot="step"]')[1]!)).toBe('i-lucide-x')
  })

  it('renders a running step as pending when not streaming', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props })
    const step = wrapper.findAll('[data-slot="step"]')[2]!

    expect(icon(step)).toBe('i-lucide-circle')
    expect(step.find('[data-slot="trigger"]').classes()).toContain('opacity-60')
    expect(wrapper.find('[data-slot="base"]').exists()).toBe(false)
    expect(wrapper.find('[data-slot="suffix"]').text()).toBe('2 of 4 done')
  })

  it('shows the running step again when streaming resumes', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props })

    await wrapper.setProps({ streaming: true })

    const step = wrapper.findAll('[data-slot="step"]')[2]!

    expect(icon(step)).toBe('i-lucide-circle-dot')
    expect(step.find('[data-slot="trigger"]').classes()).not.toContain('opacity-60')
    expect(wrapper.findAll('[data-slot="base"]')).toHaveLength(2)
  })

  it('stops shimmering once every step is done, even while streaming', async () => {
    const wrapper = await mountSuspended(ChatPlan, {
      props: { ...props, streaming: true, steps: steps.map(step => ({ ...step, status: 'done' as const })) }
    })

    expect(wrapper.find('[data-slot="base"]').exists()).toBe(false)
  })

  it('keeps the plan icon while streaming', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props: { ...props, streaming: true } })
    const leading = wrapper.find('[data-slot="trigger"] [data-slot="leadingIcon"]')

    expect(iconName(wrapper, '[data-slot="trigger"] [data-slot="leadingIcon"]')).toBe('i-lucide-route')
    expect(leading.classes()).not.toContain('animate-spin')
  })

  it('renders the content above the steps', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props: { ...props, content: 'Move one component at a time.' } })
    const body = wrapper.find('[data-slot="body"]')

    const content = body.element.firstElementChild!

    expect(content.tagName).toBe('DIV')
    expect(content.getAttribute('data-slot')).toBe('content')
    expect(content.textContent).toBe('Move one component at a time.')
    expect(body.find('[data-slot="steps"]').exists()).toBe(true)
  })

  it('is a plain line without steps or content', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props: { text: props.text } })

    expect(wrapper.find('[data-slot="trigger"]').element.tagName).toBe('SPAN')
    expect(wrapper.find('[data-slot="suffix"]').exists()).toBe(false)
  })

  it('collapses and emits update:open', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props })

    await wrapper.find('[data-slot="trigger"]').trigger('click')

    expect(wrapper.emitted('update:open')).toEqual([[false]])
    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('closed')
  })

  it('is controlled by the open prop', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props: { ...props, open: false } })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('closed')

    await wrapper.setProps({ open: true })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('open')
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props: { text: props.text, steps: [...steps, { text: 'Publish', status: 'error' }], streaming: true, content: 'Move one component at a time.' } })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
})
