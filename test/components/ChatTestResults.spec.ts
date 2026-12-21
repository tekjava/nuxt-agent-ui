import { describe, it, expect } from 'vitest'
import { h } from 'vue'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatTestResults from '../../src/runtime/components/ChatTestResults.vue'
import type { ChatTest, ChatTestSuite } from '../../src/runtime/components/ChatTestResults.vue'
import { iconName, renderEach } from '../component-render'
import { describeForwarding } from '../forwarding'

describe('ChatTestResults', () => {
  const error = 'expected [ \'bolt-m6\' ] to deeply equal []\n\n  at test/inventory/reorder.spec.ts:37:24'

  const stock: ChatTestSuite = {
    name: 'stock.spec.ts',
    tests: [
      { name: 'counts the units on hand', status: 'passed' },
      { name: 'reserves units for an order', status: 'passed', suffix: '12ms' },
      { name: 'releases a cancelled reservation', status: 'passed' }
    ]
  }

  const reorder: ChatTestSuite = {
    name: 'reorder.spec.ts',
    tests: [
      { name: 'suggests an order below the minimum', status: 'passed' },
      { name: 'leaves out an item that is on order', status: 'failed', error },
      { name: 'groups the orders by supplier', status: 'skipped' }
    ]
  }

  const passing = [stock]
  const failing = [stock, reorder]

  const flat: ChatTest[] = [
    { name: 'creates a warehouse', status: 'passed' },
    { name: 'renames a warehouse', status: 'failed', error: 'expected 200, received 409' }
  ]

  const props = { command: 'pnpm test inventory', suites: failing }

  const state = (wrapper: { find: (selector: string) => { attributes: (key: string) => string | undefined } }) => wrapper.find('[data-slot="root"]').attributes('data-state')
  const title = (wrapper: { find: (selector: string) => { text: () => string } }) => wrapper.find('[data-slot="trigger"] [data-slot="label"]').text()
  const icon = (wrapper: Parameters<typeof iconName>[0]) => iconName(wrapper, '[data-slot="trigger"] [data-slot="leadingIcon"]')
  const suites = (wrapper: { findAll: (selector: string) => any[] }) => wrapper.findAll('[data-slot="suite"]')
  const tests = (wrapper: { findAll: (selector: string) => any[] }) => wrapper.findAll('[data-slot="test"]')

  renderEach(ChatTestResults, [
    // Props
    ['with a failed test', { props }],
    ['with every test passed', { props: { command: props.command, suites: passing } }],
    ['with every test passed and defaultOpen', { props: { command: props.command, suites: passing, defaultOpen: true } }],
    ['with tests and no suites', { props: { tests: flat } }],
    ['with suites and tests', { props: { suites: passing, tests: flat } }],
    ['with one test', { props: { tests: flat.slice(0, 1), defaultOpen: true } }],
    ['with streaming', { props: { command: props.command, streaming: true } }],
    ['with streaming and the suites so far', { props: { command: props.command, suites: passing, streaming: true } }],
    ['with error', { props: { command: props.command, error: true } }],
    ['with defaultOpen false', { props: { ...props, defaultOpen: false } }],
    ['with autoOpen false', { props: { ...props, autoOpen: false } }],
    ['with text', { props: { ...props, text: 'Checked the inventory' } }],
    ['with suffix', { props: { ...props, suffix: '4s' } }],
    ['with labels', { props: { ...props, ranLabel: '{counts}', suiteLabel: '{name} ({counts})', countLabel: '{count} essai | {count} essais', failedCountLabel: '{count} en échec', skippedCountLabel: '{count} ignoré | {count} ignorés', testSkippedLabel: '{name} (ignoré)', testPassedLabel: '(réussi)', testFailedLabel: '(en échec)' } }],
    ['with icons', { props: { ...props, icon: 'i-lucide-test-tube', suiteIcon: 'i-lucide-file', passedIcon: 'i-lucide-circle-check', failedIcon: 'i-lucide-circle-x', skippedIcon: 'i-lucide-circle-slash' } }],
    ['with chevron leading', { props: { ...props, chevron: 'leading' as const } }],
    ['without results', { props: {} }],
    ['with class', { props: { ...props, class: 'max-w-sm' } }],
    ['with ui', { props: { ...props, ui: { suites: 'gap-1', suite: 'ps-1', tests: 'gap-1', test: 'ps-1', testError: 'rounded-lg', testErrorBody: 'max-h-32' } } }],
    // Slots
    ['with test-error slot', { props, slots: { 'test-error': ({ test, suite }: { test: ChatTest, suite?: ChatTestSuite }) => h('code', `${suite?.name}: ${test.error}`) } }]
  ])

  describe('title', () => {
    it('counts the tests, the failed and the skipped ones', async () => {
      expect(title(await mountSuspended(ChatTestResults, { props }))).toBe('Ran 6 tests, 1 failed, 1 skipped')
    })

    it('leaves out the counts that are zero', async () => {
      expect(title(await mountSuspended(ChatTestResults, { props: { suites: passing } }))).toBe('Ran 3 tests')
    })

    it('counts one test in the singular', async () => {
      expect(title(await mountSuspended(ChatTestResults, { props: { tests: flat.slice(0, 1) } }))).toBe('Ran 1 test')
      expect(title(await mountSuspended(ChatTestResults, { props: { tests: flat.slice(1) } }))).toBe('Ran 1 test, 1 failed')
    })

    it('counts the tests of the suites and the tests that have none together', async () => {
      expect(title(await mountSuspended(ChatTestResults, { props: { suites: failing, tests: flat } }))).toBe('Ran 8 tests, 2 failed, 1 skipped')
    })

    it('says the command is running while it streams, and shimmers', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props: { command: props.command, streaming: true } })

      expect(title(wrapper)).toBe('Running pnpm test inventory')
      expect(wrapper.find('[data-slot="trigger"] [data-slot="base"]').exists()).toBe(true)
      expect(wrapper.find('[data-slot="trigger"]').classes()).not.toContain('text-error')
    })

    it('says the command could not be run on error', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props: { command: props.command, error: true } })

      expect(title(wrapper)).toBe('Failed to run pnpm test inventory')
      expect(wrapper.find('[data-slot="trigger"]').classes()).toContain('text-error')
    })

    it('reads well with no command', async () => {
      expect(title(await mountSuspended(ChatTestResults, { props: { streaming: true } }))).toBe('Running')
      expect(title(await mountSuspended(ChatTestResults, { props: { error: true } }))).toBe('Failed to run')
      expect(title(await mountSuspended(ChatTestResults))).toBe('Ran 0 tests')
    })

    it('fills the labels, and lets text replace them', async () => {
      expect(title(await mountSuspended(ChatTestResults, { props: { ...props, ranLabel: 'Tests: {counts}', countLabel: '{count} run', failedCountLabel: '{count} red', skippedCountLabel: '{count} grey' } }))).toBe('Tests: 6 run, 1 red, 1 grey')
      expect(title(await mountSuspended(ChatTestResults, { props: { ...props, text: 'Checked the inventory' } }))).toBe('Checked the inventory')
    })

    it('keeps the flask icon in every state', async () => {
      expect(icon(await mountSuspended(ChatTestResults, { props }))).toBe('i-lucide-flask-conical')
      expect(icon(await mountSuspended(ChatTestResults, { props: { suites: passing } }))).toBe('i-lucide-flask-conical')
      expect(icon(await mountSuspended(ChatTestResults, { props: { command: props.command, error: true } }))).toBe('i-lucide-flask-conical')
      expect(icon(await mountSuspended(ChatTestResults, { props: { ...props, icon: 'i-lucide-test-tube' } }))).toBe('i-lucide-test-tube')
    })

    it('is in the error color when a test failed, and not when all passed', async () => {
      expect((await mountSuspended(ChatTestResults, { props })).find('[data-slot="trigger"]').classes()).toContain('text-error')
      expect((await mountSuspended(ChatTestResults, { props: { suites: passing } })).find('[data-slot="trigger"]').classes()).not.toContain('text-error')
    })
  })

  describe('suites', () => {
    it('names each suite with its own counts', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props })

      expect(suites(wrapper).map(suite => suite.find('[data-slot="label"]').text())).toEqual(['stock.spec.ts, 3 tests', 'reorder.spec.ts, 3 tests, 1 failed, 1 skipped'])
    })

    it('opens the suites that have a failure and leaves the others closed', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props })

      expect(suites(wrapper).map(suite => suite.attributes('data-state'))).toEqual(['closed', 'open'])
    })

    it('puts a suite with a failure in the error color and keeps its icon', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props })

      expect(suites(wrapper).map(suite => suite.find('[data-slot="trigger"]').classes().includes('text-error'))).toEqual([false, true])
      expect(suites(wrapper).map(suite => iconName(suite, '[data-slot="trigger"] [data-slot="leadingIcon"]'))).toEqual(['i-lucide-file-code', 'i-lucide-file-code'])
    })

    it('opens a suite the reader clicks, without touching the run', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props })

      await suites(wrapper)[0].find('[data-slot="trigger"]').trigger('click')

      expect(suites(wrapper)[0].attributes('data-state')).toBe('open')
      expect(wrapper.emitted('update:open')).toBeUndefined()
    })

    it('opens a suite when its first failure arrives', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props: { suites: [{ name: reorder.name, tests: reorder.tests!.slice(0, 1) }], streaming: true } })

      expect(suites(wrapper)[0].attributes('data-state')).toBe('closed')

      await wrapper.setProps({ suites: [reorder] })

      expect(suites(wrapper)[0].attributes('data-state')).toBe('open')
    })

    describe('when results stream in', () => {
      const passingReorder: ChatTestSuite = { name: reorder.name, tests: reorder.tests!.slice(0, 1) }

      it('keeps the same elements when the first failure of a suite arrives', async () => {
        const wrapper = await mountSuspended(ChatTestResults, { props: { suites: [stock, passingReorder], streaming: true, defaultOpen: true } })
        const before = suites(wrapper).map(suite => suite.element)
        const row = tests(wrapper)[3].element

        await wrapper.setProps({ suites: [stock, reorder] })

        expect(suites(wrapper).map(suite => suite.element)).toEqual(before)
        expect(suites(wrapper)[0].element).toBe(before[0])
        expect(suites(wrapper)[1].element).toBe(before[1])
        expect(tests(wrapper)[3].element).toBe(row)
        expect(suites(wrapper).map(suite => suite.attributes('data-state'))).toEqual(['closed', 'open'])
      })

      it('leaves a suite closed when the reader closed it before its first failure', async () => {
        const wrapper = await mountSuspended(ChatTestResults, { props: { suites: [passingReorder], streaming: true, defaultOpen: true } })
        const trigger = () => suites(wrapper)[0].find('[data-slot="trigger"]')

        await trigger().trigger('click')
        await trigger().trigger('click')

        expect(suites(wrapper)[0].attributes('data-state')).toBe('closed')

        await wrapper.setProps({ suites: [reorder] })

        expect(suites(wrapper)[0].attributes('data-state')).toBe('closed')
      })

      it('leaves a suite open when the reader opened it before its first failure', async () => {
        const wrapper = await mountSuspended(ChatTestResults, { props: { suites: [passingReorder], streaming: true, defaultOpen: true } })

        await suites(wrapper)[0].find('[data-slot="trigger"]').trigger('click')
        await wrapper.setProps({ suites: [reorder] })

        expect(suites(wrapper)[0].attributes('data-state')).toBe('open')
      })

      it('keeps the focus on the trigger of a suite when its first failure arrives', async () => {
        const wrapper = await mountSuspended(ChatTestResults, { props: { suites: [stock, passingReorder], streaming: true, defaultOpen: true }, attachTo: document.body })
        const trigger = suites(wrapper)[1].find('[data-slot="trigger"]').element as HTMLElement

        trigger.focus()

        expect(document.activeElement).toBe(trigger)

        await wrapper.setProps({ suites: [stock, reorder] })

        expect(document.activeElement).toBe(trigger)
        expect(suites(wrapper)[1].find('[data-slot="trigger"]').element).toBe(trigger)
        expect(suites(wrapper)[1].attributes('data-state')).toBe('open')

        wrapper.unmount()
      })

      it('keeps the focus on a test of a suite when another test of it fails', async () => {
        const first: ChatTestSuite = { name: reorder.name, tests: [reorder.tests![1]!] }
        const second: ChatTestSuite = { name: reorder.name, tests: [reorder.tests![1]!, { name: 'orders an item twice', status: 'failed', error: 'Expected 1 refund' }] }
        const wrapper = await mountSuspended(ChatTestResults, { props: { suites: [first], streaming: true }, attachTo: document.body })
        const trigger = tests(wrapper)[0].find('[data-slot="trigger"]').element as HTMLElement

        trigger.focus()
        await wrapper.setProps({ suites: [second] })

        expect(document.activeElement).toBe(trigger)

        wrapper.unmount()
      })

      it('keeps the scroll position of an error block when its suite changes', async () => {
        const wrapper = await mountSuspended(ChatTestResults, { props: { suites: [reorder], streaming: true } })
        const kept = wrapper.find('[data-slot="testErrorBody"]').element

        kept.scrollTop = 40

        await wrapper.setProps({ suites: [{ name: reorder.name, tests: [...reorder.tests!, { name: 'skips an archived item', status: 'passed' as const }] }] })

        expect(wrapper.find('[data-slot="testErrorBody"]').element).toBe(kept)
        expect(kept.scrollTop).toBe(40)
      })

      it('stays open and mounted when a preliminary output flips a suite back to passing', async () => {
        const wrapper = await mountSuspended(ChatTestResults, { props: { suites: [stock, reorder], streaming: true } })
        const element = suites(wrapper)[1].element

        await wrapper.setProps({ suites: [stock, passingReorder] })

        expect(suites(wrapper)[1].element).toBe(element)
        expect(suites(wrapper)[1].attributes('data-state')).toBe('open')
        expect(suites(wrapper)[1].find('[data-slot="trigger"]').classes()).not.toContain('text-error')

        await wrapper.setProps({ suites: [stock, reorder] })

        expect(suites(wrapper)[1].element).toBe(element)
        expect(suites(wrapper)[1].attributes('data-state')).toBe('open')
      })

      it('keeps the reader\'s toggle through a flip back to passing and a second failure', async () => {
        const wrapper = await mountSuspended(ChatTestResults, { props: { suites: [reorder], streaming: true } })

        await suites(wrapper)[0].find('[data-slot="trigger"]').trigger('click')

        expect(suites(wrapper)[0].attributes('data-state')).toBe('closed')

        await wrapper.setProps({ suites: [passingReorder] })

        expect(suites(wrapper)[0].attributes('data-state')).toBe('closed')

        await wrapper.setProps({ suites: [reorder] })

        expect(suites(wrapper)[0].attributes('data-state')).toBe('closed')
      })

      it('opens a suite again for a second failure when it was never toggled and is closed', async () => {
        const wrapper = await mountSuspended(ChatTestResults, { props: { suites: [passingReorder], streaming: true, defaultOpen: true } })

        await wrapper.setProps({ suites: [reorder] })
        await wrapper.setProps({ suites: [passingReorder] })
        await wrapper.setProps({ suites: [reorder] })

        expect(suites(wrapper)[0].attributes('data-state')).toBe('open')
      })

      it('knows a suite by its name: its state and its element follow it when the order changes', async () => {
        const wrapper = await mountSuspended(ChatTestResults, { props: { suites: [stock, reorder], streaming: true } })
        const [first, second] = suites(wrapper).map(suite => suite.element)

        await suites(wrapper)[0].find('[data-slot="trigger"]').trigger('click')
        await wrapper.setProps({ suites: [reorder, stock] })

        expect(suites(wrapper).map(suite => suite.element)).toEqual([second, first])
        expect(suites(wrapper)[1].element).toBe(first)
        expect(suites(wrapper).map(suite => suite.attributes('data-state'))).toEqual(['open', 'open'])
      })

      it('gives two suites with one name a state each', async () => {
        const wrapper = await mountSuspended(ChatTestResults, { props: { suites: [stock, { ...stock }], defaultOpen: true } })

        await suites(wrapper)[1].find('[data-slot="trigger"]').trigger('click')

        expect(suites(wrapper).map(suite => suite.attributes('data-state'))).toEqual(['closed', 'open'])
      })

      it('does not emit update:open for a suite', async () => {
        const wrapper = await mountSuspended(ChatTestResults, { props: { suites: [passingReorder], streaming: true, defaultOpen: true } })

        await wrapper.setProps({ suites: [reorder] })
        await suites(wrapper)[0].find('[data-slot="trigger"]').trigger('click')

        expect(suites(wrapper)[0].attributes('data-state')).toBe('closed')
        expect(wrapper.emitted('update:open')).toBeUndefined()
      })
    })

    it('renders a suite with no tests yet as plain text', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props: { suites: [{ name: 'stock.spec.ts' }], defaultOpen: true } })

      expect(suites(wrapper)[0].find('[data-slot="trigger"]').element.tagName).toBe('SPAN')
      expect(suites(wrapper)[0].find('[data-slot="label"]').text()).toBe('stock.spec.ts, 0 tests')
    })
  })

  describe('tests', () => {
    it('shows a passed test as a plain line with the check and a hidden status', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props })
      const test = tests(wrapper)[0]

      expect(test.find('[data-slot="trigger"]').element.tagName).toBe('SPAN')
      expect(test.find('[data-slot="label"]').text()).toBe('counts the units on hand')
      expect(iconName(test, '[data-slot="leadingIcon"]')).toBe('i-lucide-check')
      expect(test.find('[data-slot="statusLabel"]').text()).toBe('(passed)')
      expect(test.find('[data-slot="statusLabel"]').classes()).toContain('sr-only')
    })

    it('shows a failed test in the error color with the cross and a hidden status', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props })
      const test = tests(wrapper)[4]

      expect(test.find('[data-slot="label"]').text()).toBe('leaves out an item that is on order')
      expect(test.find('[data-slot="trigger"]').classes()).toContain('text-error')
      expect(iconName(test, '[data-slot="leadingIcon"]')).toBe('i-lucide-x')
      expect(test.find('[data-slot="statusLabel"]').text()).toBe('(failed)')
    })

    it('says a skipped test was skipped in its visible text', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props })
      const test = tests(wrapper)[5]

      expect(test.find('[data-slot="label"]').text()).toBe('Skipped groups the orders by supplier')
      expect(iconName(test, '[data-slot="leadingIcon"]')).toBe('i-lucide-circle-dashed')
      expect(test.find('[data-slot="statusLabel"]').exists()).toBe(false)
    })

    it('opens a failed test onto its error, line breaks kept', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props })
      const test = tests(wrapper)[4]

      expect(test.find('[data-slot="trigger"]').element.tagName).toBe('BUTTON')
      expect(test.attributes('data-state')).toBe('open')
      expect(test.find('[data-slot="testErrorBody"]').element.tagName).toBe('PRE')
      expect(test.find('[data-slot="testErrorBody"]').element.textContent).toBe(error)
      expect(test.find('[data-slot="testErrorBody"]').attributes('dir')).toBe('ltr')
    })

    it('leaves a failed test with no error as plain text', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props: { tests: [{ name: 'times out', status: 'failed' as const }] } })

      expect(tests(wrapper)[0].find('[data-slot="trigger"]').element.tagName).toBe('SPAN')
      expect(wrapper.find('[data-slot="testError"]').exists()).toBe(false)
    })

    it('does not show the error of a test that did not fail', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props: { tests: [{ name: 'passes', status: 'passed' as const, error: 'left over' }], defaultOpen: true } })

      expect(wrapper.find('[data-slot="testError"]').exists()).toBe(false)
    })

    it('shows the suffix of a test', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props })

      expect(tests(wrapper)[1].find('[data-slot="suffix"]').text()).toBe('12ms')
    })

    it('lists tests that have no suite, after the suites', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props: { suites: passing, tests: flat } })
      const direct = wrapper.findAll('[data-slot="suites"] > [data-slot="test"]')

      expect(direct.map(test => test.find('[data-slot="label"]').text())).toEqual(['creates a warehouse', 'renames a warehouse'])
      expect(wrapper.find('[data-slot="suites"]').element.lastElementChild).toBe(direct[1]!.element)
    })

    it('passes the test and its suite to the test-error slot', async () => {
      const wrapper = await mountSuspended(ChatTestResults, {
        props: { suites: failing, tests: flat },
        slots: { 'test-error': ({ test, suite }: { test: ChatTest, suite?: ChatTestSuite }) => h('code', { 'data-test': 'detail' }, `${suite?.name ?? 'none'}: ${test.name}`) }
      })

      expect(wrapper.findAll('[data-test="detail"]').map(detail => detail.text())).toEqual(['reorder.spec.ts: leaves out an item that is on order', 'none: renames a warehouse'])
    })

    it('passes the icon props to the tests and suites', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props: { ...props, suiteIcon: 'i-lucide-file', passedIcon: 'i-lucide-circle-check', failedIcon: 'i-lucide-circle-x', skippedIcon: 'i-lucide-circle-slash' } })

      expect(iconName(suites(wrapper)[0], '[data-slot="trigger"] [data-slot="leadingIcon"]')).toBe('i-lucide-file')
      expect([0, 4, 5].map(index => iconName(tests(wrapper)[index], '[data-slot="leadingIcon"]'))).toEqual(['i-lucide-circle-check', 'i-lucide-circle-x', 'i-lucide-circle-slash'])
    })
  })

  describe('error block', () => {
    function size(el: Element, { scrollHeight = 100, clientHeight = 100 }) {
      Object.defineProperty(el, 'scrollHeight', { configurable: true, get: () => scrollHeight })
      Object.defineProperty(el, 'clientHeight', { configurable: true, get: () => clientHeight })
    }

    it('is not a tab stop while it fits', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props })

      expect(wrapper.find('[data-slot="testErrorBody"]').attributes('tabindex')).toBeUndefined()
    })

    it('is a region named after its test once it scrolls, each block by itself', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props: { tests: [flat[1]!, { name: 'deletes a warehouse', status: 'failed' as const, error: 'short' }] } })
      const [first, second] = wrapper.findAll('[data-slot="testErrorBody"]')

      size(first!.element, { scrollHeight: 500 })
      await wrapper.setProps({ tests: [{ ...flat[1]!, error: `${flat[1]!.error}\n${'at step\n'.repeat(40)}` }, { name: 'deletes a warehouse', status: 'failed' as const, error: 'short' }] })
      await wrapper.vm.$nextTick()

      expect(first!.attributes('tabindex')).toBe('0')
      expect(first!.attributes('role')).toBe('region')
      expect(first!.attributes('aria-label')).toBe('Error of renames a warehouse')
      expect(second!.attributes('tabindex')).toBeUndefined()
    })
  })

  describe('open state', () => {
    it('starts closed when every test passed', async () => {
      expect(state(await mountSuspended(ChatTestResults, { props: { suites: passing } }))).toBe('closed')
    })

    it('starts open when it is mounted with a failed test, without emitting', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props })

      expect(state(wrapper)).toBe('open')
      expect(wrapper.emitted('update:open')).toBeUndefined()
    })

    it('lets defaultOpen decide when it is given', async () => {
      expect(state(await mountSuspended(ChatTestResults, { props: { ...props, defaultOpen: false } }))).toBe('closed')
      expect(state(await mountSuspended(ChatTestResults, { props: { suites: passing, defaultOpen: true } }))).toBe('open')
    })

    it('stays closed with a failed test when autoOpen is false', async () => {
      expect(state(await mountSuspended(ChatTestResults, { props: { ...props, autoOpen: false } }))).toBe('closed')
    })

    it('opens when the results arrive with a failure, and emits', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props: { command: props.command, streaming: true } })

      expect(state(wrapper)).toBe('closed')

      await wrapper.setProps({ suites: failing, streaming: false })

      expect(state(wrapper)).toBe('open')
      expect(wrapper.emitted('update:open')).toEqual([[true]])
    })

    it('stays closed when the results arrive with no failure', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props: { command: props.command, streaming: true } })

      await wrapper.setProps({ suites: passing, streaming: false })

      expect(state(wrapper)).toBe('closed')
      expect(wrapper.emitted('update:open')).toBeUndefined()
    })

    it('does not open for a late failure with autoOpen false', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props: { command: props.command, streaming: true, autoOpen: false } })

      await wrapper.setProps({ suites: failing, streaming: false })

      expect(state(wrapper)).toBe('closed')
    })

    it('does not open for a late failure once the reader toggled it', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props: { suites: passing, streaming: true } })

      await wrapper.find('[data-slot="trigger"]').trigger('click')
      await wrapper.find('[data-slot="trigger"]').trigger('click')
      await wrapper.setProps({ suites: failing, streaming: false })

      expect(state(wrapper)).toBe('closed')
      expect(wrapper.emitted('update:open')).toEqual([[true], [false]])
    })

    it('never closes by itself', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props: { suites: failing, streaming: true } })

      await wrapper.setProps({ streaming: false })
      await new Promise(resolve => setTimeout(resolve, 20))

      expect(state(wrapper)).toBe('open')
    })

    it('follows a controlled open and emits for the reader', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props: { ...props, open: false } })

      expect(state(wrapper)).toBe('closed')

      await wrapper.find('[data-slot="trigger"]').trigger('click')

      expect(state(wrapper)).toBe('closed')
      expect(wrapper.emitted('update:open')).toEqual([[true]])
    })

    it('does not expand until there is a result', async () => {
      expect((await mountSuspended(ChatTestResults, { props: { command: props.command, streaming: true } })).find('[data-slot="trigger"]').element.tagName).toBe('SPAN')
      expect((await mountSuspended(ChatTestResults, { props: { command: props.command, error: true } })).find('[data-slot="trigger"]').element.tagName).toBe('SPAN')
    })

    it('disables the trigger', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props: { ...props, disabled: true } })

      expect(wrapper.find('[data-slot="trigger"]').attributes('disabled')).toBeDefined()
    })

    it('unmounts the closed body with unmountOnHide', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props: { suites: passing, unmountOnHide: true } })

      expect(wrapper.find('[data-slot="suite"]').exists()).toBe(false)
    })
  })

  it('takes the output of a test tool as it is', async () => {
    const output = { suites: [{ name: 'auth.test.ts', tests: [{ name: 'logs in', status: 'passed' as const }, { name: 'refreshes a token', status: 'failed' as const, error: 'Expected 200, received 401' }] }] }
    const wrapper = await mountSuspended(ChatTestResults, { props: { command: 'pnpm test auth', suites: output.suites } })

    expect(title(wrapper)).toBe('Ran 2 tests, 1 failed')
    expect(wrapper.find('[data-slot="testErrorBody"]').text()).toBe('Expected 200, received 401')
  })

  it('has no live region of its own', async () => {
    const wrapper = await mountSuspended(ChatTestResults, { props })

    expect(wrapper.find('[aria-live], [role="status"], [role="alert"], [role="log"]').exists()).toBe(false)
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(ChatTestResults, { props: { suites: failing, tests: flat } })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  describeForwarding(ChatTestResults, { props: { ...props, suffix: '2s', open: true }, rows: { suiteLine: '[data-slot="suite"]', testLine: '[data-slot="test"]' } })

  it('passes ui.testLine on to a test that is in no suite', async () => {
    const wrapper = await mountSuspended(ChatTestResults, { props: { tests: [{ name: 'adds a line', status: 'passed' as const }], open: true, ui: { testLine: { label: 'row-label' } } } })

    expect(wrapper.find('[data-slot="test"] [data-slot="label"]').classes()).toContain('row-label')
  })
})
