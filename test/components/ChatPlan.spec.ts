import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatPlan from '../../src/runtime/components/ChatPlan.vue'
import type { ChatPlanStep } from '../../src/runtime/components/ChatPlan.vue'
import { renderEach } from '../component-render'

describe('ChatPlan', () => {
  const steps: ChatPlanStep[] = [
    { title: 'Install @base-ui/react', status: 'done' },
    { title: 'Replace the Radix imports', status: 'done' },
    { title: 'Rename asChild to render', status: 'running' },
    { title: 'Run the type checker', status: 'pending' }
  ]

  const props = {
    title: 'Plan: migrate to Base UI',
    steps
  }

  renderEach(ChatPlan, [
    // Props
    ['with title and steps', { props }],
    ['with streaming', { props: { ...props, streaming: true } }],
    ['with description', { props: { ...props, description: 'Half way' } }],
    ['with content', { props: { ...props, content: 'Move one component at a time so the app keeps building.' } }],
    ['with step description', { props: { title: props.title, steps: [{ title: 'Run the type checker', status: 'done' as const, description: '14s' }] } }],
    ['with defaultOpen false', { props: { ...props, defaultOpen: false } }],
    ['with icon', { props: { ...props, icon: 'i-lucide-list-checks' } }],
    ['with step icons', { props: { ...props, doneIcon: 'i-lucide-check', runningIcon: 'i-lucide-play', pendingIcon: 'i-lucide-minus' } }],
    ['with chevron leading', { props: { ...props, chevron: 'leading' as const } }],
    ['without steps', { props: { title: props.title } }],
    ['with class', { props: { ...props, class: 'max-w-sm' } }],
    ['with ui', { props: { ...props, content: 'Details', ui: { text: 'text-default', steps: 'gap-1', step: 'ps-1' } } }],
    // Slots
    ['with title slot', { props, slots: { title: () => 'Custom title' } }],
    ['with description slot', { props, slots: { description: ({ done, total }: { done: number, total: number }) => `${done}/${total}` } }],
    ['with content slot', { props, slots: { content: () => 'Custom details' } }],
    ['with step slot', { props, slots: { step: ({ step, index }: { step: ChatPlanStep, index: number }) => `${index + 1}. ${step.title}` } }]
  ])

  it('starts open and lists one line per step', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('open')
    expect(wrapper.findAll('[data-slot="step"]')).toHaveLength(steps.length)
  })

  it('counts the steps that are done in the description', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props })

    expect(wrapper.find('[data-slot="description"]').text()).toBe('2 of 4 done')

    await wrapper.setProps({ steps: steps.map(step => ({ ...step, status: 'done' as const })) })

    expect(wrapper.find('[data-slot="description"]').text()).toBe('4 of 4 done')
  })

  it('lets the description prop replace the count', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props: { ...props, description: 'Half way' } })

    expect(wrapper.find('[data-slot="description"]').text()).toBe('Half way')
  })

  it('maps each step status to an icon and a line status', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props: { ...props, streaming: true } })
    const lines = wrapper.findAll('[data-slot="step"]')

    expect(lines.map(line => line.attributes('data-step-status'))).toEqual(['done', 'done', 'running', 'pending'])
    expect(lines.map(line => line.attributes('data-status'))).toEqual([undefined, undefined, 'running', 'pending'])
    expect(lines.map(line => line.find('[data-slot="leadingIcon"]').classes().find(name => name.startsWith('i-lucide')))).toEqual([
      'i-lucide:circle-check',
      'i-lucide:circle-check',
      'i-lucide:circle-dot',
      'i-lucide:circle'
    ])
  })

  it('renders a running step as pending when not streaming', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props })
    const step = wrapper.findAll('[data-slot="step"]')[2]!

    expect(wrapper.find('[data-slot="root"]').attributes('data-status')).toBeUndefined()
    expect(step.attributes('data-step-status')).toBe('pending')
    expect(step.attributes('data-status')).toBe('pending')
    expect(step.find('[data-slot="line"]').classes()).toContain('opacity-60')
    expect(step.find('[data-slot="leadingIcon"]').classes()).toContain('i-lucide:circle')
    expect(step.find('[data-slot="leadingIcon"]').classes()).not.toContain('i-lucide:circle-dot')
    expect(wrapper.find('[data-slot="base"]').exists()).toBe(false)
    expect(wrapper.find('[data-slot="description"]').text()).toBe('2 of 4 done')
  })

  it('shows the running step again when streaming resumes', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props })

    await wrapper.setProps({ streaming: true })

    const step = wrapper.findAll('[data-slot="step"]')[2]!

    expect(wrapper.find('[data-slot="root"]').attributes('data-status')).toBe('running')
    expect(step.attributes('data-step-status')).toBe('running')
    expect(step.attributes('data-status')).toBe('running')
    expect(step.find('[data-slot="leadingIcon"]').classes()).toContain('i-lucide:circle-dot')
    expect(wrapper.findAll('[data-slot="base"]')).toHaveLength(2)
  })

  it('stops running once every step is done, even while streaming', async () => {
    const wrapper = await mountSuspended(ChatPlan, {
      props: { ...props, streaming: true, steps: steps.map(step => ({ ...step, status: 'done' as const })) }
    })

    expect(wrapper.find('[data-slot="root"]').attributes('data-status')).toBeUndefined()
  })

  it('keeps the plan icon while running instead of the spinner', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props: { ...props, streaming: true } })
    const icon = wrapper.find('[data-slot="line"] [data-slot="leadingIcon"]')

    expect(icon.classes()).toContain('i-lucide:route')
    expect(icon.classes()).not.toContain('animate-spin')
  })

  it('renders the content above the steps', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props: { ...props, content: 'Move one component at a time.' } })
    const body = wrapper.find('[data-slot="body"]')

    expect(body.element.firstElementChild?.getAttribute('data-slot')).toBe('text')
    expect(body.find('[data-slot="text"]').text()).toBe('Move one component at a time.')
    expect(body.find('[data-slot="steps"]').exists()).toBe(true)
  })

  it('is a plain line without steps or content', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props: { title: props.title } })

    expect(wrapper.find('[data-slot="line"]').element.tagName).toBe('SPAN')
    expect(wrapper.find('[data-slot="description"]').exists()).toBe(false)
  })

  it('collapses and emits update:open', async () => {
    const wrapper = await mountSuspended(ChatPlan, { props })

    await wrapper.find('[data-slot="line"]').trigger('click')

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
    const wrapper = await mountSuspended(ChatPlan, { props: { ...props, streaming: true, content: 'Move one component at a time.' } })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
})
