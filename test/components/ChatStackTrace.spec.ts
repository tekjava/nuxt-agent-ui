import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatStackTrace from '../../src/runtime/components/ChatStackTrace.vue'
import type { ChatStackTraceFrame } from '../../src/runtime/components/ChatStackTrace.vue'
import { iconName, renderEach, labelText } from '../component-render'
import { describeForwarding } from '../forwarding'

describe('ChatStackTrace', () => {
  const error = 'TypeError: Cannot read properties of undefined (reading \'email\')'

  const stack = `${error}
    at formatTotal (server/utils/invoice.ts:27:34)
    at main (server/utils/invoice.ts:51:9)
    at Module._compile (node:internal/modules/cjs/loader:1554:14)
    at Object.transformer (node_modules/tsx/dist/register.cjs:3:1104)
    at Module.load (node:internal/modules/cjs/loader:1289:32)`

  const pythonFrames: ChatStackTraceFrame[] = [
    { text: 'File "app/seed.py", line 27, in seed_users', name: 'seed_users', file: 'app/seed.py', line: 27 },
    { text: 'File "site-packages/sqlalchemy/orm/session.py", line 2262, in execute', internal: true }
  ]

  const props = { stack }

  const state = (wrapper: { find: (selector: string) => { attributes: (key: string) => string | undefined } }) => wrapper.find('[data-slot="root"]').attributes('data-state')
  const title = (wrapper: { find: (selector: string) => { text: () => string } }) => wrapper.find('[data-slot="trigger"] [data-slot="label"]').text()
  const frames = (wrapper: { findAll: (selector: string) => any[] }) => wrapper.findAll('[data-slot="frame"]')

  renderEach(ChatStackTrace, [
    // Props
    ['with stack', { props }],
    ['with defaultOpen false', { props: { ...props, defaultOpen: false } }],
    ['with only an error', { props: { stack: error } }],
    ['with only frames of the app', { props: { stack: `${error}\n    at main (server/utils/invoice.ts:51:9)` } }],
    ['with one internal frame', { props: { stack: `${error}\n    at Module.load (node:internal/modules/cjs/loader:1289:32)` } }],
    ['with message', { props: { ...props, message: 'The export stopped' } }],
    ['with frames', { props: { message: 'KeyError: \'email\'', frames: pythonFrames } }],
    ['with frameTo', { props: { ...props, frameTo: (frame: ChatStackTraceFrame) => `vscode://file/${frame.file}:${frame.line}` } }],
    ['with text', { props: { ...props, text: 'Failed to seed the database' } }],
    ['with suffix', { props: { ...props, suffix: '1.2s' } }],
    ['with labels', { props: { ...props, failedLabel: 'Erreur : {error}', frameLabel: '{file}:{line}:{column} ({name})', internalLabel: '{count} interne | {count} internes' } }],
    ['with icons', { props: { ...props, icon: 'i-lucide-terminal', frameIcon: 'i-lucide-file', internalIcon: 'i-lucide-package' } }],
    ['with chevron leading', { props: { ...props, chevron: 'leading' as const } }],
    ['without stack', { props: {} }],
    ['with class', { props: { ...props, class: 'max-w-sm' } }],
    ['with ui', { props: { ...props, ui: { wrapper: 'gap-3', message: 'text-sm', frames: 'gap-1', frame: 'ps-1', internal: 'ps-1', internalFrames: 'rounded-lg', internalBody: 'max-h-32', internalList: 'gap-2', internalFrame: 'text-dimmed' } } }]
  ])

  describe('title', () => {
    it('puts the first line of the error in the title', async () => {
      expect(title(await mountSuspended(ChatStackTrace, { props }))).toBe(`Threw ${error}`)
      expect(title(await mountSuspended(ChatStackTrace, { props: { stack: 'AssertionError: expected 2\n  received 1\n    at check (a.ts:1:1)' } }))).toBe('Threw AssertionError: expected 2')
    })

    it('fills failedLabel, and lets message and text replace what it shows', async () => {
      expect(title(await mountSuspended(ChatStackTrace, { props: { ...props, failedLabel: 'Error: {error}' } }))).toBe(`Error: ${error}`)
      expect(title(await mountSuspended(ChatStackTrace, { props: { ...props, message: 'The export stopped' } }))).toBe('Threw The export stopped')
      expect(title(await mountSuspended(ChatStackTrace, { props: { ...props, text: 'Failed to seed the database' } }))).toBe('Failed to seed the database')
    })

    it('is in the error color with the error icon, and the icon prop over it', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props })

      expect(wrapper.find('[data-slot="trigger"]').classes()).toContain('text-error')
      expect(iconName(wrapper, '[data-slot="trigger"] [data-slot="leadingIcon"]')).toBe('i-lucide-circle-x')
      expect(iconName(await mountSuspended(ChatStackTrace, { props: { ...props, icon: 'i-lucide-terminal' } }), '[data-slot="trigger"] [data-slot="leadingIcon"]')).toBe('i-lucide-terminal')
    })
  })

  describe('body', () => {
    it('repeats the whole error, every line of it', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: 'AssertionError: expected 2\n  received 1\n    at check (a.ts:1:1)' } })

      expect(wrapper.find('[data-slot="message"]').element.textContent).toBe('AssertionError: expected 2\n  received 1')
    })

    it('lists the frames of the app as lines, in order', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props })

      expect(frames(wrapper).map(frame => labelText(frame))).toEqual(['formatTotal', 'main'])
      expect(frames(wrapper).map(frame => frame.find('[data-slot="suffix"]').exists() ? frame.find('[data-slot="suffix"]').text() : undefined)).toEqual(['server/utils/invoice.ts:27', 'server/utils/invoice.ts:51'])
      expect(iconName(frames(wrapper)[0], '[data-slot="leadingIcon"]')).toBe('i-lucide-file-code')
    })

    it('leaves a frame as plain text when nothing gives it a target', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props })

      expect(frames(wrapper).map(frame => frame.find('[data-slot="trigger"]').element.tagName)).toEqual(['SPAN', 'SPAN'])
      expect(wrapper.find('[data-slot="wrapper"] a').exists()).toBe(false)
    })

    it('links the frames for which frameTo returns a target', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props: { ...props, frameTo: (frame: ChatStackTraceFrame) => frame.line === 27 ? `/files/${frame.file}#L${frame.line}` : undefined } })

      expect(frames(wrapper).map(frame => frame.find('[data-slot="trigger"]').element.tagName)).toEqual(['A', 'SPAN'])
      expect(frames(wrapper)[0].find('[data-slot="trigger"]').attributes('href')).toBe('/files/server/utils/invoice.ts#L27')
    })

    it('never asks frameTo about an internal frame', async () => {
      const asked: string[] = []

      await mountSuspended(ChatStackTrace, { props: { ...props, frameTo: (frame: ChatStackTraceFrame) => {
        asked.push(frame.text)

        return undefined
      } } })

      expect([...new Set(asked)]).toEqual(['at formatTotal (server/utils/invoice.ts:27:34)', 'at main (server/utils/invoice.ts:51:9)'])
    })

    it('lets the to of a frame win over frameTo', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props: { message: 'Error', frames: [{ text: 'at main (a.ts:1:1)', to: '/own' }], frameTo: () => '/other' } })

      expect(frames(wrapper)[0].find('[data-slot="trigger"]').attributes('href')).toBe('/own')
    })

    it('shows a frame with no function name as its place, and one it cannot read as its text', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: 'Error: x\n    at file:///app/server.mjs:12:7\n    Caused by: Error: y' } })

      expect(frames(wrapper).map(frame => labelText(frame))).toEqual(['server.mjs', 'Caused by: Error: y'])
      expect(frames(wrapper).map(frame => frame.find('[data-slot="suffix"]').exists() ? frame.find('[data-slot="suffix"]').text() : undefined)).toEqual(['file:///app/server.mjs:12', undefined])
      expect(wrapper.html()).not.toContain('undefined')
    })

    describe('where a frame is', () => {
      const long = 'file:///home/deploy/apps/storefront/.output/server/chunks/routes/api/checkout.post.mjs'
      const suffix = (wrapper: any) => frames(wrapper)[0]!.find('[data-slot="suffix"]')

      it('is in the suffix of the line, inside its label as in ChatTool', async () => {
        const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: `Error: x\n    at chargeTheCardAndSendTheReceipt (${long}:1412:9)` } })
        const frame = frames(wrapper)[0]!

        expect(labelText(frame)).toBe('chargeTheCardAndSendTheReceipt')
        expect(frame.find('[data-slot="label"]').classes()).toContain('truncate')
        expect(suffix(wrapper).text().endsWith('checkout.post.mjs:1412')).toBe(true)
        expect(suffix(wrapper).element.parentElement).toBe(frame.find('[data-slot="label"]').element)
      })

      it('is the file and line after the name, in the dimmed suffix of the line', async () => {
        const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: 'TypeError: x\n    at formatTotal (server/utils/invoice.ts:27:34)' } })
        const frame = frames(wrapper)[0]!

        expect(`${labelText(frame)} ${suffix(wrapper).text()}`).toBe('formatTotal server/utils/invoice.ts:27')
        expect([...suffix(wrapper).classes()].sort()).toEqual(['ms-1', 'text-dimmed'])
      })

      it('cuts a long path to its last parts, so the suffix has a size', async () => {
        const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: `Error: x\n    at charge (${long}:1412:9)` } })

        expect(suffix(wrapper).text()).toBe('.../chunks/routes/api/checkout.post.mjs:1412')
      })

      it('has the whole place as its title when the path was cut, to read on hover', async () => {
        const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: `Error: x\n    at charge (${long}:1412:9)` } })

        expect(suffix(wrapper).text()).toBe('.../chunks/routes/api/checkout.post.mjs:1412')
        expect(suffix(wrapper).attributes('title')).toBe(`${long}:1412`)
      })

      it('has no title when the path is shown whole', async () => {
        const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: 'Error: x\n    at main (src/main.ts:3:14)\n    at file:///app/server.mjs:12:7\n    Caused by: Error: y' } })

        expect(frames(wrapper).slice(0, 2).map(frame => frame.find('[data-slot="suffix"]').text())).toEqual(['src/main.ts:3', 'file:///app/server.mjs:12'])
        expect(frames(wrapper).slice(0, 2).map(frame => frame.find('[data-slot="suffix"]').attributes('title'))).toEqual([undefined, undefined])
        expect(wrapper.find('[data-slot="frames"]').html()).not.toContain('title=')
      })

      it('writes the title in the form of frameSuffixLabel, and as the file alone for a frame with no line', async () => {
        const one = await mountSuspended(ChatStackTrace, { props: { stack: `Error: x\n    at charge (${long}:1412:9)`, frameSuffixLabel: '{file} ({line}, {column})' } })
        const two = await mountSuspended(ChatStackTrace, { props: { frames: [{ text: 'in charge', name: 'charge', file: long }] } })

        expect(suffix(one).attributes('title')).toBe(`${long} (1412, 9)`)
        expect(suffix(two).text()).toBe('.../chunks/routes/api/checkout.post.mjs')
        expect(suffix(two).attributes('title')).toBe(long)
      })

      it('gives frameTo the whole path all the same', async () => {
        const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: `Error: x\n    at charge (${long}:1412:9)`, frameTo: (frame: { file?: string, line?: number }) => `vscode://file/${frame.file}:${frame.line}` } })

        expect(frames(wrapper)[0]!.find('a').attributes('href')).toBe(`vscode://file/${long}:1412`)
      })

      it('takes its form from frameSuffixLabel, with the column', async () => {
        const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: 'Error: x\n    at main (src/main.ts:3:14)', frameSuffixLabel: '{file} ({line}, {column})' } })

        expect(suffix(wrapper).text()).toBe('src/main.ts (3, 14)')
      })

      it('is the file alone for a frame given with no line', async () => {
        const wrapper = await mountSuspended(ChatStackTrace, { props: { frames: [{ text: 'in main', name: 'main', file: 'src/main.ts' }] } })

        expect(suffix(wrapper).text()).toBe('src/main.ts')
      })

      it('has no suffix for a frame that could not be read', async () => {
        const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: 'Error: x\n    at main (a.ts:1:1)\n    Caused by: Error: y' } })

        expect(frames(wrapper)[1]!.find('[data-slot="suffix"]').exists()).toBe(false)
      })

      it('names a frame with no function by its file, also for a Windows path', async () => {
        const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: 'Error: x\n    at C:\\app\\src\\server.ts:12:7' } })

        expect(labelText(frames(wrapper)[0]!)).toBe('server.ts')
        expect(suffix(wrapper).text()).toBe('C:\\app\\src\\server.ts:12')
      })
    })

    it('folds the frames of the runtime in with the internal ones, and does not ask frameTo for them', async () => {
      const asked: string[] = []
      const stack = 'Error: x\n    at main (src/main.ts:1:1)\n    at Array.map (<anonymous>)\n    at async Promise.all (index 0)\n    at tick (internal/process/task_queues.js:93:5)'
      const frameTo = (frame: { text: string }) => void asked.push(frame.text)
      const wrapper = await mountSuspended(ChatStackTrace, { props: { stack, frameTo } })

      expect(frames(wrapper).map(frame => labelText(frame))).toEqual(['main'])
      expect(frames(wrapper).map(frame => frame.find('[data-slot="suffix"]').exists() ? frame.find('[data-slot="suffix"]').text() : undefined)).toEqual(['src/main.ts:1'])
      expect(wrapper.find('[data-slot="internal"] [data-slot="label"]').text()).toBe('3 frames outside the app')
      expect(wrapper.findAll('[data-slot="internalFrame"]').map(frame => frame.text())).toEqual(['at Array.map (<anonymous>)', 'at async Promise.all (index 0)', 'at tick (internal/process/task_queues.js:93:5)'])
      expect(asked).toEqual(['at main (src/main.ts:1:1)'])
    })

    it('folds the internal frames into one closed line that counts them', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props })
      const internal = wrapper.find('[data-slot="internal"]')

      expect(labelText(internal)).toBe('3 frames outside the app')
      expect(internal.attributes('data-state')).toBe('closed')
      expect(iconName(internal, '[data-slot="leadingIcon"]')).toBe('i-lucide-layers')
      expect(internal.findAll('[data-slot="internalFrame"]').map(frame => frame.text())).toEqual([
        'at Module._compile (node:internal/modules/cjs/loader:1554:14)',
        'at Object.transformer (node_modules/tsx/dist/register.cjs:3:1104)',
        'at Module.load (node:internal/modules/cjs/loader:1289:32)'
      ])
    })

    it('opens the internal frames without touching the root line', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props })

      await wrapper.find('[data-slot="internal"] [data-slot="trigger"]').trigger('click')

      expect(wrapper.find('[data-slot="internal"]').attributes('data-state')).toBe('open')
      expect(state(wrapper)).toBe('open')
      expect(wrapper.emitted('update:open')).toBeUndefined()
    })

    it('counts one internal frame in the singular', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: `${error}\n    at Module.load (node:internal/modules/cjs/loader:1289:32)` } })

      expect(wrapper.find('[data-slot="internal"] [data-slot="label"]').text()).toBe('1 frame outside the app')
      expect(frames(wrapper).length).toBe(0)
    })

    it('has no internal line when every frame is of the app', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: `${error}\n    at main (server/utils/invoice.ts:51:9)` } })

      expect(wrapper.find('[data-slot="internal"]').exists()).toBe(false)
    })

    it('opens onto the error alone when the stack has no frames', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: error } })

      expect(wrapper.find('[data-slot="trigger"]').element.tagName).toBe('BUTTON')
      expect(wrapper.find('[data-slot="message"]').text()).toBe(error)
      expect(wrapper.find('[data-slot="frames"]').exists()).toBe(false)
    })

    it('takes frames in place of the parsed ones, with their internal flag', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props: { stack, message: 'KeyError: \'email\'', frames: pythonFrames } })

      expect(frames(wrapper).map(frame => labelText(frame))).toEqual(['seed_users'])
      expect(frames(wrapper).map(frame => frame.find('[data-slot="suffix"]').exists() ? frame.find('[data-slot="suffix"]').text() : undefined)).toEqual(['app/seed.py:27'])
      expect(wrapper.findAll('[data-slot="internalFrame"]').map(frame => frame.text())).toEqual([pythonFrames[1]!.text])
    })

    it('is plain text and does not expand with nothing to show', async () => {
      const wrapper = await mountSuspended(ChatStackTrace)

      expect(wrapper.find('[data-slot="trigger"]').element.tagName).toBe('SPAN')
      expect(title(wrapper)).toBe('Threw')
    })
  })

  describe('internal frames block', () => {
    function size(el: Element, { scrollHeight = 100, clientHeight = 100, scrollWidth = 300, clientWidth = 300 }) {
      Object.defineProperty(el, 'scrollHeight', { configurable: true, get: () => scrollHeight })
      Object.defineProperty(el, 'clientHeight', { configurable: true, get: () => clientHeight })
      Object.defineProperty(el, 'scrollWidth', { configurable: true, get: () => scrollWidth })
      Object.defineProperty(el, 'clientWidth', { configurable: true, get: () => clientWidth })
    }

    it('is not a tab stop while it fits', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props })
      const body = wrapper.find('[data-slot="internalBody"]')

      expect(body.attributes('tabindex')).toBeUndefined()
      expect(body.attributes('role')).toBeUndefined()
    })

    it('is a named region and a tab stop once a long frame makes it scroll', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props })
      const body = wrapper.find('[data-slot="internalBody"]')

      size(body.element, { scrollWidth: 900 })
      await wrapper.setProps({ stack: `${stack}\n    at next (node_modules/next/dist/server/a-very-long-path-that-does-not-fit.js:1:1)` })
      await wrapper.vm.$nextTick()

      expect(body.attributes('tabindex')).toBe('0')
      expect(body.attributes('role')).toBe('region')
      expect(body.attributes('aria-label')).toBe('Frames outside the app')
    })

    it('keeps the list a list inside the region', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props })

      expect(wrapper.find('[data-slot="internalBody"] > ol').exists()).toBe(true)
      expect(wrapper.find('[data-slot="internalBody"]').attributes('dir')).toBe('ltr')
    })
  })

  describe('open state', () => {
    it('starts open, and closed with defaultOpen false', async () => {
      expect(state(await mountSuspended(ChatStackTrace, { props }))).toBe('open')
      expect(state(await mountSuspended(ChatStackTrace, { props: { ...props, defaultOpen: false } }))).toBe('closed')
    })

    it('emits update:open when the reader toggles it', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props })

      await wrapper.find('[data-slot="trigger"]').trigger('click')

      expect(state(wrapper)).toBe('closed')
      expect(wrapper.emitted('update:open')).toEqual([[false]])
    })

    it('follows a controlled open', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props: { ...props, open: false } })

      expect(state(wrapper)).toBe('closed')

      await wrapper.setProps({ open: true })

      expect(state(wrapper)).toBe('open')
    })

    it('disables the trigger', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props: { ...props, disabled: true } })

      expect(wrapper.find('[data-slot="trigger"]').attributes('disabled')).toBeDefined()
    })

    it('unmounts the closed body with unmountOnHide', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props: { ...props, defaultOpen: false, unmountOnHide: true } })

      expect(wrapper.find('[data-slot="message"]').exists()).toBe(false)
    })
  })

  it('has no live region of its own', async () => {
    const wrapper = await mountSuspended(ChatStackTrace, { props })

    expect(wrapper.find('[aria-live], [role="status"], [role="alert"], [role="log"]').exists()).toBe(false)
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(ChatStackTrace, { props: { ...props, frameTo: (frame: ChatStackTraceFrame) => `/files/${frame.file}` } })

    await wrapper.find('[data-slot="internal"] [data-slot="trigger"]').trigger('click')

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  describe('more frames than are read', () => {
    const stackOf = (count: number) => `Error: too deep\n${Array.from({ length: count }, (_, index) => `    at step${index} (src/steps.ts:${index + 1}:3)`).join('\n')}`
    const more = (wrapper: any) => wrapper.findAll('[data-slot="more"]')

    it('has no last line when every frame is read', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: stackOf(1000) } })

      expect(wrapper.findAll('[data-slot="frame"]').length).toBe(1000)
      expect(more(wrapper).length).toBe(0)
    })

    it('ends the list with one plain line that counts the frames left out', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: stackOf(1250) } })
      const lines = wrapper.find('[data-slot="frames"]').element.children

      expect(wrapper.findAll('[data-slot="frame"]').length).toBe(1000)
      expect(more(wrapper).length).toBe(1)
      expect(more(wrapper)[0].text()).toBe('and 250 more frames')
      expect(lines[lines.length - 1]).toBe(more(wrapper)[0].element)
      expect(more(wrapper)[0].find('button').exists()).toBe(false)
      expect(more(wrapper)[0].find('a').exists()).toBe(false)
    })

    it('uses the singular form for one frame', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: stackOf(1001) } })

      expect(more(wrapper)[0].text()).toBe('and 1 more frame')
    })

    it('comes after the line of framework frames', async () => {
      const stack = `${stackOf(999)}\n    at run (node_modules/lib/index.js:1:1)\n    at late (src/late.ts:1:1)`
      const wrapper = await mountSuspended(ChatStackTrace, { props: { stack } })
      const lines = [...wrapper.find('[data-slot="frames"]').element.children]

      expect(lines.at(-2)!.getAttribute('data-slot')).toBe('internal')
      expect(lines.at(-1)!.getAttribute('data-slot')).toBe('more')
      expect(more(wrapper)[0].text()).toBe('and 1 more frame')
    })

    it('takes its text from moreLabel', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: stackOf(1003), moreLabel: '{count} weiterer | {count} weitere' } })

      expect(more(wrapper)[0].text()).toBe('3 weitere')
    })

    it('takes its class from ui.more', async () => {
      const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: stackOf(1001), ui: { more: 'italic' } } })

      expect(more(wrapper)[0].classes()).toContain('italic')
    })

    it('shows every frame given through frames, with no last line', async () => {
      const frames = Array.from({ length: 1200 }, (_, index) => ({ text: `at step${index}` }))
      const wrapper = await mountSuspended(ChatStackTrace, { props: { stack: stackOf(1250), frames } })

      expect(wrapper.findAll('[data-slot="frame"]').length).toBe(1200)
      expect(more(wrapper).length).toBe(0)
    })
  })

  describeForwarding(ChatStackTrace, { props: { ...props, suffix: 'seed.ts', defaultOpen: true }, rows: { frameLine: '[data-slot="frame"]' } })

  it('keeps ui.frameSuffix on the place of a frame, over the suffix of ui.frameLine', async () => {
    const wrapper = await mountSuspended(ChatStackTrace, { props: { ...props, defaultOpen: true, ui: { frameSuffix: 'own-suffix', frameLine: { suffix: 'row-suffix' } } } })
    const suffix = wrapper.find('[data-slot="frame"] [data-slot="suffix"]')

    expect(suffix.classes()).toEqual(expect.arrayContaining(['own-suffix', 'row-suffix']))
  })
})
