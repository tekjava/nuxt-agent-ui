import { afterEach, describe, it, expect, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import type { DOMWrapper } from '@vue/test-utils'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatTerminal from '../../src/runtime/components/ChatTerminal.vue'
import { iconName, renderEach } from '../component-render'
import { describeForwarding } from '../forwarding'

describe('ChatTerminal', () => {
  const output = '> field-notes@1.4.0 lint\n> eslint .'

  const props = {
    command: 'pnpm lint',
    output
  }

  const state = (wrapper: { find: (selector: string) => { attributes: (key: string) => string | undefined } }) => wrapper.find('[data-slot="root"]').attributes('data-state')
  const label = (wrapper: { find: (selector: string) => { text: () => string } }) => wrapper.find('[data-slot="label"]').text()
  const icon = (wrapper: Parameters<typeof iconName>[0]) => iconName(wrapper, '[data-slot="leadingIcon"]')

  afterEach(() => {
    vi.useRealTimers()
  })

  renderEach(ChatTerminal, [
    // Props
    ['with command and output', { props }],
    ['with defaultOpen', { props: { ...props, defaultOpen: true } }],
    ['with streaming', { props: { ...props, streaming: true } }],
    ['with streaming and no output', { props: { command: props.command, streaming: true } }],
    ['with exitCode 0', { props: { ...props, exitCode: 0, defaultOpen: true } }],
    ['with exitCode 1', { props: { ...props, exitCode: 1, defaultOpen: true } }],
    ['with error', { props: { command: props.command, error: true, output: 'spawn pnpm ENOENT', defaultOpen: true } }],
    ['with text', { props: { ...props, text: 'Linted the project' } }],
    ['with suffix', { props: { ...props, suffix: '3s' } }],
    ['with labels', { props: { ...props, exitCode: 2, exitedLabel: '{command} a quitté avec le code {code}' } }],
    ['with icon', { props: { ...props, icon: 'i-lucide-square-terminal' } }],
    ['with chevron leading', { props: { ...props, chevron: 'leading' as const } }],
    ['with autoOpen false', { props: { ...props, streaming: true, autoOpen: false } }],
    ['without output', { props: { command: props.command } }],
    ['with class', { props: { ...props, class: 'max-w-sm' } }],
    ['with ui', { props: { ...props, defaultOpen: true, ui: { output: 'rounded-lg', outputBody: 'max-h-32' } } }],
    // Slots
    ['with default slot', { props: { command: props.command, defaultOpen: true }, slots: { default: () => 'Custom output' } }]
  ])

  it('builds the text from the command and its state', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true } })

    expect(wrapper.find('[data-slot="label"] [data-slot="base"]').text()).toBe('Running pnpm lint')

    await wrapper.setProps({ streaming: false, exitCode: 0 })

    expect(label(wrapper)).toBe('Ran pnpm lint')
    expect(wrapper.find('[data-slot="base"]').exists()).toBe(false)

    await wrapper.setProps({ exitCode: 1 })

    expect(label(wrapper)).toBe('pnpm lint exited with code 1')

    await wrapper.setProps({ exitCode: undefined, error: true })

    expect(label(wrapper)).toBe('Failed to run pnpm lint')
  })

  it('reads as ran when it has no exit code', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props })

    expect(label(wrapper)).toBe('Ran pnpm lint')
    expect(wrapper.find('[data-slot="trigger"]').classes()).not.toContain('text-error')
  })

  it('fills the label props', async () => {
    const wrapper = await mountSuspended(ChatTerminal, {
      props: { ...props, streaming: true, runningLabel: 'Exécution de {command}', ranLabel: '{command} exécutée', exitedLabel: '{command} a quitté avec le code {code}', failedLabel: 'Impossible de lancer {command}' }
    })

    expect(label(wrapper)).toBe('Exécution de pnpm lint')

    await wrapper.setProps({ streaming: false })
    expect(label(wrapper)).toBe('pnpm lint exécutée')

    await wrapper.setProps({ exitCode: 127 })
    expect(label(wrapper)).toBe('pnpm lint a quitté avec le code 127')

    await wrapper.setProps({ error: true })
    expect(label(wrapper)).toBe('Impossible de lancer pnpm lint')
  })

  it('inserts the command as it is, whatever it contains', async () => {
    const command = 'echo $$ $& $1 {code} {command} $`'
    const wrapper = await mountSuspended(ChatTerminal, { props: { command, exitCode: 0 } })

    expect(label(wrapper)).toBe(`Ran ${command}`)

    await wrapper.setProps({ exitCode: 2 })

    expect(label(wrapper)).toBe(`${command} exited with code 2`)

    await wrapper.setProps({ exitedLabel: '{code}: {command} ({command})' })

    expect(label(wrapper)).toBe(`2: ${command} (${command})`)
  })

  it('leaves a placeholder that has no value in place', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { command: 'pnpm lint', ranLabel: '{command} gave {code} in {seconds}s' } })

    expect(label(wrapper)).toBe('pnpm lint gave {code} in {seconds}s')
  })

  it('lets text replace the built text', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, exitCode: 1, text: 'Linted the project' } })

    expect(label(wrapper)).toBe('Linted the project')
  })

  it('marks a non-zero exit code as failed and keeps the terminal icon', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, exitCode: 1 } })

    expect(wrapper.find('[data-slot="trigger"]').classes()).toContain('text-error')
    expect(icon(wrapper)).toBe('i-lucide-terminal')
  })

  it('marks error as failed and keeps the terminal icon', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { command: props.command, error: true } })

    expect(wrapper.find('[data-slot="trigger"]').classes()).toContain('text-error')
    expect(icon(wrapper)).toBe('i-lucide-terminal')
  })

  it('is not failed while it runs', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true, error: true, exitCode: 1 } })

    expect(wrapper.find('[data-slot="trigger"]').classes()).not.toContain('text-error')
    expect(icon(wrapper)).toBe('i-lucide-terminal')
    expect(wrapper.find('[data-slot="leadingIcon"]').classes()).not.toContain('animate-spin')
  })

  it('renders the output in a focusable pre and keeps its line breaks', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, defaultOpen: true } })
    const pre = wrapper.find('[data-slot="body"] [data-slot="outputBody"]')

    expect(pre.element.tagName).toBe('PRE')
    expect(pre.element.textContent).toBe(output)
    expect(wrapper.find('[data-slot="body"]').element.textContent).toBe(output)
  })

  it('wraps a long line of output, keeps its line breaks and scrolls down inside the block', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { command: props.command, output: `${'x'.repeat(400)}\nshort`, defaultOpen: true } })
    const classes = wrapper.find('[data-slot="outputBody"]').classes()

    expect(classes).toContain('whitespace-pre-wrap')
    expect(classes).toContain('wrap-break-word')
    expect(classes).not.toContain('wrap-anywhere')
    expect(classes).toContain('overflow-auto')
    expect(classes).toEqual(expect.arrayContaining(['max-h-[200px]', 'in-data-[variant=card]:max-h-none', 'text-sm/6']))
    expect(classes.filter(name => name.includes('scrollbar'))).toEqual([])
    expect(classes).not.toContain('whitespace-pre')
    expect(wrapper.find('[data-slot="outputBody"]').element.textContent).toBe(`${'x'.repeat(400)}\nshort`)
  })

  describe('focusing the output', () => {
    // happy-dom has no layout, so the scroll metrics are set by hand
    function size(el: Element, { scrollHeight = 100, clientHeight = 100, scrollWidth = 300, clientWidth = 300 }) {
      Object.defineProperty(el, 'scrollHeight', { configurable: true, get: () => scrollHeight })
      Object.defineProperty(el, 'clientHeight', { configurable: true, get: () => clientHeight })
      Object.defineProperty(el, 'scrollWidth', { configurable: true, get: () => scrollWidth })
      Object.defineProperty(el, 'clientWidth', { configurable: true, get: () => clientWidth })
    }

    it('is not a tab stop and has no role while it does not scroll', async () => {
      const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, defaultOpen: true } })
      const pre = wrapper.find('[data-slot="outputBody"]')

      expect(pre.attributes('tabindex')).toBeUndefined()
      expect(pre.attributes('role')).toBeUndefined()
      expect(pre.attributes('aria-label')).toBeUndefined()
    })

    it('becomes a named, focusable region once it scrolls down', async () => {
      const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, defaultOpen: true } })
      const pre = wrapper.find('[data-slot="outputBody"]')

      size(pre.element, { scrollHeight: 500 })
      await wrapper.setProps({ output: `${output}\nline` })
      await wrapper.vm.$nextTick()

      expect(pre.attributes('tabindex')).toBe('0')
      expect(pre.attributes('role')).toBe('region')
      expect(pre.attributes('aria-label')).toBe('Output of pnpm lint')
      expect(await axe(wrapper.element)).toHaveNoViolations()
    })

    it('becomes focusable when only a long line scrolls sideways, and takes outputLabel', async () => {
      const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, defaultOpen: true, outputLabel: 'Sortie de la commande' } })
      const pre = wrapper.find('[data-slot="outputBody"]')

      size(pre.element, { scrollWidth: 900 })
      await wrapper.setProps({ output: `${output} ${'x'.repeat(200)}` })
      await wrapper.vm.$nextTick()

      expect(pre.attributes('tabindex')).toBe('0')
      expect(pre.attributes('aria-label')).toBe('Sortie de la commande')
    })

    it('names each scrolling block after its own command, whatever the command contains', async () => {
      const command = 'echo $& {code} {command}'
      const wrapper = await mountSuspended(ChatTerminal, { props: { command, output, defaultOpen: true, outputLabel: 'Sortie de {command}' } })
      const pre = wrapper.find('[data-slot="outputBody"]')

      size(pre.element, { scrollHeight: 500 })
      await wrapper.setProps({ output: `${output}\nline` })
      await wrapper.vm.$nextTick()

      expect(pre.attributes('aria-label')).toBe(`Sortie de ${command}`)

      await wrapper.setProps({ command: 'pnpm build' })

      expect(pre.attributes('aria-label')).toBe('Sortie de pnpm build')
    })

    it('names the block after text when there is no command', async () => {
      const wrapper = await mountSuspended(ChatTerminal, { props: { text: 'Checked the Node version', output, defaultOpen: true } })
      const pre = wrapper.find('[data-slot="outputBody"]')

      size(pre.element, { scrollHeight: 500 })
      await wrapper.setProps({ output: `${output}\nline` })
      await wrapper.vm.$nextTick()

      expect(pre.attributes('aria-label')).toBe('Output of Checked the Node version')
    })

    it('stops being a tab stop when it no longer scrolls', async () => {
      const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, defaultOpen: true } })
      const pre = wrapper.find('[data-slot="outputBody"]')

      size(pre.element, { scrollHeight: 500 })
      await wrapper.setProps({ output: `${output}\nline` })
      await wrapper.vm.$nextTick()
      size(pre.element, {})
      await wrapper.setProps({ output })
      await wrapper.vm.$nextTick()

      expect(pre.attributes('tabindex')).toBeUndefined()
      expect(pre.attributes('role')).toBeUndefined()
    })
  })

  describe('the scroll shadow', () => {
    const descriptors = ['scrollHeight', 'clientHeight'].map(key => [key, Object.getOwnPropertyDescriptor(Element.prototype, key)] as const)

    // happy-dom has no layout. Every element is given the size of a block with lines hidden below
    function overflow(scrollHeight: number) {
      Object.defineProperty(Element.prototype, 'scrollHeight', { configurable: true, get: () => scrollHeight })
      Object.defineProperty(Element.prototype, 'clientHeight', { configurable: true, get: () => 100 })
    }

    afterEach(() => {
      for (const [key, descriptor] of descriptors) {
        if (descriptor) Object.defineProperty(Element.prototype, key, descriptor)
      }
    })

    const mask = (wrapper: { find: (selector: string) => DOMWrapper<Element> }) => (wrapper.find('[data-slot="outputBody"]').element as HTMLElement).style.maskImage

    it('fades the bottom as soon as the block mounts with lines hidden below', async () => {
      overflow(500)

      const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, defaultOpen: true } })

      await wrapper.vm.$nextTick()

      expect(mask(wrapper)).toBe('linear-gradient(180deg, #000, #000 calc(100% - 24px), transparent)')
      expect(wrapper.find('[data-slot="output"]').attributes('style')).toBeUndefined()
    })

    it('has no fade while everything fits, and fades the bottom once the output outgrows the block', async () => {
      const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true } })

      await wrapper.vm.$nextTick()

      expect(mask(wrapper)).toBeFalsy()

      overflow(500)
      await wrapper.setProps({ output: `${output}\nline` })
      await wrapper.vm.$nextTick()

      expect(mask(wrapper)).toBe('linear-gradient(180deg, #000, #000 calc(100% - 24px), transparent)')
    })

    it('fades both ends when the reader is in the middle', async () => {
      overflow(500)

      const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, defaultOpen: true } })
      const el = wrapper.find('[data-slot="outputBody"]').element

      el.scrollTop = 200
      el.dispatchEvent(new Event('scroll'))
      await wrapper.vm.$nextTick()

      expect(mask(wrapper)).toBe('linear-gradient(180deg, transparent, #000 24px, #000 calc(100% - 24px), transparent)')
    })
  })

  describe('following the output', () => {
    // happy-dom has no layout, so the scroll metrics are set by hand
    function measure(el: Element, { scrollTop }: { scrollTop: number }) {
      Object.defineProperty(el, 'scrollHeight', { configurable: true, get: () => 500 })
      Object.defineProperty(el, 'clientHeight', { configurable: true, get: () => 100 })
      el.scrollTop = scrollTop
    }

    async function settle(wrapper: { vm: { $nextTick: () => Promise<void> } }) {
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()
    }

    it('scrolls to the newest line while streaming when the reader is near the bottom', async () => {
      const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true } })
      const el = wrapper.find('[data-slot="outputBody"]').element

      measure(el, { scrollTop: 360 })
      await wrapper.setProps({ output: `${output}\nline` })
      await settle(wrapper)

      expect(el.scrollTop).toBe(500)
    })

    // The block grows with its text here, 100 px a line in a block 100 px tall
    function grow(el: Element) {
      Object.defineProperty(el, 'scrollHeight', { configurable: true, get: () => (el.textContent ?? '').split('\n').length * 100 })
      Object.defineProperty(el, 'clientHeight', { configurable: true, get: () => 100 })
      el.scrollTop = el.scrollHeight - 100
    }

    it('ends at the bottom when the last lines arrive in the update that ends streaming', async () => {
      const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true } })
      const el = wrapper.find('[data-slot="outputBody"]').element

      grow(el)

      expect(el.scrollTop).toBe(100)

      await wrapper.setProps({ output: `${output}\nline 3` })
      await settle(wrapper)

      expect(el.scrollTop).toBe(300)

      await wrapper.setProps({ output: `${output}\nline 3\nline 4\nTests  15 passed (15)`, streaming: false, exitCode: 0 })
      await settle(wrapper)

      expect(el.scrollHeight).toBe(500)
      expect(el.scrollTop).toBe(500)
    })

    it('does not move when streaming ends with no new output', async () => {
      const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true } })
      const el = wrapper.find('[data-slot="outputBody"]').element

      measure(el, { scrollTop: 380 })
      await wrapper.setProps({ streaming: false, exitCode: 0 })
      await settle(wrapper)

      expect(el.scrollTop).toBe(380)
    })

    it('does not follow the last update either when the reader scrolled up', async () => {
      const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true } })
      const el = wrapper.find('[data-slot="outputBody"]').element

      measure(el, { scrollTop: 200 })
      await wrapper.setProps({ output: `${output}\nline`, streaming: false, exitCode: 0 })
      await settle(wrapper)

      expect(el.scrollTop).toBe(200)
    })

    it('leaves the scroll position alone when the reader scrolled up', async () => {
      const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true } })
      const el = wrapper.find('[data-slot="outputBody"]').element

      measure(el, { scrollTop: 340 })
      await wrapper.setProps({ output: `${output}\nline` })
      await settle(wrapper)

      expect(el.scrollTop).toBe(340)
    })

    it('does not follow once the command ended', async () => {
      const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, defaultOpen: true } })
      const el = wrapper.find('[data-slot="outputBody"]').element

      measure(el, { scrollTop: 400 })
      await wrapper.setProps({ output: `${output}\nline` })
      await settle(wrapper)

      expect(el.scrollTop).toBe(400)
    })
  })

  it('marks a card so that a block in its body has no height limit and the card body is the only scroll area', async () => {
    const inline = await mountSuspended(ChatTerminal, { props: { ...props, defaultOpen: true } })
    const card = await mountSuspended(ChatTerminal, { props: { ...props, variant: 'card', defaultOpen: true } })

    expect(inline.find('[data-slot="root"]').attributes('data-variant')).toBe('inline')
    expect(card.find('[data-slot="root"]').attributes('data-variant')).toBe('card')
    expect(card.find('[data-slot="body"]').classes()).toEqual(expect.arrayContaining(['max-h-[200px]', 'overflow-y-auto']))
  })

  it('gives the block the border, fill, corners and padding of the code block of Nuxt UI, and keeps the scrolling on the text inside', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, defaultOpen: true, ui: { outputBody: 'max-h-32' } } })
    const block = wrapper.find('[data-slot="output"]')
    const text = wrapper.find('[data-slot="outputBody"]')

    expect(block.element.tagName).toBe('DIV')
    expect(text.element.parentElement).toBe(block.element)
    expect(block.classes()).toEqual(expect.arrayContaining(['border', 'border-muted', 'bg-muted', 'overflow-hidden', 'rounded-md']))
    expect(block.classes()).not.toContain('rounded-lg')
    expect(block.classes().some(name => name.includes('ring'))).toBe(false)
    expect(block.classes()).toEqual(expect.arrayContaining(['outline-primary/25', 'has-focus-visible:outline-3', 'has-focus-visible:border-primary']))
    expect(block.classes()).not.toContain('overflow-auto')
    expect(text.classes()).toEqual(expect.arrayContaining(['overflow-auto', 'max-h-32', 'font-mono', 'px-4', 'py-3']))
    expect(text.classes()).not.toContain('p-3')
    expect(text.classes().some(name => name.startsWith('border') || name.startsWith('bg-') || name.startsWith('rounded'))).toBe(false)
    expect(block.attributes('style')).toBeUndefined()
  })

  it('is a plain line until there is output', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { command: props.command, streaming: true } })

    expect(wrapper.find('[data-slot="trigger"]').element.tagName).toBe('SPAN')
    expect(wrapper.find('[data-slot="output"]').exists()).toBe(false)

    await wrapper.setProps({ output })

    expect(wrapper.find('[data-slot="trigger"]').element.tagName).toBe('BUTTON')
  })

  it('opens when the first output arrives while the command runs', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { command: props.command, streaming: true } })

    expect(state(wrapper)).toBe('closed')
    expect(wrapper.emitted('update:open')).toBeUndefined()

    await wrapper.setProps({ output })

    expect(state(wrapper)).toBe('open')
    expect(wrapper.emitted('update:open')).toEqual([[true]])
  })

  it('opens when a default slot appears while the command runs', async () => {
    const Host = defineComponent({
      props: { lines: { type: String, default: '' } },
      setup: props => () => h(ChatTerminal, { command: 'pnpm lint', streaming: true }, props.lines ? { default: () => props.lines } : {})
    })
    const wrapper = await mountSuspended(Host)

    expect(wrapper.find('[data-slot="trigger"]').element.tagName).toBe('SPAN')
    expect(state(wrapper)).toBe('closed')

    await wrapper.setProps({ lines: '> eslint .' })
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[data-slot="trigger"]').element.tagName).toBe('BUTTON')
    expect(state(wrapper)).toBe('open')
    expect(wrapper.find('[data-slot="output"]').text()).toBe('> eslint .')
    expect(wrapper.findComponent(ChatTerminal).emitted('update:open')).toEqual([[true]])
  })

  it('starts open when mounted running with a default slot', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { command: 'pnpm lint', streaming: true }, slots: { default: () => '> eslint .' } })

    expect(state(wrapper)).toBe('open')
  })

  it('stays closed when output arrives after the command ended', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { command: props.command } })

    await wrapper.setProps({ output, exitCode: 0 })

    expect(state(wrapper)).toBe('closed')
  })

  it('does not open by itself with autoOpen false', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true, autoOpen: false } })

    expect(state(wrapper)).toBe('closed')
  })

  it('closes after autoCloseDelay once the command ends', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true } })

    vi.useFakeTimers()

    await wrapper.setProps({ streaming: false, exitCode: 0 })

    vi.advanceTimersByTime(499)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('open')

    vi.advanceTimersByTime(1)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('closed')
    expect(wrapper.emitted('update:open')).toEqual([[true], [false]])
  })

  it('stays open when the command exits with another code', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true } })

    vi.useFakeTimers()

    await wrapper.setProps({ streaming: false, exitCode: 1 })

    vi.advanceTimersByTime(5000)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('open')
    expect(wrapper.emitted('update:open')).toEqual([[true]])
  })

  it('stays open when the command ends in error', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true } })

    vi.useFakeTimers()

    await wrapper.setProps({ streaming: false, error: true })

    vi.advanceTimersByTime(5000)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('open')
  })

  it('opens when the command fails without having shown output', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { command: props.command, streaming: true } })

    expect(wrapper.emitted('update:open')).toBeUndefined()

    await wrapper.setProps({ streaming: false, error: true, output: 'spawn pnpm ENOENT' })

    expect(state(wrapper)).toBe('open')
    expect(wrapper.find('[data-slot="output"]').text()).toBe('spawn pnpm ENOENT')
    expect(wrapper.emitted('update:open')).toEqual([[true]])
  })

  it('opens again when the failure arrives after the close fired', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true } })

    vi.useFakeTimers()

    await wrapper.setProps({ streaming: false })
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('closed')

    await wrapper.setProps({ exitCode: 1 })

    expect(state(wrapper)).toBe('open')
    expect(wrapper.emitted('update:open')).toEqual([[true], [false], [true]])
  })

  it('does not open on failure with autoOpen false', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true, autoOpen: false } })

    await wrapper.setProps({ streaming: false, exitCode: 1 })

    expect(state(wrapper)).toBe('closed')
    expect(wrapper.emitted('update:open')).toBeUndefined()
  })

  it('does not open on failure once the reader closed it', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true } })

    await wrapper.find('[data-slot="trigger"]').trigger('click')
    await wrapper.setProps({ streaming: false, exitCode: 1 })

    expect(state(wrapper)).toBe('closed')
  })

  it('follows defaultOpen when it is mounted already failed', async () => {
    const closed = await mountSuspended(ChatTerminal, { props: { ...props, exitCode: 1 } })
    const open = await mountSuspended(ChatTerminal, { props: { ...props, exitCode: 1, defaultOpen: true } })

    expect(state(closed)).toBe('closed')
    expect(closed.emitted('update:open')).toBeUndefined()
    expect(state(open)).toBe('open')
  })

  it('cancels a waiting close when the exit code arrives after the command ended', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true } })

    vi.useFakeTimers()

    await wrapper.setProps({ streaming: false })
    vi.advanceTimersByTime(300)
    await wrapper.setProps({ exitCode: 1 })

    vi.advanceTimersByTime(5000)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('open')
  })

  it('stays open with autoCloseDelay 0', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true, autoCloseDelay: 0 } })

    vi.useFakeTimers()

    await wrapper.setProps({ streaming: false, exitCode: 0 })

    vi.advanceTimersByTime(5000)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('open')
  })

  it('does not close by itself when the reader toggled it while it ran', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true } })

    vi.useFakeTimers()

    await wrapper.find('[data-slot="trigger"]').trigger('click')
    await wrapper.find('[data-slot="trigger"]').trigger('click')
    await wrapper.setProps({ streaming: false, exitCode: 0 })

    vi.advanceTimersByTime(5000)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('open')
  })

  it('toggles on click and emits update:open', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props })

    await wrapper.find('[data-slot="trigger"]').trigger('click')

    expect(state(wrapper)).toBe('open')
    expect(wrapper.emitted('update:open')).toEqual([[true]])
  })

  it('is controlled by the open prop', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, open: true } })

    expect(state(wrapper)).toBe('open')

    await wrapper.setProps({ open: false })

    expect(state(wrapper)).toBe('closed')
  })

  it('does not toggle on click when disabled, and still opens with the output', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { command: props.command, streaming: true, disabled: true } })

    await wrapper.setProps({ output })

    expect(state(wrapper)).toBe('open')
    expect(wrapper.find('[data-slot="trigger"]').attributes('disabled')).toBeDefined()

    await wrapper.find('[data-slot="trigger"]').trigger('click')

    expect(state(wrapper)).toBe('open')
    expect(wrapper.emitted('update:open')).toEqual([[true]])
  })

  it('keeps the output in the DOM while closed, and removes it with unmountOnHide', async () => {
    const kept = await mountSuspended(ChatTerminal, { props })
    const removed = await mountSuspended(ChatTerminal, { props: { ...props, unmountOnHide: true } })

    expect(kept.find('[data-slot="output"]').exists()).toBe(true)
    expect(removed.find('[data-slot="output"]').exists()).toBe(false)

    await removed.find('[data-slot="trigger"]').trigger('click')

    expect(removed.find('[data-slot="output"]').exists()).toBe(true)
  })

  it('has a native button as its trigger, so Enter and Space toggle it', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props })
    const trigger = wrapper.find('[data-slot="trigger"]')

    expect(trigger.element.tagName).toBe('BUTTON')
    expect(trigger.attributes('type')).toBe('button')
    expect(trigger.attributes('aria-expanded')).toBe('false')

    await trigger.trigger('click')

    expect(trigger.attributes('aria-expanded')).toBe('true')
  })

  it('emits false and stays open when the auto close fires on a controlled line', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true, open: true } })

    vi.useFakeTimers()

    await wrapper.setProps({ streaming: false, exitCode: 0 })
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('update:open')).toEqual([[true], [false]])
    expect(state(wrapper)).toBe('open')
  })

  it('takes the reader\'s click during a waiting close and cancels the close', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true } })

    vi.useFakeTimers()

    await wrapper.setProps({ streaming: false, exitCode: 0 })
    vi.advanceTimersByTime(300)
    await wrapper.find('[data-slot="trigger"]').trigger('click')
    await wrapper.find('[data-slot="trigger"]').trigger('click')
    vi.advanceTimersByTime(5000)
    await wrapper.vm.$nextTick()

    expect(state(wrapper)).toBe('open')
    expect(wrapper.emitted('update:open')).toEqual([[true], [false], [true]])
  })

  it('leaves no timer and emits nothing when unmounted with a close waiting', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true } })

    vi.useFakeTimers()

    await wrapper.setProps({ streaming: false, exitCode: 0 })

    // Lets the scroll listener of the scroll shadow settle, so the close is the only timer left
    vi.advanceTimersByTime(250)

    expect(vi.getTimerCount()).toBe(1)

    wrapper.unmount()

    expect(vi.getTimerCount()).toBe(0)
  })

  // No test unmounts its wrapper: the setup does, after each test. Left mounted, this close fired after the file ended
  describe('a wrapper left mounted when its test ends', () => {
    let left: Awaited<ReturnType<typeof mountSuspended<typeof ChatTerminal>>>

    it('ends the command with the close of 500 ms waiting, on real timers', async () => {
      left = await mountSuspended(ChatTerminal, { props: { ...props, streaming: true } })

      await left.setProps({ streaming: false, exitCode: 0 })

      expect(state(left)).toBe('open')
    })

    it('is unmounted by the setup, so the close never fires', async () => {
      await new Promise(resolve => setTimeout(resolve, 600))

      expect(left.emitted('update:open') ?? []).not.toContainEqual([false])
    })
  })

  it('renders no text without command or text', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { output } })

    expect(label(wrapper)).toBe('')
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(ChatTerminal, { props: { ...props, exitCode: 1, defaultOpen: true } })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  describeForwarding(ChatTerminal, { props: { ...props, suffix: '2s', open: true } })
})
