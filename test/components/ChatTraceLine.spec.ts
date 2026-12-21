import { describe, it, expect, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { axe } from 'vitest-axe'
import type { VueWrapper } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import UButton from '@nuxt/ui/components/Button.vue'
import UIcon from '@nuxt/ui/components/Icon.vue'
import ChatTrace from '../../src/runtime/components/ChatTrace.vue'
import ChatTraceLine from '../../src/runtime/components/ChatTraceLine.vue'
import { iconName, renderEach } from '../component-render'

describe('ChatTraceLine', () => {
  const props = {
    text: 'Ran pnpm install'
  }

  const slots = {
    default: () => 'Done in 2.1s'
  }

  const actions = [{ label: 'Approve' }, { label: 'Deny', color: 'neutral' as const, variant: 'soft' as const }]

  renderEach(ChatTraceLine, [
    // Props
    ['with text', { props }],
    ['with suffix', { props: { ...props, suffix: '14s' } }],
    ['with long text and suffix', { props: { text: 'Edited app/components/dashboard/WeeklyActivityOverviewChart.vue and its tests', suffix: '+31 -9' } }],
    ['with icon', { props: { ...props, icon: 'i-lucide-terminal' } }],
    ['with streaming', { props: { text: 'Running pnpm build', streaming: true } }],
    ['with streaming and shimmer', { props: { text: 'Running pnpm build', streaming: true, shimmer: { duration: 3, spread: 4 } } }],
    ['with loading', { props: { text: 'Running pnpm build', loading: true } }],
    ['with loading and loadingIcon', { props: { text: 'Running pnpm build', loading: true, loadingIcon: 'i-lucide-loader' } }],
    ['with error', { props: { text: 'Failed to run pnpm lint', error: true } }],
    ['with error and errorIcon', { props: { text: 'Failed to run pnpm lint', error: true, errorIcon: 'i-lucide-circle-alert' } }],
    ['with pending', { props: { text: 'Run pnpm test', pending: true, icon: 'i-lucide-circle' } }],
    ['with defaultOpen', { props: { ...props, defaultOpen: true }, slots }],
    ['with error and content', { props: { text: 'Failed to run pnpm lint', error: true }, slots }],
    ['with disabled', { props: { ...props, disabled: true }, slots }],
    ['with chevron leading', { props: { ...props, chevron: 'leading' as const }, slots }],
    ['with chevron leading and icon', { props: { ...props, chevron: 'leading' as const, icon: 'i-lucide-terminal' }, slots }],
    ['with chevronIcon', { props: { ...props, chevronIcon: 'i-lucide-arrow-down' }, slots }],
    ['with to', { props: { text: 'Read the pnpm docs', to: '/docs' } }],
    ['with to and target', { props: { text: 'Read the pnpm docs', to: 'https://pnpm.io', target: '_blank' } }],
    ['with to, target and externalIcon', { props: { text: 'Read the pnpm docs', to: 'https://pnpm.io', target: '_blank', externalIcon: 'i-lucide-external-link' } }],
    ['with to, target and externalLabel', { props: { text: 'Read the pnpm docs', to: 'https://pnpm.io', target: '_blank', externalLabel: '(ouvre un nouvel onglet)' } }],
    ['with actions', { props: { text: 'Run pnpm lint?', actions } }],
    ['with actions and content', { props: { text: 'Run pnpm lint?', actions }, slots }],
    ['with variant card', { props: { ...props, variant: 'card' as const, icon: 'i-lucide-terminal' }, slots }],
    ['with variant card and actions', { props: { text: 'Run pnpm lint?', variant: 'card' as const, actions }, slots }],
    ['with variant card and no content', { props: { ...props, variant: 'card' as const } }],
    ['with class', { props: { ...props, class: 'my-5' } }],
    ['with ui', { props: { ...props, suffix: '14s', ui: { suffix: 'font-mono' } } }],
    // Slots
    ['with default slot', { props, slots }],
    ['with actions slot', { props: { text: 'Run pnpm lint?' }, slots: { actions: () => h('button', { type: 'button' }, 'Retry') } }],
    ['with a nested trace', { props: { ...props, defaultOpen: true }, slots: { default: () => h(ChatTrace, { items: [{ text: 'Read package.json' }] }) } }]
  ])

  it('is plain text and not a tab stop without content or link', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props })

    expect(wrapper.find('[data-slot="trigger"]').element.tagName).toBe('SPAN')
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.find('[data-slot="content"]').exists()).toBe(false)
  })

  it('becomes a button that expands when it has content', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props, slots })
    const trigger = wrapper.find('[data-slot="trigger"]')

    expect(trigger.element.tagName).toBe('BUTTON')
    expect(trigger.attributes('type')).toBe('button')
    expect(trigger.attributes('aria-expanded')).toBe('false')

    await trigger.trigger('click')

    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('open')
    expect(wrapper.find('[data-slot="body"]').text()).toBe('Done in 2.1s')
    expect(wrapper.emitted('update:open')).toEqual([[true]])
  })

  it('starts open with defaultOpen', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { ...props, defaultOpen: true }, slots })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('open')
  })

  it('is controlled by the open prop', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { ...props, open: false }, slots })

    await wrapper.find('[data-slot="trigger"]').trigger('click')

    expect(wrapper.emitted('update:open')).toEqual([[true]])
    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('closed')

    await wrapper.setProps({ open: true })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('open')
  })

  // `ChatTool` gives a disabled trigger a default cursor and no hover color, and nothing else:
  // no opacity, no `cursor-not-allowed`, and the chevron stays, since it shows whenever there is content
  it('looks disabled as the trigger of ChatTool does: the disabled classes of its theme, and the chevron stays', async () => {
    const chatTool = (await import('#build/ui/chat-tool')).default
    const disabledOf = (classes: string[]) => classes.filter(name => name.startsWith('disabled:')).sort()
    const wrapper = await mountSuspended(ChatTraceLine, { props: { ...props, disabled: true }, slots })
    const failed = await mountSuspended(ChatTraceLine, { props: { ...props, disabled: true, error: true }, slots })
    const trigger = wrapper.find('[data-slot="trigger"]')

    expect(disabledOf(trigger.classes())).toEqual(disabledOf([chatTool.slots.trigger].flat().join(' ').split(' ')))
    expect(disabledOf(failed.find('[data-slot="trigger"]').classes())).toEqual(disabledOf([chatTool.slots.trigger, chatTool.variants.error.true.trigger].flat().join(' ').split(' ').filter(name => name !== 'disabled:hover:text-muted')))
    expect(trigger.classes().filter(name => name.includes('opacity') || name.includes('not-allowed'))).toEqual([])
    expect(trigger.attributes('disabled')).toBe('')
    expect(wrapper.find('[data-slot="trailingIcon"]').exists()).toBe(true)
  })

  it('does not expand when disabled', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { ...props, disabled: true }, slots })

    await wrapper.find('[data-slot="trigger"]').trigger('click')

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('closed')
  })

  it('becomes collapsible when a conditional default slot appears', async () => {
    const ready = ref(false)
    const Parent = defineComponent({
      setup() {
        return () => h(ChatTraceLine, props, ready.value ? { default: () => 'Output' } : {})
      }
    })

    const wrapper = await mountSuspended(Parent)
    expect(wrapper.find('[data-slot="trigger"]').element.tagName).toBe('SPAN')
    expect(wrapper.find('[data-slot="trailingIcon"]').exists()).toBe(false)

    ready.value = true
    await nextTick()

    expect(wrapper.find('[data-slot="trigger"]').element.tagName).toBe('BUTTON')
    expect(wrapper.find('[data-slot="trailingIcon"]').exists()).toBe(true)
  })

  it('puts the suffix inside the label, as ChatTool does, so a long text truncates with it', async () => {
    const text = 'Edited app/components/dashboard/WeeklyActivityOverviewChart.vue and its tests'
    const wrapper = await mountSuspended(ChatTraceLine, { props: { text, suffix: '+31 -9' } })
    const label = wrapper.find('[data-slot="label"]')
    const suffix = wrapper.find('[data-slot="suffix"]')

    expect(label.classes()).toContain('truncate')
    expect(label.text()).toBe(`${text}+31 -9`)
    expect(suffix.element.parentElement).toBe(label.element)
    expect([...suffix.classes()].sort()).toEqual(['ms-1', 'text-dimmed'])
    expect(wrapper.find('[data-slot="trigger"]').classes()).toContain('gap-1.5')
    expect(suffix.text()).toBe('+31 -9')
  })

  it('renders a link with to', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'Read the pnpm docs', to: '/docs' } })
    const trigger = wrapper.find('[data-slot="trigger"]')

    expect(trigger.element.tagName).toBe('A')
    expect(trigger.attributes('href')).toBe('/docs')
    expect(wrapper.find('[data-slot="externalLabel"]').exists()).toBe(false)
    expect(wrapper.find('[data-slot="externalIcon"]').exists()).toBe(false)
  })

  it('announces a link that opens in a new tab', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'Read the pnpm docs', to: 'https://pnpm.io', target: '_blank' } })

    expect(wrapper.find('[data-slot="trigger"]').attributes('target')).toBe('_blank')
    expect(wrapper.find('[data-slot="externalLabel"]').text()).toBe('(opens in a new tab)')
    expect(wrapper.find('[data-slot="externalLabel"]').classes()).toContain('sr-only')
    expect(iconName(wrapper, '[data-slot="externalIcon"]')).toBe('i-lucide-arrow-up-right')
  })

  it('announces statusLabel after the label without showing it', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'Read the theme from a cookie', statusLabel: '(in progress)', suffix: '2s' } })
    const status = wrapper.find('[data-slot="statusLabel"]')

    expect(status.text()).toBe('(in progress)')
    expect(status.classes()).toContain('sr-only')
    expect(wrapper.find('[data-slot="trigger"]').element.textContent).toBe('Read the theme from a cookie2s (in progress)')
    expect(wrapper.find('[data-slot="label"]').text()).toBe('Read the theme from a cookie2s')
  })

  it('renders no statusLabel element without the prop', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'Read the theme from a cookie' } })

    expect(wrapper.find('[data-slot="statusLabel"]').exists()).toBe(false)
  })

  it('uses externalLabel for the new tab text', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'Lire la documentation', to: 'https://pnpm.io', target: '_blank', externalLabel: '(ouvre un nouvel onglet)' } })

    expect(wrapper.find('[data-slot="externalLabel"]').text()).toBe('(ouvre un nouvel onglet)')
    expect(wrapper.find('[data-slot="label"]').text()).toBe('Lire la documentation')
    expect(wrapper.find('[data-slot="trigger"]').text()).toBe('Lire la documentation (ouvre un nouvel onglet)')
  })

  it('prefers the collapsible over the link when it has both', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { ...props, to: '/docs' }, slots })

    expect(wrapper.find('[data-slot="trigger"]').element.tagName).toBe('BUTTON')
  })

  it('shimmers the text only while streaming', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'Running pnpm build', streaming: true } })

    expect(wrapper.find('[data-slot="label"] [data-slot="base"]').text()).toBe('Running pnpm build')

    await wrapper.setProps({ text: 'Ran pnpm build', streaming: false })

    expect(wrapper.find('[data-slot="label"] [data-slot="base"]').exists()).toBe(false)
    expect(wrapper.find('[data-slot="label"]').text()).toBe('Ran pnpm build')
  })

  it('shows a spinning loading icon in place of the icon while loading', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'Running pnpm build', icon: 'i-lucide-terminal', loading: true } })
    const icon = wrapper.find('[data-slot="leadingIcon"]')

    expect(iconName(wrapper, '[data-slot="leadingIcon"]')).toBe('i-lucide-loader-circle')
    expect(icon.classes()).toContain('animate-spin')

    await wrapper.setProps({ loading: false })

    expect(iconName(wrapper, '[data-slot="leadingIcon"]')).toBe('i-lucide-terminal')
    expect(wrapper.find('[data-slot="leadingIcon"]').classes()).not.toContain('animate-spin')
  })

  it('shows the error icon and color on error', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'Failed to run pnpm lint', icon: 'i-lucide-terminal', error: true } })

    expect(iconName(wrapper, '[data-slot="leadingIcon"]')).toBe('i-lucide-circle-x')
    expect(wrapper.find('[data-slot="trigger"]').classes()).toContain('text-error')
  })

  it('uses errorIcon when set', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'Failed to run pnpm lint', error: true, errorIcon: 'i-lucide-circle-alert' } })

    expect(iconName(wrapper, '[data-slot="leadingIcon"]')).toBe('i-lucide-circle-alert')
  })

  it('lets loading win over error', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'Retrying pnpm lint', loading: true, error: true } })

    expect(iconName(wrapper, '[data-slot="leadingIcon"]')).toBe('i-lucide-loader-circle')
    expect(wrapper.find('[data-slot="trigger"]').classes()).not.toContain('text-error')
  })

  it('dims a pending line and keeps its icon', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'Run pnpm test', icon: 'i-lucide-circle', pending: true } })

    expect(wrapper.find('[data-slot="trigger"]').classes()).toContain('opacity-60')
    expect(iconName(wrapper, '[data-slot="leadingIcon"]')).toBe('i-lucide-circle')
  })

  it('does not dim a pending line that is loading or failed', async () => {
    const loading = await mountSuspended(ChatTraceLine, { props: { ...props, pending: true, loading: true } })
    const error = await mountSuspended(ChatTraceLine, { props: { ...props, pending: true, error: true } })

    expect(loading.find('[data-slot="trigger"]').classes()).not.toContain('opacity-60')
    expect(error.find('[data-slot="trigger"]').classes()).not.toContain('opacity-60')
  })

  it('swaps the icon for a leading chevron on hover and keeps the trailing chevron visible', async () => {
    const trailing = await mountSuspended(ChatTraceLine, { props, slots })

    expect(trailing.find('[data-slot="trailingIcon"]').classes()).not.toContain('opacity-0')

    const leading = await mountSuspended(ChatTraceLine, { props: { ...props, chevron: 'leading', icon: 'i-lucide-terminal' }, slots })

    expect(leading.find('[data-slot="trailingIcon"]').exists()).toBe(false)
    expect(leading.find('[data-slot="chevronIcon"]').classes()).toContain('opacity-0')
    expect(leading.find('[data-slot="leadingIcon"]').classes()).toContain('group-hover:opacity-0')
  })

  it('lets the title and the suffix each take the direction of their own text', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'Move the blog to the CMS', suffix: '4 of 4 done' }, attrs: { dir: 'rtl' } })

    expect(wrapper.find('[data-slot="label"]').attributes('dir')).toBe('auto')
    expect(wrapper.find('[data-slot="suffix"]').attributes('dir')).toBe('auto')
    expect(wrapper.find('[data-slot="trigger"]').attributes('dir')).toBeUndefined()
  })

  it('shows the body flat under the trigger, as ChatTool does, with no guide line or indent', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { ...props, defaultOpen: true }, slots })
    const classes = wrapper.find('[data-slot="body"]').classes()

    expect([...classes].sort()).toEqual(['pt-2', 'text-dimmed', 'text-sm', 'whitespace-pre-wrap'])
  })

  describe('variant', () => {
    const card = ['rounded-md', 'ring', 'ring-default', 'overflow-hidden', 'has-focus-visible:outline-3', 'has-focus-visible:ring-primary']

    it('is inline by default: no ring, the focus outline on the trigger, the body and actions 8px under it', async () => {
      const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'Run pnpm lint?', actions }, slots })

      expect(wrapper.find('[data-slot="root"]').classes()).not.toContain('ring')
      expect(wrapper.find('[data-slot="trigger"]').classes()).toEqual(expect.arrayContaining(['rounded-sm', 'outline-primary/25', 'focus-visible:outline-3']))
      expect(wrapper.find('[data-slot="body"]').classes()).toContain('pt-2')
      expect(wrapper.find('[data-slot="actions"]').classes()).toContain('pt-2')
      expect(wrapper.find('[data-slot="trailingIcon"]').classes()).not.toContain('ms-auto')
    })

    it('is a card with the classes of the card of ChatTool', async () => {
      const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'Run pnpm lint?', variant: 'card', actions }, slots })

      expect(wrapper.find('[data-slot="root"]').classes()).toEqual(expect.arrayContaining(card))
      expect(wrapper.find('[data-slot="trigger"]').classes()).toEqual(expect.arrayContaining(['px-2', 'py-1', 'focus:outline-none']))
      expect(wrapper.find('[data-slot="trigger"]').classes()).not.toContain('focus-visible:outline-3')
      expect(wrapper.find('[data-slot="trailingIcon"]').classes()).toContain('ms-auto')
      expect(wrapper.find('[data-slot="body"]').classes()).toEqual(expect.arrayContaining(['border-t', 'border-default', 'p-2', 'max-h-[200px]', 'overflow-y-auto']))
      expect(wrapper.find('[data-slot="body"]').classes()).not.toContain('pt-2')
      expect(wrapper.find('[data-slot="actions"]').classes()).toEqual(expect.arrayContaining(['border-t', 'border-default', 'p-2']))
    })

    it('keeps a line in the body of a card inline, so a card never holds a card', async () => {
      const wrapper = await mountSuspended(ChatTraceLine, {
        props: { ...props, variant: 'card', defaultOpen: true },
        slots: { default: () => h(ChatTraceLine, { 'text': 'Read package.json', 'data-test': 'inner' }, { default: () => 'private' }) }
      })

      expect(wrapper.find('[data-slot="root"]').classes()).toContain('ring')
      expect(wrapper.find('[data-test="inner"]').classes()).not.toContain('ring')
    })

    it('lets a line in the body of a card be a card when it asks for it', async () => {
      const wrapper = await mountSuspended(ChatTraceLine, {
        props: { ...props, variant: 'card', defaultOpen: true },
        slots: { default: () => h(ChatTraceLine, { 'text': 'Read package.json', 'variant': 'card', 'data-test': 'inner' }) }
      })

      expect(wrapper.find('[data-test="inner"]').classes()).toContain('ring')
    })

    it('passes axe as a card', async () => {
      const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'Run pnpm lint?', variant: 'card', actions }, slots })

      expect(await axe(wrapper.element)).toHaveNoViolations()
    })
  })

  it('makes the trigger as wide as the line, as ChatTool does', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props, slots })
    const classes = wrapper.find('[data-slot="trigger"]').classes()

    expect(classes).toEqual(expect.arrayContaining(['w-full', 'min-w-0']))
    expect(classes).not.toContain('w-fit')
    expect(classes).not.toContain('max-w-full')
  })

  it('has no cursor or text alignment class on the trigger, which ChatTool does not have either', async () => {
    const button = await mountSuspended(ChatTraceLine, { props, slots })
    const link = await mountSuspended(ChatTraceLine, { props: { ...props, to: '/docs' } })

    for (const wrapper of [button, link]) {
      const classes = wrapper.find('[data-slot="trigger"]').classes()

      expect(classes).not.toContain('cursor-pointer')
      expect(classes.filter(name => /^text-(?:start|left|center|end|right)$/.test(name))).toEqual([])
      expect(classes).toEqual(expect.arrayContaining(['flex', 'items-center', 'hover:text-default']))
    }

    expect(button.find('[data-slot="trigger"]').classes()).toContain('disabled:cursor-default')
    expect(button.find('[data-slot="label"]').classes()).toContain('truncate')
  })

  it('gives every icon the gap of ChatTool, with no margin of its own', async () => {
    const collapsible = await mountSuspended(ChatTraceLine, { props: { ...props, icon: 'i-lucide-terminal' }, slots })
    const link = await mountSuspended(ChatTraceLine, { props: { ...props, to: 'https://example.com', target: '_blank' } })

    expect(collapsible.find('[data-slot="trigger"]').classes()).toContain('gap-1.5')
    expect(collapsible.find('[data-slot="trigger"]').classes()).not.toContain('gap-2')

    for (const icon of [collapsible.find('[data-slot="trailingIcon"]'), link.find('[data-slot="externalIcon"]'), collapsible.find('[data-slot="leadingIcon"]')]) {
      expect(icon.classes().filter(name => /^-?m[sexy]?-/.test(name))).toEqual([])
    }
  })

  it('shows the down chevron of ChatTool that turns over when open, in both positions', async () => {
    const trailing = await mountSuspended(ChatTraceLine, { props, slots })
    const leading = await mountSuspended(ChatTraceLine, { props: { ...props, chevron: 'leading' }, slots })

    for (const [wrapper, slot] of [[trailing, 'trailingIcon'], [leading, 'chevronIcon']] as const) {
      const icon = wrapper.find(`[data-slot="${slot}"]`)

      expect(wrapper.findAllComponents(UIcon).find(item => item.attributes('data-slot') === slot)?.props('name')).toBe('i-lucide-chevron-down')
      expect(icon.classes()).toContain('group-data-[state=open]:rotate-180')
      expect(icon.classes().filter(name => name.startsWith('rtl:'))).toEqual([])
    }
  })

  it('renders actions as extra small buttons after the content, outside the trigger', async () => {
    const onClick = vi.fn()
    const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'Run pnpm lint?', actions: [{ label: 'Approve', onClick }, { label: 'Deny', size: 'sm' as const }] }, slots })
    const row = wrapper.find('[data-slot="actions"]')
    const buttons = row.findAllComponents(UButton) as VueWrapper[]

    expect(buttons.map(button => button.text())).toEqual(['Approve', 'Deny'])
    expect(buttons.map(button => (button.props() as { size?: string }).size)).toEqual(['xs', 'sm'])
    expect(wrapper.find('[data-slot="trigger"] [data-slot="actions"]').exists()).toBe(false)
    expect(row.element.previousElementSibling).toBe(wrapper.find('[data-slot="content"]').element)
    expect(row.classes()).toEqual(expect.arrayContaining(['flex', 'justify-end', 'gap-1.5', 'pt-2']))

    await buttons[0]!.trigger('click')

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('renders no actions element without actions', async () => {
    const empty = await mountSuspended(ChatTraceLine, { props: { ...props, actions: [] } })
    const none = await mountSuspended(ChatTraceLine, { props })

    expect(empty.find('[data-slot="actions"]').exists()).toBe(false)
    expect(none.find('[data-slot="actions"]').exists()).toBe(false)
  })

  it('replaces the buttons with the actions slot', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { ...props, actions }, slots: { actions: () => h('button', { type: 'button' }, 'Retry') } })

    expect(wrapper.find('[data-slot="actions"]').text()).toBe('Retry')
  })

  it('exposes its trigger element as triggerRef', async () => {
    const button = await mountSuspended(ChatTraceLine, { props, slots })
    const plain = await mountSuspended(ChatTraceLine, { props })
    const exposed = (wrapper: { vm: unknown }) => (wrapper.vm as { triggerRef?: HTMLElement }).triggerRef

    expect(exposed(button)).toBe(button.find('[data-slot="trigger"]').element)
    expect(exposed(button)!.tagName).toBe('BUTTON')
    expect(exposed(plain)).toBe(plain.find('[data-slot="trigger"]').element)
    expect(exposed(plain)!.tagName).not.toBe('BUTTON')
  })

  it('stays plain text with actions and no content', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { ...props, actions } })

    expect(wrapper.find('[data-slot="trigger"]').element.tagName).toBe('SPAN')
    expect(wrapper.find('[data-slot="actions"]').attributes('data-state')).toBe('closed')
  })

  it('opens when it has actions and content', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { ...props, actions }, slots })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('open')
    expect(wrapper.find('[data-slot="actions"]').attributes('data-state')).toBe('open')
    expect(wrapper.emitted('update:open')).toBeUndefined()
  })

  it('opens when actions appear later, and stays as the reader left it when they go', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props, slots })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('closed')

    await wrapper.setProps({ actions })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('open')
    expect(wrapper.emitted('update:open')).toBeUndefined()

    await wrapper.find('[data-slot="trigger"]').trigger('click')
    await wrapper.setProps({ actions: undefined })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('closed')
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })

  it('closes again when the actions go, if only the actions opened it', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { ...props, actions }, slots })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('open')

    await wrapper.setProps({ actions: undefined })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('closed')
    expect(wrapper.emitted('update:open')).toBeUndefined()
  })

  it('stays open when the actions go, once the reader opened it themselves', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { ...props, actions }, slots })
    const trigger = wrapper.find('[data-slot="trigger"]')

    await trigger.trigger('click')
    await trigger.trigger('click')
    await wrapper.setProps({ actions: undefined })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('open')
    expect(wrapper.emitted('update:open')).toEqual([[false], [true]])
  })

  it('stays open when the actions go, if the reader had opened it before they came', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props, slots })

    await wrapper.find('[data-slot="trigger"]').trigger('click')
    await wrapper.setProps({ actions })
    await wrapper.setProps({ actions: undefined })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('open')
  })

  it('stays closed when the reader opened and closed it before the actions came', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props, slots })
    const trigger = wrapper.find('[data-slot="trigger"]')
    const state = () => wrapper.find('[data-slot="root"]').attributes('data-state')

    await trigger.trigger('click')
    await trigger.trigger('click')
    await wrapper.setProps({ actions })

    expect(state()).toBe('closed')
    expect(wrapper.find('[data-slot="actions"]').exists()).toBe(true)

    await wrapper.setProps({ actions: undefined })

    expect(state()).toBe('closed')
    expect(wrapper.emitted('update:open')).toEqual([[true], [false]])
  })

  it('does not open for a second set of actions once the reader closed it during the first', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { ...props, actions }, slots })
    const state = () => wrapper.find('[data-slot="root"]').attributes('data-state')

    await wrapper.find('[data-slot="trigger"]').trigger('click')
    await wrapper.setProps({ actions: undefined })
    await wrapper.setProps({ actions })

    expect(state()).toBe('closed')
  })

  it('stays open when the actions go with defaultOpen', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { ...props, actions, defaultOpen: true }, slots })

    await wrapper.setProps({ actions: undefined })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('open')
  })

  it.each([
    ['defaultOpen is false', { defaultOpen: false }],
    ['open is false', { open: false }]
  ])('does not open for actions when %s', async (_name, extra) => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { ...props, actions, ...extra }, slots })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('closed')
    expect(wrapper.find('[data-slot="actions"]').attributes('data-state')).toBe('closed')
  })

  describe('a body that scrolls', () => {
    const overflow = (el: Element) => {
      Object.defineProperty(el, 'scrollHeight', { configurable: true, get: () => 500 })
      Object.defineProperty(el, 'clientHeight', { configurable: true, get: () => 200 })
    }

    it('is not a tab stop when its text overflows a body that is not a scroll container', async () => {
      const wrapper = await mountSuspended(ChatTraceLine, { attachTo: document.body, props: { text: 'Ran pnpm install', defaultOpen: true }, slots: { default: () => 'one' } })
      const body = wrapper.find('[data-slot="body"]')

      overflow(body.element)
      await wrapper.setProps({ suffix: '2s' })
      await new Promise(resolve => setTimeout(resolve, 0))

      expect(body.attributes('tabindex')).toBeUndefined()
      expect(body.attributes('role')).toBeUndefined()

      wrapper.unmount()
    })

    it('is a tab stop named by the text in a card, with no scroll shadow, as the card of ChatTool has none', async () => {
      const wrapper = await mountSuspended(ChatTraceLine, { attachTo: document.body, props: { text: 'Ran pnpm install', variant: 'card', defaultOpen: true }, slots: { default: () => 'one' } })
      const body = wrapper.find('[data-slot="body"]')

      ;(body.element as HTMLElement).style.overflowY = 'auto'
      overflow(body.element)
      await wrapper.setProps({ suffix: '2s' })
      await new Promise(resolve => setTimeout(resolve, 0))

      expect(body.attributes('tabindex')).toBe('0')
      expect(body.attributes('role')).toBe('region')
      expect(body.attributes('aria-label')).toBe('Ran pnpm install')
      expect(body.attributes('style')).not.toContain('mask-image')

      wrapper.unmount()
    })
  })

  it('leaves aria-hidden to the icons', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { ...props, icon: 'i-lucide-terminal' }, slots })

    expect(wrapper.find('[data-slot="leading"]').attributes('aria-hidden')).toBeUndefined()
    expect(wrapper.find('[data-slot="leadingIcon"]').attributes('aria-hidden')).toBe('true')
    expect(wrapper.find('[data-slot="trailingIcon"]').attributes('aria-hidden')).toBe('true')
  })

  it.each([
    ['static', { props }],
    ['collapsible', { props: { ...props, defaultOpen: true }, slots }],
    ['error', { props: { text: 'Failed to run pnpm lint', error: true }, slots }],
    ['link', { props: { text: 'Read the pnpm docs', to: 'https://pnpm.io', target: '_blank' } }],
    ['actions', { props: { text: 'Run pnpm lint?', actions }, slots }]
  ])('passes accessibility tests when %s', async (_name, options) => {
    const wrapper = await mountSuspended(ChatTraceLine, options)

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  describe('suffixTitle', () => {
    it('is the title of the suffix', async () => {
      const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'charge', suffix: '.../api/checkout.ts:12', suffixTitle: '/home/app/server/api/checkout.ts:12' } })

      expect(wrapper.find('[data-slot="suffix"]').attributes('title')).toBe('/home/app/server/api/checkout.ts:12')
    })

    it('leaves the suffix without a title when it is not given, and renders nothing with no suffix', async () => {
      const one = await mountSuspended(ChatTraceLine, { props: { text: 'charge', suffix: '12s' } })
      const two = await mountSuspended(ChatTraceLine, { props: { text: 'charge', suffixTitle: 'whole' } })

      expect(one.find('[data-slot="suffix"]').attributes('title')).toBeUndefined()
      expect(two.html()).not.toContain('title=')
    })
  })
})
