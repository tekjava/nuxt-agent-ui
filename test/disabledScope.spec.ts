import { describe, it, expect } from 'vitest'
import { h } from 'vue'
import type { Component } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatChainOfThought from '../src/runtime/components/ChatChainOfThought.vue'
import ChatPlan from '../src/runtime/components/ChatPlan.vue'
import ChatSources from '../src/runtime/components/ChatSources.vue'
import ChatStackTrace from '../src/runtime/components/ChatStackTrace.vue'
import ChatSubagent from '../src/runtime/components/ChatSubagent.vue'
import ChatTestResults from '../src/runtime/components/ChatTestResults.vue'
import ChatTraceLine from '../src/runtime/components/ChatTraceLine.vue'

// `disabled` on a component that renders lines of its own reaches every one of them that opens
describe('what disabled reaches', () => {
  const stack = `TypeError: Cannot read properties of undefined (reading 'email')
    at formatTotal (server/utils/invoice.ts:27:34)
    at Module._compile (node:internal/modules/cjs/loader:1554:14)
    at Module.load (node:internal/modules/cjs/loader:1289:32)`

  const cases: [string, Component, Record<string, unknown>, Record<string, unknown>?][] = [
    ['UChatStackTrace', ChatStackTrace, { stack }],
    ['UChatChainOfThought', ChatChainOfThought, { steps: [{ text: 'Read the slow query log', content: 'select notes 1831ms' }, { text: 'Read the plan', content: 'Seq Scan on notes' }] }],
    ['UChatPlan', ChatPlan, { text: 'Move the blog', steps: [{ text: 'Export the posts', status: 'done' }, { text: 'Import the posts', status: 'running' }] }, { step: () => h('span', 'detail') }],
    ['UChatSubagent', ChatSubagent, { text: 'Ran the log reader', items: [{ text: 'Ran grep', content: 'server/tasks/digest.ts:21' }, { text: 'Ran ls', content: 'public' }] }],
    ['UChatTestResults', ChatTestResults, { command: 'pnpm test', suites: [{ name: 'reorder.spec.ts', tests: [{ name: 'leaves out an item', status: 'failed', error: 'expected 1 to be 0' }] }], tests: [{ name: 'renames a warehouse', status: 'failed', error: 'expected 200, received 409' }] }]
  ]

  const triggers = (wrapper: any) => wrapper.findAll('button[data-slot="trigger"]')
  const disabled = (wrapper: any) => triggers(wrapper).map((trigger: any) => trigger.attributes('disabled') !== undefined)

  it.each(cases)('%s disables the lines it renders inside itself', async (_name, component, props, slots) => {
    const enabled = await mountSuspended(component, { props: { ...props, open: true }, slots })

    expect(triggers(enabled).length).toBeGreaterThan(1)
    expect(disabled(enabled)).not.toContain(true)

    const wrapper = await mountSuspended(component, { props: { ...props, open: true, disabled: true }, slots })

    expect(triggers(wrapper).length).toBe(triggers(enabled).length)
    expect(disabled(wrapper)).not.toContain(false)
  })

  it('keeps the group of frames outside the app closed on a click when the Stack Trace is disabled', async () => {
    const wrapper = await mountSuspended(ChatStackTrace, { props: { stack, open: true, disabled: true } })
    const internal = wrapper.find('[data-slot="internal"]')

    expect(internal.attributes('data-state')).toBe('closed')

    await internal.find('[data-slot="trigger"]').trigger('click')

    expect(internal.attributes('data-state')).toBe('closed')
  })

  it('disables every suite and every test, at each level of the Test Results', async () => {
    const wrapper = await mountSuspended(ChatTestResults, { props: { ...cases[4]![2], open: true, disabled: true } })

    expect(wrapper.find('[data-slot="suite"] > [data-slot="trigger"]').attributes('disabled')).toBeDefined()
    expect(wrapper.findAll('[data-slot="test"] > button[data-slot="trigger"]').map(trigger => trigger.attributes('disabled') !== undefined)).toEqual([true, true])
  })

  it('leaves a row of the Subagent that is disabled by itself disabled when the Subagent is not', async () => {
    const wrapper = await mountSuspended(ChatSubagent, { props: { text: 'Ran the log reader', open: true, items: [{ text: 'Ran grep', content: 'a', disabled: true }, { text: 'Ran ls', content: 'b' }] } })

    expect(disabled(wrapper)).toEqual([false, true, false])
  })

  // An anchor has no disabled state: a source stays a link, as a link in the body of a disabled `ChatTool` does
  it('leaves the links of disabled Sources as links', async () => {
    const wrapper = await mountSuspended(ChatSources, { props: { sources: [{ url: 'https://nuxt.com/docs', title: 'Nuxt docs' }], open: true, disabled: true } })

    expect(wrapper.find('[data-slot="item"] a').attributes('href')).toBe('https://nuxt.com/docs')
  })

  // What the caller composes in a slot is the caller's to disable, as markup in the `actions` slot is
  it('leaves a line composed in the default slot of a disabled line as it is', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'Ran the build', open: true, disabled: true }, slots: { default: () => h(ChatTraceLine, { text: 'Compiled' }, { default: () => 'done' }) } })

    expect(disabled(wrapper)).toEqual([true, false])
  })
})
