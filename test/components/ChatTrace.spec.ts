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
    { text: 'Searched for minimumReleaseAge', icon: 'i-lucide-search', suffix: '8 results' },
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
    ['with default slot', { slots: { default: () => h(ChatTraceLine, { text: 'Created branch fix/frozen-lockfile' }) } }],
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

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(ChatTrace, { props })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
})
