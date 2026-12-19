import { afterEach, describe, it, expect, vi } from 'vitest'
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
    expect(root.classes()).toEqual(expect.arrayContaining(['ring', 'ring-inset', 'ring-default', 'rounded-md', 'p-2']))
    expect(root.classes()).not.toContain('ring-transparent')
    expect(root.attributes('role')).toBe('group')
    expect(root.attributes('aria-label')).toBe('Run rm -rf dist?')
    expect(root.attributes('aria-describedby')).toBe(description.attributes('id'))
    expect(description.text()).toBe('The command runs in this project.')
    expect(description.element.parentElement).toBe(wrapper.find('[data-slot="actions"]').element)
    expect(wrapper.find('[data-slot="actions"]').classes()).toContain('flex-wrap')
    expect(wrapper.find('[data-slot="status"]').text()).toBe('')
  })

  it.each([
    ['approved', { approved: true }],
    ['denied', { approved: false }],
    ['failed', { error: true }],
    ['loading', { loading: true }]
  ])('keeps the same box when %s, with a transparent border, so the line does not move', async (_name, state) => {
    const box = (classes: string[]) => classes.filter(name => /^-?(?:[pmw]|rounded|ring|border|gap)[a-z]?(?:-|$)/.test(name) && !/^ring-(?:default|transparent)$/.test(name)).sort()
    const wrapper = await mountSuspended(ChatConfirmation, { props })
    const root = wrapper.find('[data-slot="root"]')
    const waiting = root.classes()

    expect(box(waiting)).toEqual(['-m-2', 'p-2', 'ring', 'ring-inset', 'rounded-md', 'w-[calc(100%+--spacing(4))]'])

    await wrapper.setProps(state)

    expect(box(root.classes())).toEqual(box(waiting))
    expect(root.classes()).toContain('ring-transparent')
    expect(root.classes()).not.toContain('ring-default')

    const mounted = await mountSuspended(ChatConfirmation, { props: { ...props, ...state } })

    expect(mounted.find('[data-slot="root"]').classes().sort()).toEqual(root.classes().sort())
  })

  it.each([
    ['waiting', {}],
    ['approved', { approved: true }],
    ['denied', { approved: false }],
    ['failed', { error: true }],
    ['loading', { loading: true }]
  ])('offsets its own padding with a negative margin when %s, so the text lines up with the lines around it', async (_name, state) => {
    const wrapper = await mountSuspended(ChatConfirmation, { props: { ...props, ...state } })
    const classes = wrapper.find('[data-slot="root"]').classes()
    const padding = classes.filter(name => /^p[a-z]?-/.test(name))
    const margin = classes.filter(name => /^-?m[a-z]?-/.test(name))

    expect(padding).toEqual(['p-2'])
    expect(margin).toEqual(['-m-2'])
    expect(margin[0]).toBe(`-m-${padding[0]!.slice(2)}`)
    // The negative margin on both sides takes twice the padding off the width, which the width gives back
    expect(classes).toContain('w-[calc(100%+--spacing(4))]')
    expect(classes).not.toContain('w-full')
  })

  it.each([
    ['approved', { approved: true }],
    ['denied', { approved: false }]
  ])('keeps every class that places the text when %s', async (_name, state) => {
    const position = (wrapper: { find: (selector: string) => { classes: () => string[] } }) => ['[data-slot="root"]', line, '[data-slot="trigger"]', '[data-slot="leading"]', '[data-slot="label"]']
      .map(selector => wrapper.find(selector).classes().filter(name => !/^(?:ring-(?:default|transparent)|text-(?:muted|default|error)|hover:|opacity-)/.test(name)).sort())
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
    expect(root.classes()).not.toContain('ring-default')
    expect(root.attributes('role')).toBeUndefined()
    expect(root.attributes('aria-label')).toBeUndefined()
    expect(root.attributes('aria-describedby')).toBeUndefined()
  })

  describe('announcement', () => {
    const status = (wrapper: { find: (selector: string) => { text: () => string } }) => wrapper.find('[data-slot="status"]').text()

    afterEach(() => {
      vi.useRealTimers()
    })

    it('has an empty, visually hidden live region while it waits', async () => {
      const wrapper = await mountSuspended(ChatConfirmation, { props })
      const region = wrapper.find('[data-slot="status"]')

      expect(region.attributes('role')).toBe('status')
      expect(region.classes()).toContain('sr-only')
      expect(region.text()).toBe('')
    })

    it.each([
      ['approve', { approved: true, text: 'Running rm -rf dist', streaming: true }, 'Running rm -rf dist'],
      ['deny', { approved: false, text: 'Denied rm -rf dist' }, 'Denied rm -rf dist'],
      ['deny, in the caller\'s own words', { approved: false, text: 'Did not send the email to the team' }, 'Did not send the email to the team']
    ])('holds the text the line shows after %s, and nothing in front of it', async (_name, state, text) => {
      const wrapper = await mountSuspended(ChatConfirmation, { props })

      await wrapper.setProps(state)
      await nextTick()

      expect(status(wrapper)).toBe(text)
      expect(wrapper.find('[data-slot="label"]').text()).toBe(text)
      expect(wrapper.find('[data-slot="statusLabel"]').exists()).toBe(false)
      expect(wrapper.find('[data-slot="root"]').attributes('aria-label')).toBeUndefined()
    })

    it.each([
      ['approve', { approved: true, text: 'Ran rm -rf dist' }],
      ['deny', { approved: false, text: 'Denied rm -rf dist' }]
    ])('does not add approvedLabel or deniedLabel to a line that has text, after %s', async (_name, state) => {
      const wrapper = await mountSuspended(ChatConfirmation, { props: { ...props, approvedLabel: 'APPROVED-LABEL', deniedLabel: 'DENIED-LABEL' } })

      await wrapper.setProps(state)
      await nextTick()

      expect(wrapper.text()).not.toContain('APPROVED-LABEL')
      expect(wrapper.text()).not.toContain('DENIED-LABEL')
    })

    it('leaves the answer once in the page: the copy in the live region is removed after three seconds', async () => {
      const wrapper = await mountSuspended(ChatConfirmation, { props })
      const count = () => wrapper.text().split('Denied rm -rf dist').length - 1

      vi.useFakeTimers()

      await wrapper.setProps({ approved: false, text: 'Denied rm -rf dist' })
      await nextTick()

      expect(count()).toBe(2)

      vi.advanceTimersByTime(2999)
      await nextTick()

      expect(status(wrapper)).toBe('Denied rm -rf dist')

      vi.advanceTimersByTime(1)
      await nextTick()

      expect(status(wrapper)).toBe('')
      expect(count()).toBe(1)
    })

    it('does not announce later changes of the text, such as Running to Ran', async () => {
      const wrapper = await mountSuspended(ChatConfirmation, { props })

      vi.useFakeTimers()

      await wrapper.setProps({ approved: true, text: 'Running rm -rf dist', streaming: true })
      await nextTick()
      await wrapper.setProps({ text: 'Ran rm -rf dist', streaming: false })
      await nextTick()

      expect(status(wrapper)).toBe('Running rm -rf dist')

      vi.advanceTimersByTime(3000)
      await nextTick()

      expect(status(wrapper)).toBe('')
    })

    it('announces nothing when it is mounted already answered', async () => {
      const wrapper = await mountSuspended(ChatConfirmation, { props: { text: 'Denied rm -rf dist', approved: false } })

      await nextTick()

      expect(status(wrapper)).toBe('')
    })

    it('falls back to approvedLabel and deniedLabel only when the line has no text', async () => {
      const approved = await mountSuspended(ChatConfirmation, { props: {}, slots: { default: () => 'rm -rf dist' } })
      const denied = await mountSuspended(ChatConfirmation, { props: { deniedLabel: 'Refusé' } })
      const silent = await mountSuspended(ChatConfirmation, { props: { deniedLabel: '' } })

      await approved.setProps({ approved: true })
      await denied.setProps({ approved: false })
      await silent.setProps({ approved: false })
      await nextTick()

      expect(status(approved)).toBe('Approved')
      expect(status(denied)).toBe('Refusé')
      expect(status(silent)).toBe('')
    })

    it('clears the region when the request is asked again', async () => {
      const wrapper = await mountSuspended(ChatConfirmation, { props })

      await wrapper.setProps({ approved: false, text: 'Denied rm -rf dist' })
      await nextTick()
      await wrapper.setProps({ approved: undefined, text: 'Run rm -rf dist?' })
      await nextTick()

      expect(status(wrapper)).toBe('')
    })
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
    expect(wrapper.find('[data-slot="root"]').classes()).not.toContain('ring-default')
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
