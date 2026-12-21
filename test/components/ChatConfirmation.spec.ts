import { describe, it, expect, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import UButton from '@nuxt/ui/components/Button.vue'
import ChatTraceLine from '../../src/runtime/components/ChatTraceLine.vue'
import ChatConfirmation from '../../src/runtime/components/ChatConfirmation.vue'
import { iconName, renderEach } from '../component-render'
import { describeForwarding } from '../forwarding'

describe('ChatConfirmation', () => {
  const props = {
    text: 'Run dropdb staging_copy?',
    icon: 'i-lucide-terminal'
  }

  const slots = {
    default: () => '$ dropdb staging_copy'
  }

  const line = '[data-slot="root"] > [data-slot="root"]'
  const labels = (wrapper: { findAll: (selector: string) => { text: () => string }[] }) => wrapper.findAll('[data-slot="actions"] button').map(button => button.text())

  renderEach(ChatConfirmation, [
    // Props
    ['waiting', { props }],
    ['waiting with description', { props: { ...props, description: 'The command runs in this project.' } }],
    ['waiting with content', { props, slots }],
    ['approved', { props: { text: 'Ran dropdb staging_copy', icon: 'i-lucide-terminal', approved: true } }],
    ['approved and streaming', { props: { text: 'Running dropdb staging_copy', icon: 'i-lucide-terminal', approved: true, streaming: true } }],
    ['denied', { props: { text: 'Denied dropdb staging_copy', icon: 'i-lucide-terminal', approved: false } }],
    ['with error', { props: { text: 'Failed to run dropdb staging_copy', error: true } }],
    ['with loading', { props: { ...props, loading: true } }],
    ['with suffix', { props: { ...props, suffix: '2s' } }],
    ['with approveLabel and denyLabel', { props: { ...props, approveLabel: 'Autoriser', denyLabel: 'Refuser' } }],
    ['with actions', { props: { ...props, actions: [{ label: 'Always allow' }, { label: 'Once' }] } }],
    ['with disabled', { props: { ...props, disabled: true }, slots }],
    ['with class', { props: { ...props, class: 'my-5' } }],
    ['with ui', { props: { ...props, description: 'The command runs in this project.', ui: { description: 'italic', actions: 'gap-3' } } }],
    // Slots
    ['with description slot', { props, slots: { description: () => h('code', 'dropdb staging_copy') } }],
    ['with actions slot', { props, slots: { actions: () => h('button', { type: 'button' }, 'Allow') } }]
  ])

  it('shows Approve then Deny in a named group while it waits', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, { props: { ...props, description: 'The command runs in this project.' } })
    const root = wrapper.find('[data-slot="root"]')
    const description = wrapper.find('[data-slot="description"]')

    expect(labels(wrapper)).toEqual(['Approve', 'Deny'])
    expect(root.attributes('role')).toBe('group')
    expect(root.attributes('aria-label')).toBe('Run dropdb staging_copy?')
    expect(root.attributes('aria-describedby')).toBe(description.attributes('id'))
    expect(description.text()).toBe('The command runs in this project.')
    expect(description.element.parentElement).toBe(wrapper.find('[data-slot="body"]').element)
    expect(wrapper.find('[data-slot="actions"]').findAll('p')).toHaveLength(0)
  })

  it('opens the card on a description alone, with a trigger that is a button, and puts it under the detail when there is one', async () => {
    const alone = await mountSuspended(ChatConfirmation, { props: { ...props, description: 'The command runs in this project.' } })

    expect(alone.find('[data-slot="trigger"]').element.tagName).toBe('BUTTON')
    expect(alone.find('[data-slot="trigger"]').attributes('aria-expanded')).toBe('true')
    expect(alone.find('[data-slot="body"]').text()).toBe('The command runs in this project.')
    expect(alone.find('[data-slot="content"]').element.nextElementSibling?.getAttribute('data-slot')).toBe('actions')

    const both = await mountSuspended(ChatConfirmation, { props: { ...props, description: 'The command runs in this project.' }, slots: { default: () => h('code', 'dropdb staging_copy') } })

    expect([...both.find('[data-slot="body"]').element.children].map(child => child.tagName)).toEqual(['CODE', 'P'])
    expect(both.find('[data-slot="description"]').classes()).toContain('not-first:mt-2')

    const none = await mountSuspended(ChatConfirmation, { props })

    expect(none.find('[data-slot="trigger"]').element.tagName).toBe('SPAN')
    expect(none.find('[data-slot="body"]').exists()).toBe(false)
  })

  it('emits respond with the answer', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, { props })
    const buttons = wrapper.findAll('[data-slot="actions"] button')

    await buttons[0]!.trigger('click')
    await buttons[1]!.trigger('click')

    expect(wrapper.emitted('respond')).toEqual([[true], [false]])
  })

  it.each([
    ['approved', { approved: true, text: 'Ran dropdb staging_copy' }],
    ['denied', { approved: false, text: 'Denied dropdb staging_copy' }]
  ])('removes the buttons, the border and the description once %s', async (_name, state) => {
    const wrapper = await mountSuspended(ChatConfirmation, { props: { ...props, description: 'The command runs in this project.' } })

    await wrapper.setProps(state)

    const root = wrapper.find('[data-slot="root"]')

    expect(wrapper.find('[data-slot="actions"]').exists()).toBe(false)
    expect(wrapper.find('[data-slot="description"]').exists()).toBe(false)
    expect(wrapper.find('button').exists()).toBe(false)
    expect(root.attributes('role')).toBeUndefined()
    expect(root.attributes('aria-label')).toBeUndefined()
    expect(root.attributes('aria-describedby')).toBeUndefined()
  })

  it.each([
    ['waiting', {}],
    ['approved', { approved: true, text: 'Ran dropdb staging_copy' }],
    ['denied', { approved: false, text: 'Denied dropdb staging_copy' }],
    ['failed', { error: true, text: 'Failed to run dropdb staging_copy' }]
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

  it('is the card of the approval flow of ChatTool while it waits: Approve then Deny, extra small, under the body', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, { props: { ...props, icon: 'i-lucide-terminal', description: 'The command runs in this project.' }, slots })
    const line = wrapper.find('[data-slot="root"] [data-slot="root"]')
    const actions = wrapper.find('[data-slot="actions"]')
    const [approve, deny] = wrapper.find('[data-slot="buttons"]').findAll('button')

    expect(line.attributes('data-variant')).toBe('card')
    expect(line.classes()).toEqual(expect.arrayContaining(['rounded-md', 'ring', 'ring-default']))
    expect(wrapper.find('[data-slot="root"]').classes().filter(name => name.startsWith('outline-offset') || name === 'outline')).toEqual([])
    expect(wrapper.find('[data-slot="label"]').classes()).not.toContain('font-medium')
    expect(wrapper.find('[data-slot="label"]').classes()).not.toContain('text-highlighted')
    expect(actions.classes()).toEqual(expect.arrayContaining(['flex', 'items-center', 'justify-end', 'gap-1.5', 'border-t', 'border-default', 'p-2']))
    expect(actions.element.previousElementSibling?.getAttribute('data-slot')).toBe('content')
    expect(wrapper.find('[data-slot="description"]').element.closest('[data-slot="body"]')).not.toBeNull()
    expect(approve!.text()).toBe('Approve')
    expect(deny!.text()).toBe('Deny')

    const [approveButton, denyButton] = wrapper.findAllComponents(UButton)

    expect(approveButton!.props()).toMatchObject({ size: 'xs', label: 'Approve' })
    expect(approveButton!.props('color')).toBeUndefined()
    expect(approveButton!.props('variant')).toBeUndefined()
    expect(denyButton!.props()).toMatchObject({ size: 'xs', label: 'Deny', color: 'neutral', variant: 'soft' })
    expect(approve!.classes()).toEqual(expect.arrayContaining(['text-xs', 'px-2', 'py-1']))
    expect(approve!.classes()).not.toContain('px-3')
  })

  it('is a plain inline line once answered, and takes the variant it is given in both states', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, { props })
    const line = () => wrapper.find('[data-slot="root"] [data-slot="root"]')

    await wrapper.setProps({ approved: true })

    expect(line().attributes('data-variant')).toBe('inline')
    expect(line().classes()).not.toContain('ring')
    expect(wrapper.find('[data-slot="buttons"]').exists()).toBe(false)

    await wrapper.setProps({ variant: 'card' })

    expect(line().attributes('data-variant')).toBe('card')

    await wrapper.setProps({ approved: undefined, variant: 'inline' })

    expect(line().attributes('data-variant')).toBe('inline')
    expect(wrapper.findAll('[data-slot="actions"] button')).toHaveLength(2)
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
    const wrapper = await mountSuspended(ChatConfirmation, { props: { text: 'Denied dropdb staging_copy', icon: 'i-lucide-terminal', approved: false } })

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
    expect(wrapper.find('[data-slot="body"]').text()).toBe('$ dropdb staging_copy')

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

  it('moves the focus to the root, not to a trigger nested in its content, when its own trigger is disabled', async () => {
    const wrapper = await mountSuspended(ChatConfirmation, {
      props: { ...props, actions: [{ label: 'Approve' }] },
      slots: { default: () => h(ChatTraceLine, { text: 'Nested line' }, { default: () => 'Nested detail' }) },
      attachTo: document.body
    })
    const triggers = wrapper.findAll('button[data-slot="trigger"]')

    expect(triggers).toHaveLength(2)

    ;(wrapper.find('[data-slot="actions"] button').element as HTMLElement).focus()
    await wrapper.setProps({ disabled: true, approved: true })
    await nextTick()
    await nextTick()

    expect(triggers[0]!.attributes('disabled')).toBeDefined()
    expect(triggers[1]!.attributes('disabled')).toBeUndefined()
    expect(document.activeElement).toBe(wrapper.element)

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
    ['approved', { props: { text: 'Ran dropdb staging_copy', approved: true }, slots }],
    ['denied', { props: { text: 'Denied dropdb staging_copy', approved: false } }],
    ['failed', { props: { text: 'Failed to run dropdb staging_copy', error: true }, slots }]
  ])('passes accessibility tests when %s', async (_name, options) => {
    const wrapper = await mountSuspended(ChatConfirmation, options)

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  // The actions slot is the confirmation's own, with `approve` and `deny`, and is tested above
  describeForwarding(ChatConfirmation, { props: { ...props, suffix: '12 files', defaultOpen: true }, slots, actions: false, variant: false })
})
