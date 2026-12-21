import { describe, it, expect, vi } from 'vitest'
import { h } from 'vue'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatSubagent from '../../src/runtime/components/ChatSubagent.vue'
import ChatTerminal from '../../src/runtime/components/ChatTerminal.vue'
import type { ChatTraceItem } from '../../src/runtime/components/ChatTrace.vue'
import { iconName, renderEach } from '../component-render'
import { describeForwarding } from '../forwarding'

describe('ChatSubagent', () => {
  const items: ChatTraceItem[] = [
    { text: 'Ran grep -rn sendDigest server', icon: 'i-lucide-terminal', content: 'server/tasks/digest.ts:21:  await sendDigest(row.email, row.topic)' },
    { text: 'Ran ls public/images | wc -l', icon: 'i-lucide-terminal' }
  ]

  const props = {
    text: 'Ran the log reader',
    items,
    result: 'The cache is keyed on the commit SHA.'
  }

  const details = {
    model: 'anthropic/claude-haiku-5-5',
    tools: ['runCommand', 'readFile'],
    prompt: 'Find out why image optimization reruns on every deploy.'
  }

  const state = (wrapper: { find: (selector: string) => { attributes: (key: string) => string | undefined } }) => wrapper.find('[data-slot="root"]').attributes('data-state')
  const inner = '[data-slot="body"] > [data-slot="wrapper"]'
  const icon = (wrapper: Parameters<typeof iconName>[0]) => iconName(wrapper, '[data-slot="trigger"] [data-slot="leadingIcon"]')

  renderEach(ChatSubagent, [
    // Props
    ['with text, items and result', { props }],
    ['with suffix', { props: { ...props, suffix: '48s' } }],
    ['with model, tools and prompt', { props: { ...props, ...details } }],
    ['with loading and streaming', { props: { text: 'Running the log reader', items, loading: true, streaming: true } }],
    ['with error', { props: { text: 'The log reader stopped', items, error: true } }],
    ['with defaultOpen false', { props: { ...props, defaultOpen: false } }],
    ['with icon', { props: { ...props, icon: 'i-lucide-bot' } }],
    ['with loadingIcon', { props: { text: 'Running the log reader', loading: true, loadingIcon: 'i-lucide-loader' } }],
    ['with errorIcon', { props: { text: 'The log reader stopped', error: true, errorIcon: 'i-lucide-circle-alert' } }],
    ['with chevron leading', { props: { ...props, chevron: 'leading' as const } }],
    ['with only a result', { props: { text: props.text, result: props.result } }],
    ['without content', { props: { text: props.text } }],
    ['with class', { props: { ...props, class: 'max-w-sm' } }],
    ['with ui', { props: { ...props, ...details, ui: { wrapper: 'gap-2', badges: 'gap-1', model: 'uppercase', tool: 'font-sans', prompt: 'italic', items: 'gap-1', result: 'text-default' } } }],
    // Slots
    ['with prompt slot', { props, slots: { prompt: () => 'Custom prompt' } }],
    ['with default slot', { props: { text: props.text }, slots: { default: () => h(ChatTerminal, { command: 'ls', output: 'README.md' }) } }],
    ['with content slot', { props, slots: { content: ({ item }: { item: ChatTraceItem }) => `Output of: ${item.text}` } }],
    ['with result slot', { props, slots: { result: () => 'Custom result' } }]
  ])

  it('starts open and shows the tool calls above the result', async () => {
    const wrapper = await mountSuspended(ChatSubagent, { props })
    const content = wrapper.find(inner)

    expect(state(wrapper)).toBe('open')
    expect(Array.from(content.element.children).map(child => child.getAttribute('data-slot'))).toEqual(['items', 'result'])
    expect(content.findAll('[data-slot="label"]').map(label => label.text())).toEqual(items.map(item => item.text))
    expect(content.find('[data-slot="result"]').text()).toBe('The cache is keyed on the commit SHA.')
  })

  it('puts the badges and the prompt above the tool calls', async () => {
    const wrapper = await mountSuspended(ChatSubagent, { props: { ...props, ...details } })
    const content = wrapper.find(inner)

    expect(Array.from(content.element.children).map(child => child.getAttribute('data-slot'))).toEqual(['badges', 'prompt', 'items', 'result'])
    expect(content.find('[data-slot="badges"]').text()).toContain('anthropic/claude-haiku-5-5')
    expect(content.find('[data-slot="badges"]').text()).toContain('runCommand')
    expect(content.find('[data-slot="badges"]').text()).toContain('readFile')
    expect(content.find('[data-slot="badges"]').element.children).toHaveLength(3)
    expect(content.find('[data-slot="prompt"]').text()).toBe(details.prompt)
  })

  it('renders a tool name that repeats once per entry', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = await mountSuspended(ChatSubagent, { props: { text: props.text, tools: ['readFile', 'runCommand', 'readFile'] } })

    expect(wrapper.findAll('[data-slot="tool"]').map(tool => tool.text())).toEqual(['readFile', 'runCommand', 'readFile'])

    // Vue reports duplicate keys when a keyed list is patched
    await wrapper.setProps({ tools: ['runCommand', 'readFile', 'readFile', 'search'] })

    expect(wrapper.findAll('[data-slot="tool"]').map(tool => tool.text())).toEqual(['runCommand', 'readFile', 'readFile', 'search'])
    expect(warn.mock.calls.flat().filter(message => String(message).includes('Duplicate key'))).toEqual([])

    warn.mockRestore()
  })

  it('renders the tools in a monospace font', async () => {
    const wrapper = await mountSuspended(ChatSubagent, { props: { text: props.text, model: details.model, tools: ['runCommand'] } })
    const [model, tool] = Array.from(wrapper.find('[data-slot="badges"]').element.children)

    expect(model!.classList.contains('font-mono')).toBe(false)
    expect(tool!.classList.contains('font-mono')).toBe(true)
  })

  it('renders the model and the tools as badges of Nuxt UI at their default size, the model filled and the tools outlined', async () => {
    const wrapper = await mountSuspended(ChatSubagent, { props: { text: props.text, model: details.model, tools: ['runCommand'] } })
    const [model, tool] = Array.from(wrapper.find('[data-slot="badges"]').element.children).map(badge => Array.from(badge.classList))

    for (const classes of [model!, tool!]) {
      expect(classes).toEqual(expect.arrayContaining(['text-xs', 'font-medium', 'rounded-md', 'px-2', 'py-1']))
      expect(classes.filter(name => ['rounded-full', 'py-0.5'].includes(name))).toEqual([])
    }

    expect(model!).toContain('bg-elevated')
    expect(model!.some(name => name.startsWith('ring'))).toBe(false)
    expect(tool!).not.toContain('bg-elevated')
    expect(tool!).toEqual(expect.arrayContaining(['ring', 'ring-accented']))
  })

  it('shows the check icon when done', async () => {
    const wrapper = await mountSuspended(ChatSubagent, { props })

    expect(icon(wrapper)).toBe('i-lucide-circle-check')
    expect(wrapper.find('[data-slot="trigger"]').classes()).not.toContain('text-error')
  })

  it('spins the loading icon while loading and shimmers while streaming', async () => {
    const wrapper = await mountSuspended(ChatSubagent, { props: { text: 'Running the log reader', items, loading: true, streaming: true } })

    expect(icon(wrapper)).toBe('i-lucide-loader-circle')
    expect(wrapper.find('[data-slot="trigger"] [data-slot="leadingIcon"]').classes()).toContain('animate-spin')
    expect(wrapper.find('[data-slot="trigger"]').find('[data-slot="base"]').text()).toBe('Running the log reader')

    await wrapper.setProps({ text: 'Ran the log reader', loading: false, streaming: false })

    expect(icon(wrapper)).toBe('i-lucide-circle-check')
    expect(wrapper.find('[data-slot="base"]').exists()).toBe(false)
  })

  it('shows the error icon and color on error', async () => {
    const wrapper = await mountSuspended(ChatSubagent, { props: { text: 'The log reader stopped', items, error: true } })

    expect(icon(wrapper)).toBe('i-lucide-circle-x')
    expect(wrapper.find('[data-slot="trigger"]').classes()).toContain('text-error')
  })

  it('stays open when the run ends', async () => {
    const wrapper = await mountSuspended(ChatSubagent, { props: { text: 'Running the log reader', items, loading: true, streaming: true } })

    await wrapper.setProps({ loading: false, streaming: false, result: props.result })

    expect(state(wrapper)).toBe('open')
    expect(wrapper.emitted('update:open')).toBeUndefined()
  })

  it('is a plain line until there is something to show', async () => {
    const wrapper = await mountSuspended(ChatSubagent, { props: { text: 'Running the log reader', loading: true } })

    expect(wrapper.find('[data-slot="trigger"]').element.tagName).toBe('SPAN')
    expect(wrapper.find(inner).exists()).toBe(false)

    await wrapper.setProps({ items: items.slice(0, 1) })

    expect(wrapper.find('[data-slot="trigger"]').element.tagName).toBe('BUTTON')
    expect(wrapper.find('[data-slot="result"]').exists()).toBe(false)
  })

  it('expands an item that has content', async () => {
    const wrapper = await mountSuspended(ChatSubagent, { props })
    const lines = wrapper.findAll('[data-slot="items"] > [data-slot="root"]')

    expect(lines.map(line => line.find('[data-slot="trigger"]').element.tagName)).toEqual(['BUTTON', 'SPAN'])

    await lines[0]!.find('[data-slot="trigger"]').trigger('click')

    expect(lines[0]!.find('[data-slot="body"]').text()).toBe(items[0]!.content)
    expect(wrapper.emitted('update:open')).toBeUndefined()
  })

  it('forwards the content slot to the items', async () => {
    const wrapper = await mountSuspended(ChatSubagent, {
      props,
      slots: { content: ({ item, index }: { item: ChatTraceItem, index: number }) => `${index}: ${item.text}` }
    })

    expect(wrapper.find('[data-slot="items"] [data-slot="body"]').text()).toBe('0: Ran grep -rn sendDigest server')
  })

  it('replaces the items with the default slot', async () => {
    const wrapper = await mountSuspended(ChatSubagent, {
      props,
      slots: { default: () => h(ChatTerminal, { command: 'ls public/images', output: '1240 files', exitCode: 0 }) }
    })
    const content = wrapper.find(inner)

    expect(content.findAll('[data-slot="label"]').map(label => label.text())).toEqual(['Ran ls public/images'])
    expect(content.find('[data-slot="output"]').text()).toBe('1240 files')
    expect(content.find('[data-slot="result"]').exists()).toBe(true)
  })

  it('passes open to the default slot', async () => {
    const wrapper = await mountSuspended(ChatSubagent, {
      props: { text: props.text, unmountOnHide: false },
      slots: { default: ({ open }: { open: boolean }) => `open: ${open}` }
    })

    expect(wrapper.find('[data-slot="items"]').text()).toBe('open: true')

    await wrapper.find('[data-slot="trigger"]').trigger('click')

    expect(wrapper.find('[data-slot="items"]').element.textContent).toBe('open: false')
  })

  it('names the wrapper of the body wrapper, and leaves content to the line', async () => {
    const wrapper = await mountSuspended(ChatSubagent, { props: { ...props, ui: { wrapper: 'gap-5' } } })

    expect(wrapper.findAll('[data-slot="wrapper"]')).toHaveLength(1)
    expect(wrapper.find('[data-slot="wrapper"]').classes()).toContain('gap-5')
    expect(wrapper.find('[data-slot="wrapper"]').element.parentElement!.getAttribute('data-slot')).toBe('body')
  })

  it('collapses and emits update:open', async () => {
    const wrapper = await mountSuspended(ChatSubagent, { props })

    await wrapper.find('[data-slot="trigger"]').trigger('click')

    expect(wrapper.emitted('update:open')).toEqual([[false]])
    expect(state(wrapper)).toBe('closed')
  })

  it('does not toggle on click when disabled', async () => {
    const wrapper = await mountSuspended(ChatSubagent, { props: { ...props, disabled: true } })

    expect(wrapper.find('[data-slot="trigger"]').attributes('disabled')).toBeDefined()

    await wrapper.find('[data-slot="trigger"]').trigger('click')

    expect(state(wrapper)).toBe('open')
    expect(wrapper.emitted('update:open')).toBeUndefined()
  })

  it('keeps the body in the DOM while closed, and removes it with unmountOnHide', async () => {
    const kept = await mountSuspended(ChatSubagent, { props: { ...props, defaultOpen: false } })
    const removed = await mountSuspended(ChatSubagent, { props: { ...props, defaultOpen: false, unmountOnHide: true } })

    expect(kept.find(inner).exists()).toBe(true)
    expect(removed.find(inner).exists()).toBe(false)

    await removed.find('[data-slot="trigger"]').trigger('click')

    expect(removed.find(inner).exists()).toBe(true)
  })

  it('has a native button as its trigger, so Enter and Space toggle it', async () => {
    const wrapper = await mountSuspended(ChatSubagent, { props })
    const trigger = wrapper.find('[data-slot="trigger"]')

    expect(trigger.element.tagName).toBe('BUTTON')
    expect(trigger.attributes('type')).toBe('button')
    expect(trigger.attributes('aria-expanded')).toBe('true')

    await trigger.trigger('click')

    expect(trigger.attributes('aria-expanded')).toBe('false')
  })

  it('is controlled by the open prop', async () => {
    const wrapper = await mountSuspended(ChatSubagent, { props: { ...props, open: false } })

    expect(state(wrapper)).toBe('closed')

    await wrapper.setProps({ open: true })

    expect(state(wrapper)).toBe('open')
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(ChatSubagent, { props: { ...props, ...details } })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  describeForwarding(ChatSubagent, { props: { ...props, suffix: '48s', defaultOpen: true }, rows: { itemLine: '[data-slot="items"] > [data-slot="root"]' } })

  it('applies the ui of an item over ui.itemLine', async () => {
    const wrapper = await mountSuspended(ChatSubagent, { props: { ...props, defaultOpen: true, items: [{ text: 'Read a file', ui: { label: 'own-label' } }, { text: 'Searched' }], ui: { itemLine: { label: 'row-label', trigger: 'row-trigger' } } } })
    const labels = wrapper.findAll('[data-slot="items"] [data-slot="label"]')

    expect(labels[0]!.classes()).toContain('own-label')
    expect(labels[0]!.classes()).not.toContain('row-label')
    expect(labels[1]!.classes()).toContain('row-label')
    expect(wrapper.findAll('.row-trigger')).toHaveLength(2)
  })
})
