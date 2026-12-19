import { describe, it, expect } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { useScrollBlock } from '../../src/runtime/composables/useScrollBlock'

const Harness = defineComponent({
  props: {
    text: { type: String, default: '' },
    label: { type: String, default: 'Output' }
  },
  setup(props) {
    const el = ref<HTMLElement>()
    const { style, attrs, isScrollable } = useScrollBlock(el, () => props.label)

    return () => h('pre', { 'ref': el, ...attrs.value, 'style': style.value, 'data-scrollable': String(isScrollable.value) }, props.text)
  }
})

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
})
