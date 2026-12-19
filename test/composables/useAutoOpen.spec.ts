import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { useAutoOpen } from '../../src/runtime/composables/useAutoOpen'

const Harness = defineComponent({
  props: {
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: undefined },
    autoOpen: { type: Boolean, default: true },
    autoCloseDelay: { type: Number, default: 500 },
    active: { type: Boolean, default: false },
    failed: { type: Boolean, default: false }
  },
  emits: ['update:open'],
  setup(props, { emit }) {
    const { open, onUpdateOpen } = useAutoOpen(props, () => props.active, value => emit('update:open', value), () => props.failed)

    return () => h('button', { 'data-open': String(open.value), 'onClick': () => onUpdateOpen(!open.value) })
  }
})

describe('useAutoOpen', () => {
  const isOpen = (wrapper: ReturnType<typeof mount>) => wrapper.attributes('data-open') === 'true'
  const emitted = (wrapper: ReturnType<typeof mount>) => (wrapper.emitted('update:open') ?? []).map(([value]) => value)

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('first state', () => {
    it('is closed when the work is not running', () => {
      const wrapper = mount(Harness)

      expect(isOpen(wrapper)).toBe(false)
      expect(emitted(wrapper)).toEqual([])
    })

    it('is open when the work is already running, and emits', () => {
      const wrapper = mount(Harness, { props: { active: true } })

      expect(isOpen(wrapper)).toBe(true)
      expect(emitted(wrapper)).toEqual([true])
    })

    it('follows defaultOpen when the work is not running', () => {
      const wrapper = mount(Harness, { props: { defaultOpen: true } })

      expect(isOpen(wrapper)).toBe(true)
      expect(emitted(wrapper)).toEqual([])
    })

    it('opens a running line even with defaultOpen false', () => {
      const wrapper = mount(Harness, { props: { active: true, defaultOpen: false } })

      expect(isOpen(wrapper)).toBe(true)
    })

    it('stays closed while running with autoOpen false', () => {
      const wrapper = mount(Harness, { props: { active: true, autoOpen: false } })

      expect(isOpen(wrapper)).toBe(false)
      expect(emitted(wrapper)).toEqual([])
    })

    it('follows defaultOpen when it is mounted already failed', () => {
      expect(isOpen(mount(Harness, { props: { failed: true } }))).toBe(false)
      expect(isOpen(mount(Harness, { props: { failed: true, defaultOpen: true } }))).toBe(true)
    })
  })

  describe('opening and closing with the work', () => {
    it('opens when the work starts', async () => {
      const wrapper = mount(Harness)

      await wrapper.setProps({ active: true })

      expect(isOpen(wrapper)).toBe(true)
      expect(emitted(wrapper)).toEqual([true])
    })

    it('closes autoCloseDelay after the work ends', async () => {
      const wrapper = mount(Harness, { props: { active: true } })

      await wrapper.setProps({ active: false })
      await vi.advanceTimersByTimeAsync(499)

      expect(isOpen(wrapper)).toBe(true)

      await vi.advanceTimersByTimeAsync(1)

      expect(isOpen(wrapper)).toBe(false)
      expect(emitted(wrapper)).toEqual([true, false])
    })

    it('does not close with autoCloseDelay 0', async () => {
      const wrapper = mount(Harness, { props: { active: true, autoCloseDelay: 0 } })

      await wrapper.setProps({ active: false })
      await vi.advanceTimersByTimeAsync(5000)

      expect(isOpen(wrapper)).toBe(true)
      expect(vi.getTimerCount()).toBe(0)
    })

    it('closes after the work ends even with autoOpen false, when the line was open', async () => {
      const wrapper = mount(Harness, { props: { active: true, autoOpen: false, defaultOpen: true } })

      await wrapper.setProps({ active: false })
      await vi.advanceTimersByTimeAsync(500)

      expect(isOpen(wrapper)).toBe(false)
    })

    it('cancels a waiting close when the work starts again, and opens for every run', async () => {
      const wrapper = mount(Harness, { props: { active: true } })

      await wrapper.setProps({ active: false })
      await vi.advanceTimersByTimeAsync(300)
      await wrapper.setProps({ active: true })
      await vi.advanceTimersByTimeAsync(5000)

      expect(isOpen(wrapper)).toBe(true)

      await wrapper.setProps({ active: false })
      await vi.advanceTimersByTimeAsync(500)
      await wrapper.setProps({ active: true })

      expect(emitted(wrapper)).toEqual([true, true, false, true])
    })
  })

  describe('the reader\'s toggle', () => {
    it('stops the automatic close when it happens during the work', async () => {
      const wrapper = mount(Harness, { props: { active: true } })

      await wrapper.trigger('click')
      await wrapper.trigger('click')
      await wrapper.setProps({ active: false })
      await vi.advanceTimersByTimeAsync(5000)

      expect(isOpen(wrapper)).toBe(true)
      expect(vi.getTimerCount()).toBe(0)
    })

    it('is kept in the next run: a line the reader closed does not open again', async () => {
      const wrapper = mount(Harness, { props: { active: true } })

      await wrapper.trigger('click')
      await wrapper.setProps({ active: false })
      await wrapper.setProps({ active: true })

      expect(isOpen(wrapper)).toBe(false)
      expect(emitted(wrapper)).toEqual([true, false])
    })

    it('counts when it happens between two runs', async () => {
      const wrapper = mount(Harness)

      await wrapper.trigger('click')
      await wrapper.trigger('click')
      await wrapper.setProps({ active: true })

      expect(isOpen(wrapper)).toBe(false)

      await wrapper.trigger('click')
      await wrapper.setProps({ active: false })
      await vi.advanceTimersByTimeAsync(5000)

      expect(isOpen(wrapper)).toBe(true)
    })

    it('cancels a close that was waiting', async () => {
      const wrapper = mount(Harness, { props: { active: true } })

      await wrapper.setProps({ active: false })
      await vi.advanceTimersByTimeAsync(300)
      await wrapper.trigger('click')

      expect(isOpen(wrapper)).toBe(false)
      expect(vi.getTimerCount()).toBe(0)

      await wrapper.trigger('click')
      await vi.advanceTimersByTimeAsync(5000)

      expect(isOpen(wrapper)).toBe(true)
      expect(emitted(wrapper)).toEqual([true, false, true])
    })
  })

  describe('failure', () => {
    it('does not close when the work ends in failure', async () => {
      const wrapper = mount(Harness, { props: { active: true } })

      await wrapper.setProps({ active: false, failed: true })
      await vi.advanceTimersByTimeAsync(5000)

      expect(isOpen(wrapper)).toBe(true)
      expect(emitted(wrapper)).toEqual([true])
      expect(vi.getTimerCount()).toBe(0)
    })

    it('opens on a failure when the work was never running', async () => {
      const wrapper = mount(Harness)

      await wrapper.setProps({ failed: true })

      expect(isOpen(wrapper)).toBe(true)
      expect(emitted(wrapper)).toEqual([true])
    })

    it('cancels a waiting close when the failure arrives late', async () => {
      const wrapper = mount(Harness, { props: { active: true } })

      await wrapper.setProps({ active: false })
      await vi.advanceTimersByTimeAsync(300)
      await wrapper.setProps({ failed: true })
      await vi.advanceTimersByTimeAsync(5000)

      expect(isOpen(wrapper)).toBe(true)
      expect(emitted(wrapper)).toEqual([true])
    })

    it('opens again when the failure arrives after the close fired', async () => {
      const wrapper = mount(Harness, { props: { active: true } })

      await wrapper.setProps({ active: false })
      await vi.advanceTimersByTimeAsync(500)
      await wrapper.setProps({ failed: true })

      expect(isOpen(wrapper)).toBe(true)
      expect(emitted(wrapper)).toEqual([true, false, true])
    })

    it('does not open on failure with autoOpen false', async () => {
      const wrapper = mount(Harness, { props: { autoOpen: false } })

      await wrapper.setProps({ failed: true })

      expect(isOpen(wrapper)).toBe(false)
    })

    it('does not open on failure once the reader toggled the line', async () => {
      const wrapper = mount(Harness, { props: { active: true } })

      await wrapper.trigger('click')
      await wrapper.setProps({ active: false, failed: true })

      expect(isOpen(wrapper)).toBe(false)
    })
  })

  describe('controlled', () => {
    it('emits the automatic changes and leaves the state to the parent', async () => {
      const wrapper = mount(Harness, { props: { open: true, active: true } })

      await wrapper.setProps({ active: false })
      await vi.advanceTimersByTimeAsync(500)

      expect(emitted(wrapper)).toEqual([true, false])
      expect(isOpen(wrapper)).toBe(true)

      await wrapper.setProps({ open: false })

      expect(isOpen(wrapper)).toBe(false)
    })

    it('emits the opposite of the controlled state on a click', async () => {
      const wrapper = mount(Harness, { props: { open: false } })

      await wrapper.trigger('click')

      expect(emitted(wrapper)).toEqual([true])
      expect(isOpen(wrapper)).toBe(false)
    })
  })

  describe('unmount', () => {
    it('drops a waiting close and emits nothing more', async () => {
      // The wrapper forgets its emitted events once unmounted, so a listener records them
      const onUpdateOpen = vi.fn()
      const wrapper = mount(Harness, { props: { 'active': true, 'onUpdate:open': onUpdateOpen } })

      await wrapper.setProps({ active: false })

      expect(vi.getTimerCount()).toBe(1)

      wrapper.unmount()

      expect(vi.getTimerCount()).toBe(0)

      await vi.advanceTimersByTimeAsync(5000)

      expect(onUpdateOpen.mock.calls).toEqual([[true]])
    })
  })
})
