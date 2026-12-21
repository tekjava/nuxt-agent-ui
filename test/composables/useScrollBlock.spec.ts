import { afterEach, describe, it, expect, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { useScrollBlock } from '../../src/runtime/composables/useScrollBlock'

const Harness = defineComponent({
  props: {
    text: { type: String, default: '' },
    label: { type: String, default: 'Output' },
    whenContainer: { type: Boolean, default: false }
  },
  setup(props) {
    const el = ref<HTMLElement>()
    const { style, attrs, isScrollable } = useScrollBlock(el, () => props.label, { whenContainer: props.whenContainer })

    return () => h('pre', { 'ref': el, ...attrs.value, 'style': style.value, 'data-scrollable': String(isScrollable.value) }, props.text)
  }
})

// A block inside a line that is closed at first: the element is not there until `shown`
const Late = defineComponent({
  props: {
    shown: { type: Boolean, default: false }
  },
  setup(props) {
    const el = ref<HTMLElement>()
    const { attrs } = useScrollBlock(el, () => 'Output')

    return () => h('div', props.shown ? [h('pre', { ref: el, ...attrs.value }, 'one')] : [])
  }
})

class Observer {
  static all: Observer[] = []
  observed: Element[] = []
  disconnected = false

  constructor(public callback: () => void) {
    Observer.all.push(this)
  }

  observe(el: Element) {
    this.observed.push(el)
  }

  disconnect() {
    this.disconnected = true
  }
}

function size(el: Element, { scrollHeight = 100, clientHeight = 100, scrollWidth = 300, clientWidth = 300 }) {
  Object.defineProperty(el, 'scrollHeight', { configurable: true, get: () => scrollHeight })
  Object.defineProperty(el, 'clientHeight', { configurable: true, get: () => clientHeight })
  Object.defineProperty(el, 'scrollWidth', { configurable: true, get: () => scrollWidth })
  Object.defineProperty(el, 'clientWidth', { configurable: true, get: () => clientWidth })
}

describe('useScrollBlock', () => {
  it('is not a tab stop while the text fits', () => {
    const wrapper = mount(Harness, { props: { text: 'one' } })

    expect(wrapper.attributes('tabindex')).toBeUndefined()
    expect(wrapper.attributes('role')).toBeUndefined()
    expect(wrapper.attributes('aria-label')).toBeUndefined()
    expect(wrapper.attributes('data-scrollable')).toBe('false')
  })

  it('becomes a named region and a tab stop once it scrolls down', async () => {
    const wrapper = mount(Harness, { props: { text: 'one' } })

    size(wrapper.element, { scrollHeight: 500 })
    await wrapper.setProps({ text: 'one\ntwo' })
    await wrapper.vm.$nextTick()

    expect(wrapper.attributes('tabindex')).toBe('0')
    expect(wrapper.attributes('role')).toBe('region')
    expect(wrapper.attributes('aria-label')).toBe('Output')
  })

  it('becomes a tab stop once it scrolls sideways', async () => {
    const wrapper = mount(Harness, { props: { text: 'one' } })

    size(wrapper.element, { scrollWidth: 900 })
    await wrapper.setProps({ text: 'a long line' })
    await wrapper.vm.$nextTick()

    expect(wrapper.attributes('tabindex')).toBe('0')
  })

  it('with whenContainer, is a tab stop only while the element is a scroll container', async () => {
    const wrapper = mount(Harness, { props: { text: 'one', whenContainer: true }, attachTo: document.body })

    size(wrapper.element, { scrollHeight: 500 })
    await wrapper.setProps({ text: 'one\ntwo' })
    await wrapper.vm.$nextTick()

    expect(wrapper.attributes('tabindex')).toBeUndefined()

    ;(wrapper.element as HTMLElement).style.overflowY = 'auto'
    await wrapper.setProps({ text: 'one\ntwo\nthree' })
    await wrapper.vm.$nextTick()

    expect(wrapper.attributes('tabindex')).toBe('0')
    expect(wrapper.attributes('role')).toBe('region')

    wrapper.unmount()
  })

  it('stops being a tab stop when the text fits again', async () => {
    const wrapper = mount(Harness, { props: { text: 'one' } })

    size(wrapper.element, { scrollHeight: 500 })
    await wrapper.setProps({ text: 'one\ntwo' })
    await wrapper.vm.$nextTick()
    size(wrapper.element, {})
    await wrapper.setProps({ text: 'one' })
    await wrapper.vm.$nextTick()

    expect(wrapper.attributes('tabindex')).toBeUndefined()
  })

  it('reads the label when it is needed', async () => {
    const wrapper = mount(Harness, { props: { text: 'one', label: 'Output of pnpm lint' } })

    size(wrapper.element, { scrollHeight: 500 })
    await wrapper.setProps({ text: 'one\ntwo', label: 'Output of pnpm test' })
    await wrapper.vm.$nextTick()

    expect(wrapper.attributes('aria-label')).toBe('Output of pnpm test')
  })

  it('tells the scroll shadow to look again after each render', async () => {
    const wrapper = mount(Harness, { props: { text: 'one' } })
    let scrolls = 0

    wrapper.element.addEventListener('scroll', () => scrolls++)
    await wrapper.setProps({ text: 'one\ntwo' })

    expect(scrolls).toBeGreaterThan(0)
  })

  // `useScrollShadow` of Nuxt UI observes the block too, so the stub sees more than one observer.
  // Only ours turns a resize into `tabindex` and a `scroll` event, which is what these tests look at
  describe('with a ResizeObserver', () => {
    const observing = (el: Element) => Observer.all.filter(observer => observer.observed.includes(el))
    const resize = (el: Element) => observing(el).forEach(observer => observer.callback())

    afterEach(() => {
      vi.unstubAllGlobals()
      Observer.all = []
    })

    it('observes the block once it is mounted', async () => {
      vi.stubGlobal('ResizeObserver', Observer)

      const wrapper = mount(Harness, { props: { text: 'one' } })
      await wrapper.vm.$nextTick()

      expect(observing(wrapper.element).length).toBeGreaterThan(0)
    })

    it('measures again when the block is resized, with no render in between', async () => {
      vi.stubGlobal('ResizeObserver', Observer)

      const wrapper = mount(Harness, { props: { text: 'one' } })
      await wrapper.vm.$nextTick()

      expect(wrapper.attributes('tabindex')).toBeUndefined()

      // The page got narrower: the same text no longer fits
      size(wrapper.element, { scrollWidth: 900 })
      resize(wrapper.element)
      await wrapper.vm.$nextTick()

      expect(wrapper.attributes('tabindex')).toBe('0')
      expect(wrapper.attributes('role')).toBe('region')

      size(wrapper.element, {})
      resize(wrapper.element)
      await wrapper.vm.$nextTick()

      expect(wrapper.attributes('tabindex')).toBeUndefined()
    })

    it('tells the scroll shadow to look again when the block is resized', async () => {
      vi.stubGlobal('ResizeObserver', Observer)

      const wrapper = mount(Harness, { props: { text: 'one' } })
      await wrapper.vm.$nextTick()
      let scrolls = 0

      wrapper.element.addEventListener('scroll', () => scrolls++)
      resize(wrapper.element)

      expect(scrolls).toBe(1)
    })

    it('observes a block that is rendered later, when its line opens, and measures it then', async () => {
      vi.stubGlobal('ResizeObserver', Observer)

      const wrapper = mount(Late)
      await wrapper.vm.$nextTick()

      expect(Observer.all.flatMap(observer => observer.observed)).toEqual([])

      await wrapper.setProps({ shown: true })
      await wrapper.vm.$nextTick()

      const block = wrapper.find('pre')

      expect(observing(block.element).length).toBeGreaterThan(0)
      expect(block.attributes('tabindex')).toBeUndefined()

      // It has a size only now that it is shown
      size(block.element, { scrollHeight: 500 })
      resize(block.element)
      await wrapper.vm.$nextTick()

      expect(wrapper.find('pre').attributes('tabindex')).toBe('0')
    })

    it('stops observing a block that is removed, and observes the next one', async () => {
      vi.stubGlobal('ResizeObserver', Observer)

      const wrapper = mount(Late, { props: { shown: true } })
      await wrapper.vm.$nextTick()

      const first = wrapper.find('pre').element

      await wrapper.setProps({ shown: false })
      await wrapper.vm.$nextTick()

      expect(observing(first).length).toBeGreaterThan(0)
      expect(observing(first).every(observer => observer.disconnected)).toBe(true)

      await wrapper.setProps({ shown: true })
      await wrapper.vm.$nextTick()

      const second = wrapper.find('pre').element

      expect(second).not.toBe(first)
      expect(observing(second).some(observer => !observer.disconnected)).toBe(true)

      size(second, { scrollHeight: 500 })
      resize(second)
      await wrapper.vm.$nextTick()

      expect(wrapper.find('pre').attributes('tabindex')).toBe('0')
    })

    it('stops observing when the component is unmounted', async () => {
      vi.stubGlobal('ResizeObserver', Observer)

      const wrapper = mount(Harness, { props: { text: 'one' } })
      await wrapper.vm.$nextTick()

      const el = wrapper.element

      wrapper.unmount()

      expect(observing(el).length).toBeGreaterThan(0)
      expect(observing(el).every(observer => observer.disconnected)).toBe(true)
    })
  })
})
