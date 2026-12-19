import { describe, it, expect, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatConfirmation from '../../src/runtime/components/ChatConfirmation.vue'
import { iconName, renderEach } from '../component-render'

describe('ChatConfirmation', () => {
  const props = {
    text: 'Run rm -rf dist?',
    icon: 'i-lucide-terminal'
  }

  const slots = {
    default: () => '$ rm -rf dist'
  }

  const line = '[data-slot="root"] > [data-slot="root"]'
  const labels = (wrapper: { findAll: (selector: string) => { text: () => string }[] }) => wrapper.findAll('[data-slot="actions"] button').map(button => button.text())

  renderEach(ChatConfirmation, [
    // Props
    ['waiting', { props }],
    ['waiting with description', { props: { ...props, description: 'The command runs in this project.' } }],
    ['waiting with content', { props, slots }],
    ['approved', { props: { text: 'Ran rm -rf dist', icon: 'i-lucide-terminal', approved: true } }],
    ['approved and streaming', { props: { text: 'Running rm -rf dist', icon: 'i-lucide-terminal', approved: true, streaming: true } }],
    ['denied', { props: { text: 'Denied rm -rf dist', icon: 'i-lucide-terminal', approved: false } }],
    ['with error', { props: { text: 'Failed to run rm -rf dist', error: true } }],
    ['with loading', { props: { ...props, loading: true } }],
    ['with suffix', { props: { ...props, suffix: '2s' } }],
    ['with approveLabel and denyLabel', { props: { ...props, approveLabel: 'Autoriser', denyLabel: 'Refuser' } }],
    ['with actions', { props: { ...props, actions: [{ label: 'Always allow' }, { label: 'Once' }] } }],
    ['with disabled', { props: { ...props, disabled: true }, slots }],
    ['with class', { props: { ...props, class: 'my-5' } }],
    ['with ui', { props: { ...props, description: 'The command runs in this project.', ui: { description: 'italic', actions: 'gap-3' } } }],
    // Slots
    ['with description slot', { props, slots: { description: () => h('code', 'rm -rf dist') } }],
    ['with actions slot', { props, slots: { actions: () => h('button', { type: 'button' }, 'Allow') } }]
  ])

  it('shows Approve then Deny in a bordered group while it waits', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, { props: { ...props, description: 'The command runs in this project.' } })
    const root = wrapper.find('[data-slot="root"]')
    const description = wrapper.find('[data-slot="description"]')

    expect(labels(wrapper)).toEqual(['Approve', 'Deny'])
    expect(root.classes()).toEqual(expect.arrayContaining(['outline', 'outline-offset-8', 'outline-default', 'rounded-md']))
    expect(root.attributes('role')).toBe('group')
    expect(root.attributes('aria-label')).toBe('Run rm -rf dist?')
    expect(root.attributes('aria-describedby')).toBe(description.attributes('id'))
    expect(description.text()).toBe('The command runs in this project.')
    expect(description.element.parentElement).toBe(wrapper.find('[data-slot="actions"]').element)
    expect(wrapper.find('[data-slot="actions"]').classes()).toContain('flex-wrap')
  })

  it.each([
    ['waiting', {}],
    ['approved', { approved: true }],
    ['denied', { approved: false }],
    ['failed', { error: true }],
    ['loading', { loading: true }]
  ])('takes no space for its edge when %s: no padding, margin, border or ring on the root', async (_name, state) => {
    const wrapper = await mountSuspended(ChatConfirmation, { props: { ...props, ...state } })
    const classes = wrapper.find('[data-slot="root"]').classes()

    expect(classes.filter(name => /^-?(?:[pm][a-z]?|border|ring|gap|inset)(?:-|$)/.test(name))).toEqual([])
    expect(classes).toContain('w-full')
  })

  it.each([
    ['approved', { approved: true }],
    ['denied', { approved: false }],
    ['failed', { error: true }],
    ['loading', { loading: true }]
  ])('draws the edge as an outline only while it waits, and differs in nothing else when %s', async (_name, state) => {
    const edge = ['outline', 'outline-offset-8', 'outline-default']
    const wrapper = await mountSuspended(ChatConfirmation, { props })
    const root = wrapper.find('[data-slot="root"]')
    const waiting = root.classes()

    expect(waiting).toEqual(expect.arrayContaining(edge))

    await wrapper.setProps(state)

    expect(root.classes().filter(name => edge.includes(name))).toEqual([])
    expect(root.classes().filter(name => name !== 'outline-primary/25').sort()).toEqual(waiting.filter(name => !edge.includes(name)).sort())

    const mounted = await mountSuspended(ChatConfirmation, { props: { ...props, ...state } })

    expect(mounted.find('[data-slot="root"]').classes().sort()).toEqual(root.classes().sort())
  })

  it.each([
    ['approved', { approved: true }],
    ['denied', { approved: false }]
  ])('keeps every class that places the text when %s', async (_name, state) => {
    const position = (wrapper: { find: (selector: string) => { classes: () => string[] } }) => ['[data-slot="root"]', line, '[data-slot="trigger"]', '[data-slot="leading"]', '[data-slot="label"]']
      .map(selector => wrapper.find(selector).classes().filter(name => !/^(?:outline(?:-|$)|text-(?:muted|default|error)|hover:|opacity-)/.test(name)).sort())
    const wrapper = await mountSuspended(ChatConfirmation, { props: { ...props, description: 'The command runs in this project.' } })
    const waiting = position(wrapper)

    await wrapper.setProps(state)

    expect(position(wrapper)).toEqual(waiting)
  })

  it('emits respond with the answer', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, { props })
    const buttons = wrapper.findAll('[data-slot="actions"] button')

    await buttons[0]!.trigger('click')
    await buttons[1]!.trigger('click')

    expect(wrapper.emitted('respond')).toEqual([[true], [false]])
  })

  it.each([
    ['approved', { approved: true, text: 'Ran rm -rf dist' }],
    ['denied', { approved: false, text: 'Denied rm -rf dist' }]
  ])('removes the buttons, the border and the description once %s', async (_name, state) => {
    const wrapper = await mountSuspended(ChatConfirmation, { props: { ...props, description: 'The command runs in this project.' } })

    await wrapper.setProps(state)

    const root = wrapper.find('[data-slot="root"]')

    expect(wrapper.find('[data-slot="actions"]').exists()).toBe(false)
    expect(wrapper.find('[data-slot="description"]').exists()).toBe(false)
    expect(wrapper.find('button').exists()).toBe(false)
    expect(root.classes()).not.toContain('outline-default')
    expect(root.attributes('role')).toBeUndefined()
    expect(root.attributes('aria-label')).toBeUndefined()
    expect(root.attributes('aria-describedby')).toBeUndefined()
  })

  it.each([
    ['waiting', {}],
    ['approved', { approved: true, text: 'Ran rm -rf dist' }],
    ['denied', { approved: false, text: 'Denied rm -rf dist' }],
    ['failed', { error: true, text: 'Failed to run rm -rf dist' }]
  ])('has no live region of its own when %s: the answer is the text of the line, once', async (_name, state) => {
    const wrapper = await mountSuspended(ChatConfirmation, { props })

    await wrapper.setProps(state)

    const text = (state as { text?: string }).text ?? props.text

    expect(wrapper.find('[role="status"], [role="alert"], [role="log"], [aria-live]').exists()).toBe(false)
    expect(wrapper.find('[data-slot="status"]').exists()).toBe(false)
    expect(wrapper.find('[data-slot="label"]').text()).toBe(text)
    expect(wrapper.text().split(text).length - 1).toBe(1)
  })

  it.each([
    ['disabled', { disabled: true }],
    ['approved', { approved: true }],
    ['denied', { approved: false }],
    ['loading', { loading: true }],
    ['failed', { error: true }]
  ])('does not emit from the approve and deny of the actions slot when %s', async (_name, state) => {
    let given: { approve: () => void, deny: () => void } | undefined

    const wrapper = await mountSuspended(ChatConfirmation, {
      props,
      slots: {
        actions: (slotProps: { approve: () => void, deny: () => void }) => {
          given = slotProps

          return h('button', { type: 'button' }, 'Yes')
        }
      }
    })

    await wrapper.setProps(state)

    given!.approve()
    given!.deny()

    expect(wrapper.emitted('respond')).toBeUndefined()
  })

  it('emits from the approve and deny of the actions slot while it waits', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, {
      props,
      slots: { actions: ({ approve, deny }: { approve: () => void, deny: () => void }) => [h('button', { type: 'button', onClick: deny }, 'No'), h('button', { type: 'button', onClick: approve }, 'Yes')] }
    })
    const buttons = wrapper.findAll('[data-slot="actions"] button')

    await buttons[0]!.trigger('click')
    await buttons[1]!.trigger('click')

    expect(wrapper.emitted('respond')).toEqual([[false], [true]])
  })

  it('shows Approve and Deny when actions is an empty list', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, { props: { ...props, actions: [] } })

    expect(wrapper.findAll('[data-slot="actions"] button').map(button => button.text())).toEqual(['Approve', 'Deny'])
  })

  it('emits respond for each click until the caller sets approved, and never after', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, { props })
    const buttons = wrapper.findAll('[data-slot="actions"] button')

    await buttons[0]!.trigger('click')
    await buttons[1]!.trigger('click')

    expect(wrapper.emitted('respond')).toEqual([[true], [false]])

    await wrapper.setProps({ approved: true })
    await buttons[1]!.trigger('click')

    expect(wrapper.emitted('respond')).toHaveLength(2)
  })

  it('does not color a denial as an error and keeps the icon', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, { props: { text: 'Denied rm -rf dist', icon: 'i-lucide-terminal', approved: false } })

    expect(wrapper.find('[data-slot="trigger"]').classes()).not.toContain('text-error')
    expect(iconName(wrapper, '[data-slot="leadingIcon"]')).toBe('i-lucide-terminal')
  })

  it.each([
    ['error', { error: true }],
    ['loading', { loading: true }],
    ['error after an approval', { error: true, approved: true }]
  ])('shows no buttons on %s', async (_name, extra) => {
    const wrapper = await mountSuspended(ChatConfirmation, { props: { ...props, ...extra } })

    expect(wrapper.find('[data-slot="actions"]').exists()).toBe(false)
    expect(wrapper.find('[data-slot="root"]').classes()).not.toContain('outline-default')
  })

  it('passes the state booleans to the line', async () => {
    const error = await mountSuspended(ChatConfirmation, { props: { ...props, error: true } })
    const loading = await mountSuspended(ChatConfirmation, { props: { ...props, loading: true } })
    const streaming = await mountSuspended(ChatConfirmation, { props: { ...props, approved: true, streaming: true } })

    expect(error.find('[data-slot="trigger"]').classes()).toContain('text-error')
    expect(iconName(error, '[data-slot="leadingIcon"]')).toBe('i-lucide-circle-x')
    expect(iconName(loading, '[data-slot="leadingIcon"]')).toBe('i-lucide-loader-circle')
    expect(streaming.find('[data-slot="label"] [data-slot="base"]').exists()).toBe(true)
  })

  it('opens the detail while it waits and lets the reader close it', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, { props, slots })

    expect(wrapper.find(line).attributes('data-state')).toBe('open')
    expect(wrapper.find('[data-slot="body"]').text()).toBe('$ rm -rf dist')

    await wrapper.find('[data-slot="trigger"]').trigger('click')

    expect(wrapper.find(line).attributes('data-state')).toBe('closed')
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })

  it.each([
    ['approved', true],
    ['denied', false]
  ])('closes the detail once %s, as an answered confirmation is on a fresh load', async (_name, approved) => {
    const wrapper = await mountSuspended(ChatConfirmation, { props, slots })
    const fresh = await mountSuspended(ChatConfirmation, { props: { ...props, approved }, slots })

    expect(wrapper.find(line).attributes('data-state')).toBe('open')

    await wrapper.setProps({ approved })

    expect(wrapper.find('[data-slot="actions"]').exists()).toBe(false)
    expect(wrapper.find(line).attributes('data-state')).toBe('closed')
    expect(fresh.find(line).attributes('data-state')).toBe('closed')
    expect(wrapper.emitted('update:open')).toBeUndefined()
  })

  it('keeps the detail open after the answer when the reader opened it themselves', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, { props, slots })
    const trigger = wrapper.find('[data-slot="trigger"]')

    await trigger.trigger('click')
    await trigger.trigger('click')
    await wrapper.setProps({ approved: true })

    expect(wrapper.find(line).attributes('data-state')).toBe('open')
  })

  it('keeps the detail closed after the answer when the reader closed it', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, { props, slots })

    await wrapper.find('[data-slot="trigger"]').trigger('click')
    await wrapper.setProps({ approved: true })

    expect(wrapper.find(line).attributes('data-state')).toBe('closed')
  })

  it('keeps the detail closed with defaultOpen false', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, { props: { ...props, defaultOpen: false }, slots })

    expect(wrapper.find(line).attributes('data-state')).toBe('closed')
  })

  it('replaces the default buttons with the actions prop', async () => {
    const onClick = vi.fn()
    const wrapper = await mountSuspended(ChatConfirmation, { props: { ...props, actions: [{ label: 'Always allow', onClick }] } })

    expect(labels(wrapper)).toEqual(['Always allow'])

    await wrapper.find('[data-slot="actions"] button').trigger('click')

    expect(onClick).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('respond')).toBeUndefined()
  })

  it('gives the actions slot approve and deny', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, {
      props: { ...props, description: 'The command runs in this project.' },
      slots: {
        actions: ({ approve, deny }: { approve: () => void, deny: () => void }) => [
          h('button', { type: 'button', onClick: deny }, 'No'),
          h('button', { type: 'button', onClick: approve }, 'Yes')
        ]
      }
    })

    expect(labels(wrapper)).toEqual(['No', 'Yes'])
    expect(wrapper.find('[data-slot="description"]').exists()).toBe(true)

    await wrapper.findAll('[data-slot="actions"] button')[1]!.trigger('click')

    expect(wrapper.emitted('respond')).toEqual([[true]])

    await wrapper.setProps({ approved: true })

    expect(wrapper.find('[data-slot="actions"]').exists()).toBe(false)
  })

  it('disables the buttons and the line with disabled', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, { props: { ...props, disabled: true }, slots })
    const buttons = wrapper.findAll('[data-slot="actions"] button')

    expect(buttons.map(button => button.attributes('disabled'))).toEqual(['', ''])

    await buttons[0]!.trigger('click')

    expect(wrapper.emitted('respond')).toBeUndefined()
    expect(wrapper.find('[data-slot="trigger"]').attributes('disabled')).toBe('')
  })

  it('moves the focus to the trigger when the focused button is removed', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, { props, slots, attachTo: document.body })
    const approve = wrapper.find('[data-slot="actions"] button').element as HTMLElement

    approve.focus()
    expect(document.activeElement).toBe(approve)

    await wrapper.setProps({ approved: true })
    await nextTick()

    expect(document.activeElement).toBe(wrapper.find('[data-slot="trigger"]').element)

    wrapper.unmount()
  })

  it('moves the focus to the root when there is no trigger button, and drops the tab stop on blur', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, { props, attachTo: document.body })
    const root = wrapper.find('[data-slot="root"]')

    ;(wrapper.findAll('[data-slot="actions"] button')[1]!.element as HTMLElement).focus()

    await wrapper.setProps({ approved: false })
    await nextTick()
    await nextTick()

    expect(document.activeElement).toBe(root.element)
    expect(root.attributes('tabindex')).toBe('-1')

    await root.trigger('blur')

    expect(root.attributes('tabindex')).toBeUndefined()

    wrapper.unmount()
  })

  it('leaves the focus alone when it was elsewhere', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, { props, slots, attachTo: document.body })

    await wrapper.setProps({ approved: true })
    await nextTick()

    expect(wrapper.find('[data-slot="root"]').attributes('tabindex')).toBeUndefined()
    expect(wrapper.element.contains(document.activeElement)).toBe(false)

    wrapper.unmount()
  })

  it.each([
    ['waiting', { props: { ...props, description: 'The command runs in this project.' }, slots }],
    ['approved', { props: { text: 'Ran rm -rf dist', approved: true }, slots }],
    ['denied', { props: { text: 'Denied rm -rf dist', approved: false } }],
    ['failed', { props: { text: 'Failed to run rm -rf dist', error: true }, slots }]
  ])('passes accessibility tests when %s', async (_name, options) => {
    const wrapper = await mountSuspended(ChatConfirmation, options)

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
})
