import { describe, it, expect } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import Trace from '../../src/runtime/components/Trace.vue'
import TraceLine from '../../src/runtime/components/TraceLine.vue'
import { renderEach } from '../component-render'

describe('TraceLine', () => {
  const props = {
    title: 'Ran pnpm install'
  }

  renderEach(TraceLine, [
    // Props
    ['with title', { props }],
    ['with description', { props: { ...props, description: '14s' } }],
    ['with icon', { props: { ...props, icon: 'i-lucide-terminal' } }],
    ['with trailingIcon', { props: { ...props, trailingIcon: 'i-lucide-check' } }],
    ['with status running', { props: { title: 'Running pnpm build', status: 'running' as const } }],
    ['with status running and icon', { props: { title: 'Running pnpm build', status: 'running' as const, icon: 'i-lucide-package' } }],
    ['with status running and loadingIcon', { props: { title: 'Running pnpm build', status: 'running' as const, loadingIcon: 'i-lucide-loader' } }],
    ['with status running and shimmer', { props: { title: 'Running pnpm build', status: 'running' as const, shimmer: { duration: 3, spread: 4 } } }],
    ['with status error', { props: { title: 'Failed to run pnpm lint', status: 'error' as const } }],
    ['with status pending', { props: { title: 'Run pnpm test', status: 'pending' as const } }],
    ['with content', { props: { ...props, content: 'Done in 2.1s' } }],
    ['with content and defaultOpen', { props: { ...props, content: 'Done in 2.1s', defaultOpen: true } }],
    ['with content and status error', { props: { title: 'Failed to run pnpm lint', content: 'Exit code 1', status: 'error' as const } }],
    ['with content and disabled', { props: { ...props, content: 'Done in 2.1s', disabled: true } }],
    ['with chevron leading', { props: { ...props, content: 'Done in 2.1s', chevron: 'leading' as const } }],
    ['with chevron leading and icon', { props: { ...props, content: 'Done in 2.1s', chevron: 'leading' as const, icon: 'i-lucide-terminal' } }],
    ['with chevronIcon', { props: { ...props, content: 'Done in 2.1s', chevronIcon: 'i-lucide-arrow-down' } }],
    ['with to', { props: { title: 'Read the pnpm docs', to: '/docs' } }],
    ['with to and target', { props: { title: 'Read the pnpm docs', to: 'https://pnpm.io', target: '_blank' } }],
    ['with class', { props: { ...props, class: 'my-5' } }],
    ['with ui', { props: { ...props, description: '14s', ui: { description: 'font-mono' } } }],
    // Slots
    ['with default slot', { props, slots: { default: () => 'Line output' } }],
    ['with a nested trace', { props: { ...props, defaultOpen: true }, slots: { default: () => h(Trace, { items: [{ title: 'Read package.json' }] }) } }],
    ['with leading slot', { props, slots: { leading: () => 'L' } }],
    ['with title slot', { slots: { title: () => 'Custom title' } }],
    ['with description slot', { props, slots: { description: () => 'Custom description' } }],
    ['with trailing slot', { props, slots: { trailing: () => 'T' } }]
  ])

  it('is plain text and not a tab stop without content or link', async () => {
    const wrapper = await mountSuspended(TraceLine, { props })
    const line = wrapper.find('[data-slot="line"]')

    expect(line.element.tagName).toBe('SPAN')
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.find('[data-slot="content"]').exists()).toBe(false)
  })

  it('becomes a button that expands when it has content', async () => {
    const wrapper = await mountSuspended(TraceLine, { props: { ...props, content: 'Done in 2.1s' } })
    const line = wrapper.find('[data-slot="line"]')

    expect(line.element.tagName).toBe('BUTTON')
    expect(line.attributes('type')).toBe('button')
    expect(line.attributes('aria-expanded')).toBe('false')

    await line.trigger('click')

    expect(line.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('open')
    expect(wrapper.find('[data-slot="body"]').text()).toBe('Done in 2.1s')
    expect(wrapper.emitted('update:open')).toEqual([[true]])
  })

  it('starts open with defaultOpen', async () => {
    const wrapper = await mountSuspended(TraceLine, { props: { ...props, content: 'Done in 2.1s', defaultOpen: true } })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('open')
  })

  it('is controlled by the open prop', async () => {
    const wrapper = await mountSuspended(TraceLine, { props: { ...props, content: 'Done in 2.1s', open: false } })

    await wrapper.find('[data-slot="line"]').trigger('click')

    expect(wrapper.emitted('update:open')).toEqual([[true]])
    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('closed')

    await wrapper.setProps({ open: true })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('open')
  })

  it('does not expand when disabled', async () => {
    const wrapper = await mountSuspended(TraceLine, { props: { ...props, content: 'Done in 2.1s', disabled: true } })

    await wrapper.find('[data-slot="line"]').trigger('click')

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('closed')
  })

  it('becomes collapsible when a conditional default slot appears', async () => {
    const ready = ref(false)
    const Parent = defineComponent({
      setup() {
        return () => h(TraceLine, props, ready.value ? { default: () => 'Output' } : {})
      }
    })

    const wrapper = await mountSuspended(Parent)
    expect(wrapper.find('[data-slot="line"]').element.tagName).toBe('SPAN')

    ready.value = true
    await nextTick()

    expect(wrapper.find('[data-slot="line"]').element.tagName).toBe('BUTTON')
    expect(wrapper.find('[data-slot="chevronIcon"]').exists()).toBe(true)
  })

  it('renders a link with to', async () => {
    const wrapper = await mountSuspended(TraceLine, { props: { title: 'Read the pnpm docs', to: '/docs' } })
    const line = wrapper.find('[data-slot="line"]')

    expect(line.element.tagName).toBe('A')
    expect(line.attributes('href')).toBe('/docs')
    expect(wrapper.find('[data-slot="external"]').exists()).toBe(false)
  })

  it('announces a link that opens in a new tab', async () => {
    const wrapper = await mountSuspended(TraceLine, { props: { title: 'Read the pnpm docs', to: 'https://pnpm.io', target: '_blank' } })

    expect(wrapper.find('[data-slot="line"]').attributes('target')).toBe('_blank')
    expect(wrapper.find('[data-slot="external"]').text()).toBe('(opens in a new tab)')
    expect(wrapper.find('[data-slot="external"]').classes()).toContain('sr-only')
    expect(wrapper.find('[data-slot="trailingIcon"]').exists()).toBe(true)
  })

  it('prefers the collapsible over the link when it has both', async () => {
    const wrapper = await mountSuspended(TraceLine, { props: { ...props, to: '/docs', content: 'Done in 2.1s' } })

    expect(wrapper.find('[data-slot="line"]').element.tagName).toBe('BUTTON')
  })

  it('exposes the status and shimmers the title only while running', async () => {
    const wrapper = await mountSuspended(TraceLine, { props: { title: 'Running pnpm build', status: 'running' } })

    expect(wrapper.find('[data-slot="root"]').attributes('data-status')).toBe('running')
    expect(wrapper.find('[data-slot="title"] [data-slot="base"]').exists()).toBe(true)

    await wrapper.setProps({ title: 'Failed to run pnpm build', status: 'error' })

    expect(wrapper.find('[data-slot="root"]').attributes('data-status')).toBe('error')
    expect(wrapper.find('[data-slot="title"] [data-slot="base"]').exists()).toBe(false)
    expect(wrapper.find('[data-slot="line"]').classes()).toContain('text-error')
  })

  it('keeps the trailing chevron visible and swaps the icon for a leading chevron on hover', async () => {
    const trailing = await mountSuspended(TraceLine, { props: { ...props, content: 'Done in 2.1s' } })

    expect(trailing.find('[data-slot="chevronIcon"]').classes()).not.toContain('opacity-0')

    const leading = await mountSuspended(TraceLine, { props: { ...props, content: 'Done in 2.1s', chevron: 'leading', icon: 'i-lucide-terminal' } })

    expect(leading.find('[data-slot="leading"] [data-slot="chevronIcon"]').classes()).toContain('opacity-0')
    expect(leading.find('[data-slot="leadingIcon"]').classes()).toContain('group-hover:opacity-0')
  })

  it('shows a spinning loading icon while running without an icon', async () => {
    const wrapper = await mountSuspended(TraceLine, { props: { title: 'Running pnpm build', status: 'running' } })
    const icon = wrapper.find('[data-slot="leadingIcon"]')

    expect(icon.classes()).toContain('i-lucide:loader-circle')
    expect(icon.classes()).toContain('animate-spin')

    await wrapper.setProps({ title: 'Ran pnpm build', status: undefined })

    expect(wrapper.find('[data-slot="leadingIcon"]').exists()).toBe(false)
  })

  it('uses loadingIcon for the spinner', async () => {
    const wrapper = await mountSuspended(TraceLine, { props: { title: 'Running pnpm build', status: 'running', loadingIcon: 'i-lucide-loader' } })

    expect(wrapper.find('[data-slot="leadingIcon"]').classes()).toContain('i-lucide:loader')
    expect(wrapper.find('[data-slot="leadingIcon"]').classes()).toContain('animate-spin')
  })

  it('keeps an icon set by the user while running, without spinning it', async () => {
    const wrapper = await mountSuspended(TraceLine, { props: { title: 'Running pnpm publish', status: 'running', icon: 'i-lucide-package' } })
    const icon = wrapper.find('[data-slot="leadingIcon"]')

    expect(icon.classes()).toContain('i-lucide:package')
    expect(icon.classes()).not.toContain('animate-spin')
  })

  it('does not show a loading icon for other statuses', async () => {
    const wrapper = await mountSuspended(TraceLine, { props: { title: 'Run pnpm test', status: 'pending' } })

    expect(wrapper.find('[data-slot="leadingIcon"]').exists()).toBe(false)
  })

  it('only scopes the guide line to content that holds a nested trace', async () => {
    const text = await mountSuspended(TraceLine, { props: { ...props, content: 'Done in 2.1s', defaultOpen: true } })
    const textBody = text.find('[data-slot="body"]')

    expect(textBody.classes()).not.toContain('border-s')
    expect(textBody.classes()).toContain('has-[>[data-trace]]:border-s')
    expect(textBody.element.matches(':has(> [data-trace])')).toBe(false)

    const nested = await mountSuspended(TraceLine, {
      props: { ...props, defaultOpen: true },
      slots: { default: () => h(Trace, { items: [{ title: 'Read package.json' }] }) }
    })

    expect(nested.find('[data-slot="body"]').element.matches(':has(> [data-trace])')).toBe(true)
  })

  it('hides the leading icon from assistive tech', async () => {
    const wrapper = await mountSuspended(TraceLine, { props: { ...props, icon: 'i-lucide-terminal' } })

    expect(wrapper.find('[data-slot="leading"]').attributes('aria-hidden')).toBe('true')
  })

  it.each([
    ['static', { props }],
    ['collapsible', { props: { ...props, content: 'Done in 2.1s', defaultOpen: true } }],
    ['link', { props: { title: 'Read the pnpm docs', to: 'https://pnpm.io', target: '_blank' } }]
  ])('passes accessibility tests when %s', async (_name, options) => {
    const wrapper = await mountSuspended(TraceLine, options)

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
})
