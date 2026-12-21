import { describe, it, expect } from 'vitest'
import { h } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import * as themes from '../src/theme'
import ChatChainOfThought from '../src/runtime/components/ChatChainOfThought.vue'
import ChatPlan from '../src/runtime/components/ChatPlan.vue'
import ChatQueue from '../src/runtime/components/ChatQueue.vue'
import ChatSubagent from '../src/runtime/components/ChatSubagent.vue'
import ChatTask from '../src/runtime/components/ChatTask.vue'
import ChatTestResults from '../src/runtime/components/ChatTestResults.vue'
import ChatTraceLine from '../src/runtime/components/ChatTraceLine.vue'

// As in `ChatTool`, only the body of a card has a height limit. The one inline body that has it too is the body of a step of a chain
describe('where a body has a height limit', () => {
  const many = Array.from({ length: 40 }, (_, index) => ({ text: `Step ${index + 1}` }))
  const limits = (classes: string[]) => classes.filter(name => name.includes('max-h') || name.includes('overflow-y'))
  const bodies = (wrapper: any) => wrapper.findAll('[data-slot="body"]')

  // What a browser reports once the content is taller than the box
  const overflow = (el: Element) => {
    Object.defineProperty(el, 'scrollHeight', { configurable: true, get: () => 2000 })
    Object.defineProperty(el, 'clientHeight', { configurable: true, get: () => 200 })
  }
  const settle = () => new Promise(resolve => setTimeout(resolve, 0))

  // The three blocks of preformatted text are boxes inside a body, with the limit of `ProsePre`. They are not bodies of a line
  it('gives a limit to no body of a line in any theme but the card body and the step body of the chain', () => {
    const limited: string[] = []

    for (const [name, value] of Object.entries(themes)) {
      const theme: any = typeof value === 'function' ? (value as any)({ theme: { transitions: true } }) : value
      const visit = (node: unknown, path: string) => {
        if (typeof node === 'string') {
          if (/(?:^|\s)(?:max-h-|overflow-y-)/.test(node)) limited.push(`${name}.${path}`)
        } else if (Array.isArray(node)) {
          node.forEach(item => visit(item, path))
        } else if (node && typeof node === 'object') {
          Object.entries(node).forEach(([key, item]) => visit(item, path ? `${path}.${key}` : key))
        }
      }

      visit(theme, '')
    }

    const blocks = ['chatStackTrace.slots.internalBody', 'chatTerminal.slots.outputBody', 'chatTestResults.slots.testErrorBody']

    expect(limited.filter(path => !blocks.includes(path)).sort()).toEqual(['chatChainOfThought.slots.stepBody', 'chatTraceLine.variants.variant.card.body'])
  })

  it.each([
    ['Plan', ChatPlan, { text: 'Plan: move the blog to the CMS', steps: many, defaultOpen: true }],
    ['Task', ChatTask, { text: 'Built the sitemap', steps: many, defaultOpen: true }],
    ['Queue', ChatQueue, { items: many.map(item => ({ ...item, status: 'pending' as const })) }],
    ['Subagent', ChatSubagent, { text: 'Ran the log reader', items: many, defaultOpen: true }],
    ['Test Results', ChatTestResults, { suites: [{ name: 'stock.spec.ts', tests: many.map(item => ({ name: item.text, status: 'failed' as const })) }], defaultOpen: true }]
  ] as const)('an inline %s with many rows does not scroll: no limit, no tab stop and no shadow on any body', async (_name, component, props) => {
    const wrapper = await mountSuspended(component as any, { attachTo: document.body, props: props as any })

    expect(bodies(wrapper).length).toBeGreaterThan(0)
    expect(bodies(wrapper).flatMap((body: any) => limits(body.classes()))).toEqual([])

    bodies(wrapper).forEach((body: any) => overflow(body.element))
    await wrapper.setProps({ class: 'max-w-sm' })
    await settle()

    for (const body of bodies(wrapper)) {
      expect(body.attributes('tabindex')).toBeUndefined()
      expect(body.attributes('role')).toBeUndefined()
      expect(body.attributes('style') ?? '').not.toContain('mask-image')
    }

    wrapper.unmount()
  })

  it('an inline line with a long body of text does not scroll either', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { attachTo: document.body, props: { text: 'Ran pnpm install', defaultOpen: true }, slots: { default: () => 'line\n'.repeat(200) } })
    const body = wrapper.find('[data-slot="body"]')

    expect(limits(body.classes())).toEqual([])

    overflow(body.element)
    await wrapper.setProps({ suffix: '2s' })
    await settle()

    expect(body.attributes('tabindex')).toBeUndefined()
    expect(body.attributes('style') ?? '').not.toContain('mask-image')

    wrapper.unmount()
  })

  it('the body of a step of a chain scrolls at 200px, with the scroll shadow, and the body of the chain does not', async () => {
    const steps = [{ text: 'Read the slow query log', content: 'line\n'.repeat(200), defaultOpen: true }]
    const wrapper = await mountSuspended(ChatChainOfThought, { attachTo: document.body, props: { steps, defaultOpen: true } })
    const [chain, step] = bodies(wrapper)

    expect(limits(chain.classes())).toEqual([])
    expect(limits(step.classes())).toEqual(['max-h-[200px]', 'in-data-[variant=card]:max-h-none', 'overflow-y-auto'])

    // The classes come from the theme, and the test page has no stylesheet, so the style says what they say
    ;(step.element as HTMLElement).style.overflowY = 'auto'
    bodies(wrapper).forEach((body: any) => overflow(body.element))
    await wrapper.setProps({ class: 'max-w-sm' })
    await settle()

    expect(step.attributes('tabindex')).toBe('0')
    expect(step.attributes('style')).toContain('mask-image')
    expect(chain.attributes('tabindex')).toBeUndefined()
    expect(chain.attributes('style') ?? '').not.toContain('mask-image')

    wrapper.unmount()
  })

  it('the body of a card scrolls at 200px, as the card of ChatTool, and the lists in it have no limit of their own', async () => {
    const wrapper = await mountSuspended(ChatPlan, { attachTo: document.body, props: { text: 'Plan: move the blog to the CMS', steps: many.map(step => ({ ...step, status: 'done' as const })), variant: 'card', defaultOpen: true } })
    const card = bodies(wrapper)[0]

    expect(limits(card.classes())).toEqual(['max-h-[200px]', 'overflow-y-auto'])

    ;(card.element as HTMLElement).style.overflowY = 'auto'
    overflow(card.element)
    await wrapper.setProps({ class: 'max-w-sm' })
    await settle()

    expect(card.attributes('tabindex')).toBe('0')
    expect(card.attributes('role')).toBe('region')
    expect(card.attributes('aria-label')).toBe('Plan: move the blog to the CMS')
    expect(card.attributes('style') ?? '').not.toContain('mask-image')

    wrapper.unmount()
  })

  it('a card line with a long body of text scrolls too', async () => {
    const wrapper = await mountSuspended(ChatTraceLine, { props: { text: 'Ran pnpm install', variant: 'card', defaultOpen: true }, slots: { default: () => h('span', 'line\n'.repeat(200)) } })

    expect(limits(wrapper.find('[data-slot="body"]').classes())).toEqual(['max-h-[200px]', 'overflow-y-auto'])
  })
})
