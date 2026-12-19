import { describe, it, expect } from 'vitest'
import { h } from 'vue'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatTrace from '../../src/runtime/components/ChatTrace.vue'
import ChatTraceLine from '../../src/runtime/components/ChatTraceLine.vue'
import { renderEach } from '../component-render'

describe('ChatTrace', () => {
  const items = [
    { title: 'Searched for minimumReleaseAge', icon: 'i-lucide-search', description: '8 results' },
    { title: 'Ran pnpm install', icon: 'i-lucide-terminal', content: 'Done in 2.1s' },
    { title: 'Failed to run pnpm lint', icon: 'i-lucide-circle-alert', status: 'error' as const },
    { title: 'Run pnpm test', icon: 'i-lucide-circle', status: 'pending' as const }
  ]

  const props = { items }

  renderEach(ChatTrace, [
    // Props
    ['with items', { props }],
    ['with as', { props: { ...props, as: 'section' } }],
    ['with class', { props: { ...props, class: 'max-w-sm' } }],
    ['with ui', { props: { ...props, ui: { root: 'gap-1' } } }],
    // Slots
    ['with default slot', { slots: { default: () => h(ChatTraceLine, { title: 'Created branch fix/frozen-lockfile' }) } }],
    ['with content slot', { props, slots: { content: ({ item }: { item: { content?: string } }) => `Output: ${item.content}` } }]
  ])

  it('renders one line per item', async () => {
    const wrapper = await mountSuspended(ChatTrace, { props })

    expect(wrapper.findAll('[data-slot="line"]')).toHaveLength(items.length)
  })

  it('only makes items with content collapsible', async () => {
    const wrapper = await mountSuspended(ChatTrace, { props })
    const tags = wrapper.findAll('[data-slot="line"]').map(line => line.element.tagName)

    expect(tags).toEqual(['SPAN', 'BUTTON', 'SPAN', 'SPAN'])
  })

  it('renders the content slot for items with content only', async () => {
    const wrapper = await mountSuspended(ChatTrace, {
      props: { items: items.map(item => ({ ...item, defaultOpen: true })) },
      slots: { content: ({ item }: { item: { content?: string } }) => `Output: ${item.content}` }
    })

    expect(wrapper.findAll('[data-slot="body"]').map(body => body.text())).toEqual(['Output: Done in 2.1s'])
  })

  it('nests a trace inside a line', async () => {
    const wrapper = await mountSuspended(ChatTrace, {
      slots: {
        default: () => h(ChatTraceLine, { title: 'Explored the repository', defaultOpen: true }, {
          default: () => h(ChatTrace, { items: [{ title: 'Read package.json' }, { title: 'Read pnpm-lock.yaml' }] })
        })
      }
    })

    expect(wrapper.findAll('[data-slot="body"] [data-slot="line"]')).toHaveLength(2)
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(ChatTrace, { props })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
})
