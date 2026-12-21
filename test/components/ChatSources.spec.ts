import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatSources from '../../src/runtime/components/ChatSources.vue'
import type { ChatSource } from '../../src/runtime/components/ChatSources.vue'
import { iconName, renderEach, labelText } from '../component-render'
import { describeForwarding } from '../forwarding'

describe('ChatSources', () => {
  const sources: ChatSource[] = [
    { url: 'https://ui.nuxt.com/docs/getting-started/installation/nuxt', title: 'Installation' },
    { url: 'https://www.npmjs.com/package/@nuxt/ui', title: '@nuxt/ui' },
    { url: 'https://pnpm.io/cli/create' }
  ]

  const props = { sources }

  const state = (wrapper: { find: (selector: string) => { attributes: (key: string) => string | undefined } }) => wrapper.find('[data-slot="root"]').attributes('data-state')
  const title = (wrapper: { find: (selector: string) => { text: () => string } }) => wrapper.find('[data-slot="trigger"] [data-slot="label"]').text()
  const items = (wrapper: { findAll: (selector: string) => any[] }) => wrapper.findAll('[data-slot="item"]')

  renderEach(ChatSources, [
    // Props
    ['with sources', { props }],
    ['with defaultOpen', { props: { ...props, defaultOpen: true } }],
    ['with one source', { props: { sources: sources.slice(0, 1), defaultOpen: true } }],
    ['with text', { props: { ...props, text: 'Read 3 pages' } }],
    ['with suffix', { props: { ...props, suffix: '2s' } }],
    ['with label', { props: { ...props, label: '{count} source utilisée | {count} sources utilisées' } }],
    ['with icon', { props: { ...props, icon: 'i-lucide-link' } }],
    ['with target', { props: { ...props, target: '_self' as const, defaultOpen: true } }],
    ['with externalIcon and externalLabel', { props: { ...props, defaultOpen: true, externalIcon: 'i-lucide-external-link', externalLabel: '(new tab)' } }],
    ['with a source icon and suffix', { props: { sources: [{ ...sources[0], icon: 'i-lucide-book', suffix: 'docs' }], defaultOpen: true } }],
    ['with a source that has no url', { props: { sources: [{ title: 'Quarterly report', suffix: 'report.pdf' }], defaultOpen: true } }],
    ['with chevron leading', { props: { ...props, chevron: 'leading' as const } }],
    ['without sources', { props: {} }],
    ['with class', { props: { ...props, class: 'max-w-sm' } }],
    ['with ui', { props: { ...props, defaultOpen: true, ui: { items: 'gap-1', item: 'ps-1' } } }]
  ])

  it('renders nothing without sources', async () => {
    expect((await mountSuspended(ChatSources)).find('[data-slot="root"]').exists()).toBe(false)
    expect((await mountSuspended(ChatSources, { props: { sources: [] } })).find('[data-slot="root"]').exists()).toBe(false)
  })

  it('counts the sources in the title, in the singular for one', async () => {
    expect(title(await mountSuspended(ChatSources, { props }))).toBe('Used 3 sources')
    expect(title(await mountSuspended(ChatSources, { props: { sources: sources.slice(0, 1) } }))).toBe('Used 1 source')
  })

  it('fills the label, and lets text replace it', async () => {
    expect(title(await mountSuspended(ChatSources, { props: { ...props, label: 'Sources: {count}' } }))).toBe('Sources: 3')
    expect(title(await mountSuspended(ChatSources, { props: { ...props, text: 'Read 3 pages' } }))).toBe('Read 3 pages')
  })

  it('starts closed, and opens with defaultOpen', async () => {
    expect(state(await mountSuspended(ChatSources, { props }))).toBe('closed')
    expect(state(await mountSuspended(ChatSources, { props: { ...props, defaultOpen: true } }))).toBe('open')
  })

  it('emits update:open when the reader toggles it', async () => {
    const wrapper = await mountSuspended(ChatSources, { props })

    await wrapper.find('[data-slot="trigger"]').trigger('click')

    expect(state(wrapper)).toBe('open')
    expect(wrapper.emitted('update:open')).toEqual([[true]])
  })

  it('follows a controlled open', async () => {
    const wrapper = await mountSuspended(ChatSources, { props: { ...props, open: true } })

    expect(state(wrapper)).toBe('open')

    await wrapper.find('[data-slot="trigger"]').trigger('click')

    expect(state(wrapper)).toBe('open')
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })

  it('shows the host of a source as the suffix of its line, without a leading www, and leaves a suffix of the caller alone', async () => {
    const wrapper = await mountSuspended(ChatSources, { props: { sources: [...sources, { url: '/docs/install', title: 'Install' }, { title: 'Quarterly report' }, { url: 'https://nuxt.com/blog', title: 'Blog', suffix: '3 min' }], defaultOpen: true } })
    const items = wrapper.findAll('[data-slot="item"]')

    expect(items.map(item => labelText(item))).toEqual(['Installation', '@nuxt/ui', 'pnpm.io', 'Install', 'Quarterly report', 'Blog'])
    expect(items.map(item => item.find('[data-slot="suffix"]').exists() ? item.find('[data-slot="suffix"]').text() : undefined)).toEqual(['ui.nuxt.com', 'npmjs.com', undefined, undefined, undefined, '3 min'])
    expect([...items[0]!.find('[data-slot="suffix"]').classes()].sort()).toEqual(['ms-1', 'text-dimmed'])
  })

  it('truncates the whole row of a source with a long host, the host being inside the label', async () => {
    const host = 'a-very-long-subdomain.of-a-documentation-site.for-a-package.example-registry.dev'
    const wrapper = await mountSuspended(ChatSources, { props: { sources: [{ url: `https://www.${host}/guide`, title: 'Getting started with the command line tool' }], defaultOpen: true } })
    const item = wrapper.find('[data-slot="item"]')
    const label = item.find('[data-slot="label"]')

    expect(labelText(item)).toBe('Getting started with the command line tool')
    expect(label.classes()).toContain('truncate')
    expect(label.find('[data-slot="suffix"]').text()).toBe(host)
    expect(item.find('[data-slot="trigger"]').classes()).toEqual(expect.arrayContaining(['w-full', 'min-w-0']))
  })

  it('renders each source as a link that opens in a new tab and says so', async () => {
    const wrapper = await mountSuspended(ChatSources, { props: { ...props, defaultOpen: true } })
    const links = items(wrapper).map(item => item.find('[data-slot="trigger"]'))

    expect(links.map(link => link.element.tagName)).toEqual(['A', 'A', 'A'])
    expect(links.map(link => link.attributes('href'))).toEqual(sources.map(source => source.url))
    expect(links.map(link => link.attributes('target'))).toEqual(['_blank', '_blank', '_blank'])
    expect(links[0]!.find('[data-slot="externalLabel"]').text()).toBe('(opens in a new tab)')
    expect(iconName(items(wrapper)[0], '[data-slot="externalIcon"]')).toBe('i-lucide-arrow-up-right')
  })

  it('has no new tab text when the links open in the same tab', async () => {
    const wrapper = await mountSuspended(ChatSources, { props: { ...props, target: '_self' as const, defaultOpen: true } })

    expect(items(wrapper)[0].find('[data-slot="trigger"]').attributes('target')).toBe('_self')
    expect(wrapper.find('[data-slot="externalLabel"]').exists()).toBe(false)
    expect(wrapper.find('[data-slot="externalIcon"]').exists()).toBe(false)
  })

  it('falls back to the hostname for a source without a title', async () => {
    const wrapper = await mountSuspended(ChatSources, { props: { ...props, defaultOpen: true } })

    expect(items(wrapper).map(item => labelText(item))).toEqual(['Installation', '@nuxt/ui', 'pnpm.io'])
  })

  it('shows a url once, keeps the first, and counts what it shows', async () => {
    const wrapper = await mountSuspended(ChatSources, {
      props: {
        defaultOpen: true,
        sources: [sources[0]!, sources[1]!, { url: sources[0]!.url, title: 'Installation again' }, sources[2]!]
      }
    })

    expect(title(wrapper)).toBe('Used 3 sources')
    expect(items(wrapper).map(item => labelText(item))).toEqual(['Installation', '@nuxt/ui', 'pnpm.io'])
  })

  it('keeps every source that has no url', async () => {
    const wrapper = await mountSuspended(ChatSources, { props: { defaultOpen: true, sources: [{ title: 'Report' }, { title: 'Report' }] } })

    expect(title(wrapper)).toBe('Used 2 sources')
    expect(items(wrapper).map(item => item.find('[data-slot="trigger"]').element.tagName)).toEqual(['SPAN', 'SPAN'])
  })

  it.each([
    ['javascript:alert(1)'],
    ['JavaScript:alert(1)'],
    ['data:text/html,<script>alert(1)</script>'],
    ['vbscript:msgbox(1)'],
    ['file:///etc/passwd'],
    ['mailto:someone@example.com']
  ])('does not link %s', async (url) => {
    const wrapper = await mountSuspended(ChatSources, { props: { defaultOpen: true, sources: [{ url, title: 'Click me' }] } })
    const trigger = items(wrapper)[0].find('[data-slot="trigger"]')

    expect(trigger.element.tagName).toBe('SPAN')
    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.html()).not.toContain('href')
    expect(labelText(trigger)).toBe('Click me')
  })

  it('shows the url itself when it has no title and cannot be read', async () => {
    const wrapper = await mountSuspended(ChatSources, { props: { defaultOpen: true, sources: [{ url: 'not a url' }] } })

    expect(items(wrapper)[0].find('[data-slot="label"]').text()).toBe('not a url')
    expect(wrapper.find('a').exists()).toBe(false)
  })

  it.each([
    ['not a url'],
    ['ui.nuxt.com/install'],
    ['www.example.com'],
    ['localhost:3000/docs'],
    ['install.html'],
    [' '],
    [' /docs/install'],
    ['.hidden'],
    ['..'],
    ['\\\\host\\share']
  ])('does not link text that is not an address: %j', async (url) => {
    const wrapper = await mountSuspended(ChatSources, { props: { defaultOpen: true, sources: [{ url, title: 'Click me' }] } })

    expect(items(wrapper)[0].find('[data-slot="trigger"]').element.tagName).toBe('SPAN')
    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.html()).not.toContain('href')
  })

  it.each([
    ['/docs/install'],
    ['./install'],
    ['../install'],
    ['?page=2'],
    ['#install'],
    ['//example.com/docs'],
    ['https://example.com'],
    ['HTTP://EXAMPLE.COM/docs']
  ])('links %s', async (url) => {
    const wrapper = await mountSuspended(ChatSources, { props: { defaultOpen: true, sources: [{ url, title: 'Install' }] } })
    const trigger = items(wrapper)[0].find('[data-slot="trigger"]')

    expect(trigger.element.tagName).toBe('A')
    // The router of the `vue` project writes a relative address out against the current route
    expect(new URL(trigger.attributes('href')!, 'http://localhost/').href).toBe(new URL(url, 'http://localhost/').href)
  })

  it.each([
    [' javascript:alert(1)'],
    ['\tjavascript:alert(1)'],
    ['java\nscript:alert(1)'],
    ['\u0001javascript:alert(1)'],
    ['blob:https://example.com/1']
  ])('does not link %j', async (url) => {
    const wrapper = await mountSuspended(ChatSources, { props: { defaultOpen: true, sources: [{ url, title: 'Click me' }] } })

    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.html()).not.toContain('href')
  })

  it('takes source parts of the AI SDK as they are', async () => {
    const parts = [
      { type: 'source-url' as const, sourceId: 'source-1', url: 'https://pnpm.io/cli/install', title: 'pnpm install' },
      { type: 'source-url' as const, sourceId: 'source-2', url: 'https://pnpm.io/git' },
      { type: 'source-document' as const, sourceId: 'source-3', mediaType: 'application/pdf', title: 'Handbook', filename: 'handbook.pdf' }
    ]
    const wrapper = await mountSuspended(ChatSources, { props: { sources: parts, defaultOpen: true } })

    expect(title(wrapper)).toBe('Used 3 sources')
    expect(items(wrapper).map(item => labelText(item))).toEqual(['pnpm install', 'pnpm.io', 'Handbook'])
    expect(items(wrapper).map(item => item.find('[data-slot="trigger"]').element.tagName)).toEqual(['A', 'A', 'SPAN'])
  })

  it('uses the sources icon, and the icon prop over it', async () => {
    expect(iconName(await mountSuspended(ChatSources, { props }), '[data-slot="trigger"] [data-slot="leadingIcon"]')).toBe('i-lucide-globe')
    expect(iconName(await mountSuspended(ChatSources, { props: { ...props, icon: 'i-lucide-link' } }), '[data-slot="trigger"] [data-slot="leadingIcon"]')).toBe('i-lucide-link')
  })

  it('disables the trigger', async () => {
    const wrapper = await mountSuspended(ChatSources, { props: { ...props, disabled: true } })

    expect(wrapper.find('[data-slot="trigger"]').attributes('disabled')).toBeDefined()
  })

  it('unmounts the closed list with unmountOnHide', async () => {
    expect((await mountSuspended(ChatSources, { props })).findAll('[data-slot="item"]').length).toBe(3)
    expect((await mountSuspended(ChatSources, { props: { ...props, unmountOnHide: true } })).findAll('[data-slot="item"]').length).toBe(0)
  })

  it('has no live region of its own', async () => {
    const wrapper = await mountSuspended(ChatSources, { props: { ...props, defaultOpen: true } })

    expect(wrapper.find('[aria-live], [role="status"], [role="alert"], [role="log"]').exists()).toBe(false)
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(ChatSources, { props: { ...props, defaultOpen: true } })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  describe('links that open a new tab', () => {
    const sources = [{ url: 'https://pnpm.io/cli/install', title: 'pnpm install' }]
    const link = (wrapper: any) => wrapper.find('[data-slot="item"] a')

    it('do not hand the opened page a way back to this one', async () => {
      const wrapper = await mountSuspended(ChatSources, { props: { sources, defaultOpen: true } })

      expect(link(wrapper).attributes('target')).toBe('_blank')
      expect(link(wrapper).attributes('rel')!.split(' ')).toEqual(expect.arrayContaining(['noopener', 'noreferrer']))
    })

    it('keep that for a relative address', async () => {
      const wrapper = await mountSuspended(ChatSources, { props: { sources: [{ url: '//example.com/docs', title: 'Docs' }], defaultOpen: true } })

      expect(link(wrapper).attributes('target')).toBe('_blank')
      expect(link(wrapper).attributes('rel')!.split(' ')).toEqual(expect.arrayContaining(['noopener', 'noreferrer']))
    })

    it('follow the target prop', async () => {
      const wrapper = await mountSuspended(ChatSources, { props: { sources, defaultOpen: true, target: '_self' } })

      expect(link(wrapper).attributes('target')).toBe('_self')
    })
  })

  describe('repeats', () => {
    const labels = (wrapper: any) => items(wrapper).map((item: any) => labelText(item))

    it.each([
      ['a trailing slash after the host', 'https://a.com', 'https://a.com/'],
      ['the case of the host', 'https://a.com/docs', 'https://A.COM/docs'],
      ['the case of the scheme', 'https://a.com/docs', 'HTTPS://a.com/docs'],
      ['the default port', 'https://a.com/docs', 'https://a.com:443/docs'],
      ['a space around it', 'https://a.com/docs', ' https://a.com/docs ']
    ])('shows one source for two spellings that differ by %s, the first one', async (_name, first, second) => {
      const wrapper = await mountSuspended(ChatSources, { props: { defaultOpen: true, sources: [{ url: first, title: 'First' }, { url: second, title: 'Second' }] } })

      expect(labels(wrapper)).toEqual(['First'])
      expect(wrapper.find('[data-slot="trigger"] [data-slot="label"]').text()).toBe('Used 1 source')
      expect(items(wrapper)[0].find('a').attributes('href')).toBe(first)
    })

    it.each([
      ['the path', 'https://a.com/docs', 'https://a.com/docs/'],
      ['the case of the path', 'https://a.com/docs', 'https://a.com/Docs'],
      ['the query', 'https://a.com/docs?page=1', 'https://a.com/docs?page=2'],
      ['the fragment', 'https://a.com/docs#install', 'https://a.com/docs#usage'],
      ['the scheme', 'http://a.com/docs', 'https://a.com/docs'],
      ['a relative address and an absolute one', '/docs', 'https://a.com/docs']
    ])('keeps two sources that differ by %s', async (_name, first, second) => {
      const wrapper = await mountSuspended(ChatSources, { props: { defaultOpen: true, sources: [{ url: first, title: 'First' }, { url: second, title: 'Second' }] } })

      expect(labels(wrapper)).toEqual(['First', 'Second'])
    })

    it('still matches text that is not an address by the string', async () => {
      const wrapper = await mountSuspended(ChatSources, { props: { defaultOpen: true, sources: [{ url: 'not a url' }, { url: 'not a url' }, { url: 'Not a url' }, { url: '/docs' }, { url: '/docs' }] } })

      expect(labels(wrapper)).toEqual(['not a url', 'Not a url', '/docs'])
    })
  })

  describeForwarding(ChatSources, { props: { ...props, suffix: '3 pages', defaultOpen: true }, rows: { itemLine: '[data-slot="item"]' } })
})
