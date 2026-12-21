import { describe, it, expect } from 'vitest'
import type { DOMWrapper } from '@vue/test-utils'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatQueue from '../../src/runtime/components/ChatQueue.vue'
import type { ChatQueueItem, ChatQueueSection } from '../../src/runtime/components/ChatQueue.vue'
import { iconName, renderEach } from '../component-render'
import { describeForwarding } from '../forwarding'

describe('ChatQueue', () => {
  const items: ChatQueueItem[] = [
    { text: 'Add a dark variant to the theme tokens', status: 'done' },
    { text: 'Read the theme from a cookie', status: 'running' },
    { text: 'Add a toggle to the settings page', status: 'pending' },
    { text: 'Check contrast on the charts', status: 'pending', description: 'Six charts use the old palette.' }
  ]

  const props = { items }

  // Both sections are `data-slot="section"`, so a section is told apart by its icon
  const sectionIcons: Record<string, string> = { todo: 'i-lucide-list-todo', completed: 'i-lucide-list-checks' }
  const section = (wrapper: { find: (selector: string) => DOMWrapper<Element>, findAll: (selector: string) => DOMWrapper<Element>[] }, key: string) => wrapper.findAll('[data-slot="section"]').find(line => icon(line) === sectionIcons[key]) ?? wrapper.find('[data-slot="missing"]')
  const both: ChatQueueSection[] = ['todo', 'completed']
  const states = (wrapper: { findAll: (selector: string) => DOMWrapper<Element>[] }) => wrapper.findAll('[data-slot="section"]').map(line => line.attributes('data-state'))
  const icon = (line: DOMWrapper<Element>) => iconName(line, '[data-slot="leadingIcon"]')

  renderEach(ChatQueue, [
    // Props
    ['with items', { props }],
    ['with streaming', { props: { ...props, streaming: true } }],
    ['with todoLabel and completedLabel', { props: { ...props, todoLabel: '{count} à faire', completedLabel: '{count} terminées' } }],
    ['with defaultValue for both sections', { props: { ...props, defaultValue: both } }],
    ['with an empty defaultValue', { props: { ...props, defaultValue: [] } }],
    ['with defaultValue for Completed only', { props: { ...props, defaultValue: ['completed' as const] } }],
    ['with modelValue', { props: { ...props, modelValue: ['completed' as const] } }],
    ['with item suffix', { props: { items: [{ text: 'Redirect the old addresses', status: 'done' as const, suffix: '14s' }], defaultValue: both } }],
    ['with section icons', { props: { ...props, todoIcon: 'i-lucide-list', completedIcon: 'i-lucide-check-check' } }],
    ['with item icons', { props: { ...props, streaming: true, defaultValue: both, pendingIcon: 'i-lucide-minus', runningIcon: 'i-lucide-play', doneIcon: 'i-lucide-check' } }],
    ['with chevron leading', { props: { ...props, chevron: 'leading' as const } }],
    ['with only todos', { props: { items: items.slice(1) } }],
    ['with only completed', { props: { items: items.slice(0, 1) } }],
    ['without items', {}],
    ['with class', { props: { ...props, class: 'max-w-sm' } }],
    ['with ui', { props: { ...props, ui: { section: 'ps-1', items: 'gap-1', item: 'ps-2' } } }],
    // Slots
    ['with description slot', { props, slots: { description: ({ item }: { item: ChatQueueItem }) => `About: ${item.text}` } }]
  ])

  it('splits the todos into a To do and a Completed section', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props: { ...props, defaultValue: both } })

    expect(wrapper.findAll('[data-slot="section"]')).toHaveLength(2)
    expect(section(wrapper, 'todo').find('[data-slot="label"]').text()).toBe('To do (3)')
    expect(section(wrapper, 'completed').find('[data-slot="label"]').text()).toBe('Completed (1)')
    expect(section(wrapper, 'todo').findAll('[data-slot="item"]')).toHaveLength(3)
    expect(section(wrapper, 'completed').findAll('[data-slot="item"]')).toHaveLength(1)
  })

  it('starts with To do open and Completed closed', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props })

    expect(section(wrapper, 'todo').attributes('data-state')).toBe('open')
    expect(section(wrapper, 'completed').attributes('data-state')).toBe('closed')
  })

  it('opens the sections named in defaultValue', async () => {
    const open = await mountSuspended(ChatQueue, { props: { ...props, defaultValue: both } })
    const closed = await mountSuspended(ChatQueue, { props: { ...props, defaultValue: [] } })
    const completed = await mountSuspended(ChatQueue, { props: { ...props, defaultValue: ['completed'] } })

    expect(states(open)).toEqual(['open', 'open'])
    expect(states(closed)).toEqual(['closed', 'closed'])
    expect(states(completed)).toEqual(['closed', 'open'])
  })

  it('emits update:modelValue with the open sections, To do first', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props: { ...props, defaultValue: both } })

    await section(wrapper, 'completed').find('[data-slot="trigger"]').trigger('click')
    await section(wrapper, 'todo').find('[data-slot="trigger"]').trigger('click')
    await section(wrapper, 'todo').find('[data-slot="trigger"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[['todo']], [[]], [['todo']]])
    expect(states(wrapper)).toEqual(['open', 'closed'])
  })

  it('is controlled by modelValue', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props: { ...props, modelValue: [] } })

    expect(states(wrapper)).toEqual(['closed', 'closed'])

    await section(wrapper, 'todo').find('[data-slot="trigger"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[['todo']]])
    expect(states(wrapper)).toEqual(['closed', 'closed'])

    await wrapper.setProps({ modelValue: ['completed'] })

    expect(states(wrapper)).toEqual(['closed', 'open'])
  })

  it('lets modelValue win over defaultValue', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props: { ...props, defaultValue: both, modelValue: ['todo'] } })

    expect(states(wrapper)).toEqual(['open', 'closed'])
  })

  it('remembers that Completed is open while it has no todos', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props: { ...props, defaultValue: both } })

    await wrapper.setProps({ items: items.slice(1) })

    expect(section(wrapper, 'completed').exists()).toBe(false)

    await wrapper.setProps({ items })

    expect(section(wrapper, 'completed').attributes('data-state')).toBe('open')
  })

  it('keeps Completed closed when it appears after mount, and opens it when defaultValue names it', async () => {
    const pending = items.map(item => ({ ...item, status: 'pending' as const }))
    const wrapper = await mountSuspended(ChatQueue, { props: { items: pending, streaming: true } })

    expect(section(wrapper, 'completed').exists()).toBe(false)

    await wrapper.setProps({ items: [{ ...pending[0]!, status: 'done' as const }, ...pending.slice(1)] })

    expect(states(wrapper)).toEqual(['open', 'closed'])

    const named = await mountSuspended(ChatQueue, { props: { items: pending, streaming: true, defaultValue: both } })

    await named.setProps({ items: [{ ...pending[0]!, status: 'done' as const }, ...pending.slice(1)] })

    expect(states(named)).toEqual(['open', 'open'])
  })

  it('keeps Completed closed when it appears after mount and defaultValue leaves it out', async () => {
    const pending = items.map(item => ({ ...item, status: 'pending' as const }))
    const wrapper = await mountSuspended(ChatQueue, { props: { items: pending, streaming: true, defaultValue: ['todo'] } })

    expect(section(wrapper, 'completed').exists()).toBe(false)

    await wrapper.setProps({ items: [{ ...pending[0]!, status: 'done' as const }, ...pending.slice(1)] })

    expect(section(wrapper, 'completed').attributes('data-state')).toBe('closed')
    expect(section(wrapper, 'todo').attributes('data-state')).toBe('open')
  })

  it('keeps Completed closed when every todo is done and To do goes away', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props: { ...props, streaming: true, defaultValue: ['todo'] } })

    await wrapper.setProps({ items: items.map(item => ({ ...item, status: 'done' as const })), streaming: false })

    expect(section(wrapper, 'todo').exists()).toBe(false)
    expect(section(wrapper, 'completed').attributes('data-state')).toBe('closed')
  })

  it('opens a Completed section that appears after mount when defaultValue names it', async () => {
    const pending = items.map(item => ({ ...item, status: 'pending' as const }))
    const wrapper = await mountSuspended(ChatQueue, { props: { items: pending, defaultValue: both } })

    await wrapper.setProps({ items })

    expect(section(wrapper, 'completed').attributes('data-state')).toBe('open')
  })

  it('does not render a section with no todos', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props: { items: items.slice(1) } })

    expect(section(wrapper, 'todo').exists()).toBe(true)
    expect(section(wrapper, 'completed').exists()).toBe(false)

    await wrapper.setProps({ items: items.slice(0, 1) })

    expect(section(wrapper, 'todo').exists()).toBe(false)
    expect(section(wrapper, 'completed').exists()).toBe(true)
  })

  it('renders nothing but the root without items', async () => {
    const wrapper = await mountSuspended(ChatQueue)

    expect(wrapper.find('[data-slot="root"]').exists()).toBe(true)
    expect(wrapper.find('[data-slot="section"]').exists()).toBe(false)
  })

  it('maps each status onto an icon while streaming', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props: { ...props, streaming: true, defaultValue: both } })

    expect(section(wrapper, 'todo').findAll('[data-slot="item"]').map(icon)).toEqual(['i-lucide-circle-dot', 'i-lucide-circle', 'i-lucide-circle'])
    expect(section(wrapper, 'completed').findAll('[data-slot="item"]').map(icon)).toEqual(['i-lucide-circle-check'])
    expect(iconName(section(wrapper, 'todo'), '[data-slot="leadingIcon"]')).toBe('i-lucide-list-todo')
    expect(iconName(section(wrapper, 'completed'), '[data-slot="leadingIcon"]')).toBe('i-lucide-list-checks')
  })

  it('shimmers the running todo only while streaming', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props: { ...props, streaming: true } })
    const running = () => section(wrapper, 'todo').findAll('[data-slot="item"]')[0]!

    expect(running().find('[data-slot="base"]').text()).toBe('Read the theme from a cookie')
    expect(wrapper.findAll('[data-slot="base"]')).toHaveLength(1)

    await wrapper.setProps({ streaming: false })

    expect(wrapper.find('[data-slot="base"]').exists()).toBe(false)
    expect(icon(running())).toBe('i-lucide-circle')
    expect(running().find('[data-slot="label"]').text()).toBe('Read the theme from a cookie')
  })

  it('announces the status of each todo to screen readers', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props: { ...props, streaming: true, defaultValue: both } })
    const status = (key: string) => section(wrapper, key).findAll('[data-slot="item"]').map(item => item.find('[data-slot="statusLabel"]').text())

    expect(status('completed')).toEqual(['(done)'])
    expect(status('todo')).toEqual(['(in progress)', '(not started)', '(not started)'])
    expect(wrapper.findAll('[data-slot="statusLabel"]').every(label => label.classes().includes('sr-only'))).toBe(true)
    expect(wrapper.findAll('[data-slot="section"] > [data-slot="trigger"] [data-slot="statusLabel"]')).toHaveLength(0)
  })

  it('announces a todo left running as not started once streaming stopped', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props })

    expect(section(wrapper, 'todo').findAll('[data-slot="statusLabel"]').map(label => label.text())).toEqual(['(not started)', '(not started)', '(not started)'])
  })

  it('takes the status labels as props and drops an empty one', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props: { ...props, streaming: true, defaultValue: both, pendingLabel: '(pas commencée)', runningLabel: '(en cours)', doneLabel: '' } })

    expect(wrapper.findAll('[data-slot="statusLabel"]').map(label => label.text())).toEqual(['(en cours)', '(pas commencée)', '(pas commencée)'])
  })

  it('keeps the todos in the DOM while a section is closed, and removes them with unmountOnHide', async () => {
    const kept = await mountSuspended(ChatQueue, { props: { ...props, defaultValue: ['todo'] } })
    const removed = await mountSuspended(ChatQueue, { props: { ...props, defaultValue: ['todo'], unmountOnHide: true } })

    expect(section(kept, 'completed').findAll('[data-slot="item"]')).toHaveLength(1)
    expect(section(removed, 'completed').findAll('[data-slot="item"]')).toHaveLength(0)
  })

  it('does not dim pending todos', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props })

    expect(wrapper.findAll('[data-slot="item"] [data-slot="trigger"]').some(trigger => trigger.classes().includes('opacity-60'))).toBe(false)
  })

  it('moves a todo to Completed when it is done', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props: { ...props, defaultValue: both } })

    await wrapper.setProps({ items: items.map(item => ({ ...item, status: 'done' as const })) })

    expect(section(wrapper, 'todo').exists()).toBe(false)
    expect(section(wrapper, 'completed').find('[data-slot="label"]').text()).toBe('Completed (4)')
    expect(section(wrapper, 'completed').findAll('[data-slot="item"]')).toHaveLength(4)
  })

  it('fills {count} every time it appears and leaves unknown placeholders in place', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props: { ...props, todoLabel: '{count} of {total}, {count} left' } })

    expect(section(wrapper, 'todo').find('[data-slot="label"]').text()).toBe('3 of {total}, 3 left')
  })

  it('fills the labels with the counts', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props: { ...props, todoLabel: '{count} à faire', completedLabel: '{count} terminée' } })

    expect(section(wrapper, 'todo').find('[data-slot="label"]').text()).toBe('3 à faire')
    expect(section(wrapper, 'completed').find('[data-slot="label"]').text()).toBe('1 terminée')
  })

  it('expands a todo that has a description and leaves the others as plain lines', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props })
    const todos = section(wrapper, 'todo').findAll('[data-slot="item"]')

    expect(todos.map(todo => todo.find('[data-slot="trigger"]').element.tagName)).toEqual(['SPAN', 'SPAN', 'BUTTON'])

    await todos[2]!.find('[data-slot="trigger"]').trigger('click')

    expect(todos[2]!.attributes('data-state')).toBe('open')
    expect(todos[2]!.find('[data-slot="body"]').text()).toBe('Six charts use the old palette.')
  })

  it('passes the item and its index in items to the description slot', async () => {
    const wrapper = await mountSuspended(ChatQueue, {
      props: { ...props, unmountOnHide: false },
      slots: { description: ({ item, index }: { item: ChatQueueItem, index: number }) => `${index}: ${item.description}` }
    })

    expect(wrapper.find('[data-slot="item"] [data-slot="body"]').text()).toBe('3: Six charts use the old palette.')
  })

  it('collapses a section when its line is clicked', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props })

    await section(wrapper, 'todo').find('[data-slot="trigger"]').trigger('click')

    expect(section(wrapper, 'todo').attributes('data-state')).toBe('closed')
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(ChatQueue, { props: { ...props, streaming: true, defaultValue: both } })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  // The queue is a list of sections with no line of its own, so it has no header keys and no actions slot
  it('is inline by default and gives variant to its section lines, whose items stay inline', async () => {
    const items = [{ text: 'Redirect the old addresses', status: 'done' as const }, { text: 'Write the tests', status: 'pending' as const }]
    const inline = await mountSuspended(ChatQueue, { props: { items, defaultValue: ['todo', 'completed'] } })
    const card = await mountSuspended(ChatQueue, { props: { items, variant: 'card', defaultValue: ['todo', 'completed'] } })

    expect(inline.findAll('.ring')).toHaveLength(0)
    expect(card.findAll('.ring')).toHaveLength(2)
    expect(card.findAll('[data-slot="section"]').every(section => section.classes().includes('ring'))).toBe(true)
  })

  describeForwarding(ChatQueue, { props, header: false, rows: { sectionLine: '[data-slot="section"]', itemLine: '[data-slot="item"]' } })
})
