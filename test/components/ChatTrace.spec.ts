import { describe, it, expect } from 'vitest'
import { h } from 'vue'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatTrace from '../../src/runtime/components/ChatTrace.vue'
import type { ChatTraceItem } from '../../src/runtime/components/ChatTrace.vue'
import ChatTraceLine from '../../src/runtime/components/ChatTraceLine.vue'
import { renderEach } from '../component-render'

describe('ChatTrace', () => {
  const items: ChatTraceItem[] = [
    { text: 'Searched for defineRouteRules', icon: 'i-lucide-search', suffix: '8 results' },
    { text: 'Ran pnpm install', icon: 'i-lucide-terminal', content: 'Done in 2.1s' },
    { text: 'Failed to run pnpm lint', error: true },
    { text: 'Run pnpm test', icon: 'i-lucide-circle', pending: true }
  ]

  const props = { items }

  const content = ({ item }: { item: ChatTraceItem }) => `Output: ${item.content}`

  renderEach(ChatTrace, [
    // Props
    ['with items', { props }],
    ['with as', { props: { ...props, as: 'section' } }],
    ['with class', { props: { ...props, class: 'max-w-sm' } }],
    ['with ui', { props: { ...props, ui: { root: 'gap-1' } } }],
    // Slots
    ['with default slot', { slots: { default: () => h(ChatTraceLine, { text: 'Created the branch chore/upgrade-nuxt' }) } }],
    ['with content slot', { props, slots: { content } }]
  ])

  it('renders one line per item', async () => {
    const wrapper = await mountSuspended(ChatTrace, { props })

    expect(wrapper.findAll('[data-slot="trigger"]')).toHaveLength(items.length)
  })

  it('only makes items with content collapsible', async () => {
    const wrapper = await mountSuspended(ChatTrace, { props })
    const tags = wrapper.findAll('[data-slot="trigger"]').map(trigger => trigger.element.tagName)

    expect(tags).toEqual(['SPAN', 'BUTTON', 'SPAN', 'SPAN'])
  })

  it('renders the item content as the line body and keeps it off the DOM attributes', async () => {
    const wrapper = await mountSuspended(ChatTrace, {
      props: { items: items.map(item => ({ ...item, defaultOpen: true })) }
    })

    expect(wrapper.findAll('[data-slot="body"]').map(body => body.text())).toEqual(['Done in 2.1s'])
    expect(wrapper.find('[content]').exists()).toBe(false)
  })

  it('renders the content slot for items with content only', async () => {
    const wrapper = await mountSuspended(ChatTrace, {
      props: { items: items.map(item => ({ ...item, defaultOpen: true })) },
      slots: { content }
    })

    expect(wrapper.findAll('[data-slot="body"]').map(body => body.text())).toEqual(['Output: Done in 2.1s'])
  })

  it('nests a trace inside a line', async () => {
    const wrapper = await mountSuspended(ChatTrace, {
      slots: {
        default: () => h(ChatTraceLine, { text: 'Explored the repository', defaultOpen: true }, {
          default: () => h(ChatTrace, { items: [{ text: 'Read package.json' }, { text: 'Read pnpm-lock.yaml' }] })
        })
      }
    })

    expect(wrapper.findAll('[data-slot="body"] [data-slot="trigger"]')).toHaveLength(2)
  })

  describe('indent of nested rows', () => {
    const indented = (wrapper: any) => wrapper.findAll('.ps-5\\.5').map((el: any) => el.attributes('data-test'))

    it('indents a list in the body of a line once, and not the lines in it', async () => {
      const wrapper = await mountSuspended(ChatTrace, {
        slots: {
          default: () => h(ChatTraceLine, { text: 'Explored the repository', defaultOpen: true }, {
            default: () => h(ChatTrace, { 'data-test': 'inner' }, { default: () => [h(ChatTraceLine, { text: 'Read package.json' }), h(ChatTraceLine, { text: 'Read pnpm-lock.yaml' })] })
          })
        }
      })

      expect(indented(wrapper)).toEqual(['inner'])
    })

    it('indents each level of lists in lines', async () => {
      const wrapper = await mountSuspended(ChatTrace, {
        slots: {
          default: () => h(ChatTraceLine, { text: 'One', defaultOpen: true }, {
            default: () => h(ChatTrace, { 'data-test': 'second' }, {
              default: () => h(ChatTraceLine, { text: 'Two', defaultOpen: true }, {
                default: () => h(ChatTrace, { 'data-test': 'third', 'items': [{ text: 'Three' }] })
              })
            })
          })
        }
      })

      expect(indented(wrapper)).toEqual(['second', 'third'])
    })

    it('indents a line that sits in the body of a line with no list', async () => {
      const wrapper = await mountSuspended(ChatTraceLine, {
        props: { text: 'One', defaultOpen: true },
        slots: { default: () => h(ChatTraceLine, { 'text': 'Two', 'data-test': 'line' }) }
      })

      expect(indented(wrapper)).toEqual(['line'])
    })

    it('leaves a body of text flat, and a list outside a line', async () => {
      const wrapper = await mountSuspended(ChatTrace, { props: { items: [{ text: 'Ran pnpm install', content: 'Done in 2.1s', defaultOpen: true }] } })

      expect(indented(wrapper)).toEqual([])
    })
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(ChatTrace, { props })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  describe('variant', () => {
    const ring = (wrapper: any) => wrapper.findAll('[data-slot="trigger"]').map((trigger: any) => trigger.element.parentElement!.classList.contains('ring'))

    it('leaves its lines inline by default', async () => {
      const wrapper = await mountSuspended(ChatTrace, { props: { items: [{ text: 'One' }, { text: 'Two', content: 'Detail' }] } })

      expect(ring(wrapper)).toEqual([false, false])
    })

    it('gives its variant to the lines of items, and a line with its own keeps it', async () => {
      const wrapper = await mountSuspended(ChatTrace, { props: { variant: 'card', items: [{ text: 'One' }, { text: 'Two', variant: 'inline' }] } })

      expect(ring(wrapper)).toEqual([true, false])
    })

    it('gives its variant to the lines in its slot', async () => {
      const wrapper = await mountSuspended(ChatTrace, { props: { variant: 'card' }, slots: { default: () => [h(ChatTraceLine, { text: 'One' }), h(ChatTraceLine, { text: 'Two', variant: 'inline' })] } })

      expect(ring(wrapper)).toEqual([true, false])
    })

    it('does not reach the lines in the body of a card', async () => {
      const wrapper = await mountSuspended(ChatTrace, {
        props: { variant: 'card' },
        slots: { default: () => h(ChatTraceLine, { text: 'One', defaultOpen: true }, { default: () => h(ChatTrace, { items: [{ text: 'Inner' }] }) }) }
      })

      expect(ring(wrapper)).toEqual([true, false])
    })

    it('passes the variant on through a list with none of its own', async () => {
      const wrapper = await mountSuspended(ChatTrace, { props: { variant: 'card' }, slots: { default: () => h(ChatTrace, { items: [{ text: 'Inner' }] }) } })

      expect(ring(wrapper)).toEqual([true])
    })
  })
})
