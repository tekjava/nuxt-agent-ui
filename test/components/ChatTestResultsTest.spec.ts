import { describe, it, expect } from 'vitest'
import { h } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { tv } from '@nuxt/ui/utils/tv'
import theme from '#build/agent-ui/chat-test-results'
import ChatTestResultsTest from '../../src/runtime/components/ChatTestResultsTest.vue'
import type { ChatTest, ChatTestSuite } from '../../src/runtime/components/ChatTestResults.vue'

// The internal part of `UChatTestResults`, by itself: what its parent hands it and what it does with it
describe('ChatTestResultsTest', () => {
  const ui = tv({ extend: theme })()
  const failed: ChatTest = { name: 'orders an item once', status: 'failed', error: 'expected 1 order\nreceived 2' }
  const passed: ChatTest = { name: 'counts the units on hand', status: 'passed' }
  const suite: ChatTestSuite = { name: 'reorder.spec.ts', tests: [failed] }

  const propsOf = (test: ChatTest, extra: object = {}) => ({ test, line: { text: test.name, error: test.status === 'failed', defaultOpen: true }, testErrorLabel: `Error of ${test.name}`, ui, ...extra })

  function size(el: Element, scrollHeight: number) {
    Object.defineProperty(el, 'scrollHeight', { configurable: true, get: () => scrollHeight })
    Object.defineProperty(el, 'clientHeight', { configurable: true, get: () => 100 })
  }

  it('is a line with the slot and the class of a test', async () => {
    const wrapper = await mountSuspended(ChatTestResultsTest, { props: propsOf(passed) })

    expect(wrapper.attributes('data-slot')).toBe('test')
    expect(wrapper.find('[data-slot="label"]').text()).toBe('counts the units on hand')
  })

  it('does not expand for a test that passed, or failed with no error', async () => {
    const one = await mountSuspended(ChatTestResultsTest, { props: propsOf(passed) })
    const two = await mountSuspended(ChatTestResultsTest, { props: propsOf({ name: 'times out', status: 'failed' }) })
    const three = await mountSuspended(ChatTestResultsTest, { props: propsOf({ ...passed, error: 'left over' }) })

    for (const wrapper of [one, two, three]) {
      expect(wrapper.find('[data-slot="trigger"]').element.tagName).toBe('SPAN')
      expect(wrapper.find('[data-slot="testError"]').exists()).toBe(false)
    }
  })

  it('expands a failed test onto its error, as written, in a block that reads left to right', async () => {
    const wrapper = await mountSuspended(ChatTestResultsTest, { props: propsOf(failed) })
    const block = wrapper.find('[data-slot="testErrorBody"]')

    expect(wrapper.find('[data-slot="trigger"]').element.tagName).toBe('BUTTON')
    expect(block.element.tagName).toBe('PRE')
    expect(block.element.textContent).toBe('expected 1 order\nreceived 2')
    expect(block.attributes('dir')).toBe('ltr')
  })

  it('shows an empty error as an empty block', async () => {
    const wrapper = await mountSuspended(ChatTestResultsTest, { props: propsOf({ ...failed, error: '' }) })

    expect(wrapper.find('[data-slot="testErrorBody"]').element.textContent).toBe('')
  })

  it('gives the test-error slot the test and its suite', async () => {
    const given: object[] = []
    const wrapper = await mountSuspended(ChatTestResultsTest, {
      props: propsOf(failed, { suite }),
      slots: { 'test-error': (props: object) => (given.push(props), h('code', 'custom')) }
    })

    expect(wrapper.find('[data-slot="testErrorBody"] code').text()).toBe('custom')
    expect(wrapper.find('[data-slot="testErrorBody"]').text()).not.toContain('expected 1 order')
    expect(given[0]).toEqual({ test: failed, suite })
  })

  it('gives the test-error slot no suite for a test that has none', async () => {
    const given: { suite?: ChatTestSuite }[] = []

    await mountSuspended(ChatTestResultsTest, { props: propsOf(failed), slots: { 'test-error': (props: { suite?: ChatTestSuite }) => (given.push(props), h('code', 'custom')) } })

    expect(given[0]!.suite).toBeUndefined()
  })

  it('takes the classes of the theme it is given, and the caller\'s on top', async () => {
    const wrapper = await mountSuspended(ChatTestResultsTest, { props: propsOf(failed, { uiOverride: { test: 'ps-1', testError: 'rounded-xl', testErrorBody: 'max-h-40' } }) })

    expect(wrapper.classes()).toContain('ps-1')
    expect(wrapper.find('[data-slot="testError"]').classes()).toContain('rounded-xl')
    expect(wrapper.find('[data-slot="testError"]').classes()).not.toContain('rounded-lg')
    expect(wrapper.find('[data-slot="testErrorBody"]').classes()).toContain('max-h-40')
    expect(wrapper.find('[data-slot="testErrorBody"]').classes()).not.toContain('max-h-64')
  })

  it('makes its own error block a named tab stop once it scrolls, and not before', async () => {
    const wrapper = await mountSuspended(ChatTestResultsTest, { props: propsOf(failed) })
    const block = () => wrapper.find('[data-slot="testErrorBody"]')

    expect(block().attributes('tabindex')).toBeUndefined()
    expect(block().attributes('role')).toBeUndefined()

    size(block().element, 500)
    await wrapper.setProps({ test: { ...failed, error: `${failed.error}\nat line 3` } })
    await wrapper.vm.$nextTick()

    expect(block().attributes('tabindex')).toBe('0')
    expect(block().attributes('role')).toBe('region')
    expect(block().attributes('aria-label')).toBe('Error of orders an item once')
  })

  it('measures each block by itself: one that scrolls next to one that does not', async () => {
    const long = await mountSuspended(ChatTestResultsTest, { props: propsOf(failed) })
    const short = await mountSuspended(ChatTestResultsTest, { props: propsOf({ ...failed, name: 'refunds' }) })

    size(long.find('[data-slot="testErrorBody"]').element, 500)
    await long.setProps({ test: { ...failed, error: 'longer' } })
    await short.setProps({ test: { ...failed, name: 'refunds', error: 'short' } })
    await long.vm.$nextTick()

    expect(long.find('[data-slot="testErrorBody"]').attributes('tabindex')).toBe('0')
    expect(short.find('[data-slot="testErrorBody"]').attributes('tabindex')).toBeUndefined()
  })
})
