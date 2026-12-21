import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import type { Component } from 'vue'

// Loaded by pattern: the playground files are typed by the playground's own app, not by this one
const modules = import.meta.glob<{ default: Component }>('../playground/app/pages/chat-*.vue')
const ExampleBlock = Object.values(import.meta.glob<{ default: Component }>('../playground/app/components/ExampleBlock.vue', { eager: true }))[0]!.default
const names = readdirSync(resolve(process.cwd(), 'playground/app/pages')).filter(name => name.startsWith('chat-'))

describe('the Replay of a playground example', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  const mount = async (name: string, attachTo?: HTMLElement) => {
    const page = (await modules[`../playground/app/pages/${name}`]!()).default
    const wrapper = await mountSuspended(page, { attachTo, global: { components: { ExampleBlock } } })
    const blocks = () => wrapper.findAllComponents(ExampleBlock)
    const control = (index: number, label: string) => blocks()[index]!.findAll('button').find(button => button.text() === label)
    const replay = (index: number) => control(index, 'Replay')
    const reset = (index: number) => control(index, 'Reset')
    // The first button of the example itself, past the line that opens: it answers, skips or asks again
    const answer = (index: number) => blocks()[index]!.findAll('button').find(button => !['Replay', 'Reset', 'Code'].includes(button.text()) && button.attributes('role') === undefined && button.attributes('data-slot') !== 'trigger')

    return { wrapper, blocks, replay, reset, answer }
  }

  it.each(names)('%s: a Replay restarts its own example and leaves the others as they are', async (name) => {
    const { blocks, replay } = await mount(name)
    const count = blocks().length
    const replayed = Array.from({ length: count }, (_, index) => index).filter(index => replay(index))

    for (const index of replayed) {
      const page = await mount(name)

      // Lines open and close on their own for a moment after the page is mounted, with real timers
      await new Promise(resolve => setTimeout(resolve, 800))

      const before = page.blocks().map(block => block.html())

      vi.useFakeTimers()
      await page.replay(index)!.trigger('click')
      await vi.advanceTimersByTimeAsync(1000)

      const after = page.blocks().map(block => block.html())

      expect(after[index]).not.toBe(before[index])
      expect(after.filter((html, position) => position !== index && html !== before[position])).toEqual([])
      // Replay is disabled while its example plays, and comes back when it ends
      expect(page.replay(index)!.attributes('disabled')).toBe('')

      await vi.advanceTimersByTimeAsync(20000)

      expect(page.replay(index)!.attributes('disabled')).toBeUndefined()

      page.wrapper.unmount()
      vi.useRealTimers()
    }
  }, 30000)

  it.each([['chat-confirmation.vue', 5], ['chat-questionnaire.vue', 8]] as const)('%s: a Reset puts its own example back and leaves the others as they are', async (name, count) => {
    const { blocks, reset } = await mount(name)
    const resettable = blocks().map((_, index) => index).filter(index => reset(index))

    expect(resettable).toHaveLength(count)

    for (const index of resettable) {
      const page = await mount(name, document.body)

      await new Promise(resolve => setTimeout(resolve, 800))

      const pristine = page.blocks().map(block => block.html())

      expect(page.reset(index)!.attributes('disabled')).toBe('')

      await page.answer(index)!.trigger('click')
      await new Promise(resolve => setTimeout(resolve, 50))

      const answered = page.blocks().map(block => block.html())

      expect(answered[index]).not.toBe(pristine[index])
      expect(page.reset(index)!.attributes('disabled')).toBeUndefined()

      await page.reset(index)!.trigger('click')
      await new Promise(resolve => setTimeout(resolve, 50))

      const after = page.blocks().map(block => block.html())

      expect(after[index]).not.toBe(answered[index])
      expect(page.reset(index)!.attributes('disabled')).toBe('')

      // Reset has disabled itself, so focus is on a control of the example and not lost to the page
      const focused = document.activeElement as HTMLElement

      expect(page.blocks()[index]!.element.contains(focused)).toBe(true)

      // In the component that was reset, when it has a control: not in a line above it in the example
      const asked = page.blocks()[index]!.find('[data-slot="root"][role="group"]')

      if (asked.exists() && asked.find('button:not([disabled]), input:not([disabled])').exists()) expect(asked.element.contains(focused)).toBe(true)
      expect(focused.closest('button')?.textContent?.trim() ?? '').not.toMatch(/^(Replay|Reset|Code)$/)
      expect(after.filter((html, position) => position !== index && html !== answered[position])).toEqual([])
      expect(answered.filter((html, position) => position !== index && html !== pristine[position])).toEqual([])

      page.wrapper.unmount()
    }
  }, 60000)

  it('puts focus on the trigger of the card after Reset, past the line above it in the example', async () => {
    const page = await mount('chat-confirmation.vue', document.body)
    const example = () => page.blocks()[2]!

    await new Promise(resolve => setTimeout(resolve, 800))

    // The line above the card opens, so it is the first control of the example
    expect(example().find('button').text()).toContain('Thought')

    await page.answer(2)!.trigger('click')
    await new Promise(resolve => setTimeout(resolve, 50))
    await page.reset(2)!.trigger('click')
    await new Promise(resolve => setTimeout(resolve, 50))

    const card = example().find('[data-slot="root"][role="group"]')

    expect(document.activeElement).toBe(card.find('[data-slot="trigger"]').element)
    expect(card.find('[data-slot="trigger"]').element.tagName).toBe('BUTTON')

    page.wrapper.unmount()
  })

  it('enables Reset as soon as an answer is chosen, before it is sent, and Reset clears it', async () => {
    const { blocks, reset } = await mount('chat-questionnaire.vue')
    const radios = () => blocks()[2]!.findAll('[role="radio"]')

    expect(reset(2)!.attributes('disabled')).toBe('')

    await radios()[1]!.trigger('click')

    expect(radios()[1]!.attributes('aria-checked')).toBe('true')
    expect(reset(2)!.attributes('disabled')).toBeUndefined()

    await reset(2)!.trigger('click')

    // The radios of the first question and of the third, which is in the page and hidden
    expect(radios().map(radio => radio.attributes('aria-checked'))).toEqual(['false', 'false', 'false', 'false', 'false', 'false'])
    expect(reset(2)!.attributes('disabled')).toBe('')
  })

  it('goes back to the first question with no required message when Reset follows a Submit that lacked an answer', async () => {
    const { blocks, reset } = await mount('chat-questionnaire.vue')
    const example = () => blocks()[2]!
    const button = (label: string) => example().findAll('button').find(item => item.text() === label)!
    const wait = () => new Promise(resolve => setTimeout(resolve, 50))

    // The second question is optional, the third is not
    await example().findAll('[role="radio"]')[1]!.trigger('click')
    await button('Next').trigger('click')
    await wait()
    await button('Next').trigger('click')
    await wait()
    await button('Plan the release').trigger('click')
    await wait()

    expect(example().find('[data-slot="progress"]').text()).toBe('Question 3 of 3')
    expect(example().find('[data-slot="error"]').exists()).toBe(true)

    await reset(2)!.trigger('click')
    await wait()

    expect(example().find('[data-slot="progress"]').text()).toBe('Question 1 of 3')
    expect(example().find('[data-slot="error"]').exists()).toBe(false)
    expect(example().html()).not.toContain('border-error')

    // The message does not come back with the third question
    await example().findAll('[role="radio"]')[0]!.trigger('click')
    await button('Next').trigger('click')
    await wait()
    await button('Next').trigger('click')
    await wait()

    expect(example().find('[data-slot="progress"]').text()).toBe('Question 3 of 3')
    expect(example().find('[data-slot="error"]').exists()).toBe(false)
  })

  it('clears the free text typed in a Questionnaire example on Reset', async () => {
    const { blocks, reset } = await mount('chat-questionnaire.vue')
    const input = () => blocks()[2]!.find('input[placeholder="Name the change"]')

    await input().setValue('abc')

    expect(reset(2)!.attributes('disabled')).toBeUndefined()

    await reset(2)!.trigger('click')
    await new Promise(resolve => setTimeout(resolve, 50))

    expect((input().element as HTMLInputElement).value).toBe('')
    expect(reset(2)!.attributes('disabled')).toBe('')
  })

  it('prints nothing under a Questionnaire example before it is sent, and then the sent JSON on one line', async () => {
    const { blocks, answer } = await mount('chat-questionnaire.vue')

    const printed = () => [blocks()[3]!, blocks()[5]!].map(block => block.find('pre'))

    expect(printed().map(pre => pre.exists())).toEqual([false, false])
    // Skip shows in one example only
    expect(blocks().filter(block => block.findAll('button').some(button => button.text() === 'Skip'))).toHaveLength(1)

    // The first option of the buttons example, and Skip in the one example that has it
    await answer(3)!.trigger('click')
    await blocks()[5]!.findAll('button').find(button => button.text() === 'Skip')!.trigger('click')

    expect(printed().map(pre => pre.text())).toEqual(['{"answers":{"day":"today"}}', '{"dismissed":true}'])
  })

  it('shows the passing run as soon as Every test passes is switched on, with no Replay, and leaves the other examples', async () => {
    const { blocks } = await mount('chat-test-results.vue')

    await new Promise(resolve => setTimeout(resolve, 800))

    const before = blocks().map(block => block.html())

    expect(blocks()[0]!.text()).toContain('1 failed')

    await blocks()[0]!.find('[role="switch"]').trigger('click')
    await new Promise(resolve => setTimeout(resolve, 50))

    const after = blocks().map(block => block.html())

    expect(blocks()[0]!.text()).not.toContain('failed')
    expect(after.slice(1)).toEqual(before.slice(1))

    await blocks()[0]!.find('[role="switch"]').trigger('click')
    await new Promise(resolve => setTimeout(resolve, 50))

    expect(blocks()[0]!.text()).toContain('1 failed')
  })

  it('puts Reset next to Replay in the same style, and gives neither to an example that has no handler', async () => {
    const { blocks, replay, reset } = await mount('chat-confirmation.vue')
    const indexes = blocks().map((_, index) => index)

    expect(indexes.filter(index => replay(index) && reset(index))).toEqual([])
    expect(indexes.filter(index => !replay(index) && !reset(index))).toHaveLength(4)
    expect(reset(2)!.classes().filter(name => !name.startsWith('disabled:')).sort()).toEqual(replay(0)!.classes().filter(name => !name.startsWith('disabled:')).sort())
    expect(reset(2)!.element.parentElement!.className).toBe(replay(0)!.element.parentElement!.className)
  })

  it('shows the keys A, B and C on the Questionnaire example that waits, and a letter chooses its option', async () => {
    const { blocks } = await mount('chat-questionnaire.vue')
    const example = blocks()[2]!
    const shown = example.findAll('[data-slot="question"]').find(question => question.attributes('hidden') === undefined)!

    expect(shown.findAll('[data-slot="shortcut"]').map(badge => badge.text())).toEqual(['A', 'B', 'C'])
    // The first example starts answered, and a locked form has no keys: its badges show while it replays
    expect(blocks()[0]!.findAll('[data-slot="shortcut"]')).toHaveLength(0)

    await example.find('[data-slot="root"]').trigger('keydown', { key: 'b' })

    expect(example.findAll('[role="radio"]').map(radio => radio.attributes('aria-checked'))).toEqual(['false', 'true', 'false', 'false', 'false', 'false'])
  })

  it('stops the scripted answers of a Questionnaire replay once the reader acts, and gives Replay back', async () => {
    const { blocks, replay } = await mount('chat-questionnaire.vue')
    const example = () => blocks()[0]!
    const checked = () => example().findAll('[role="radio"]').slice(0, 3).map(radio => radio.attributes('aria-checked'))

    vi.useFakeTimers()
    await replay(0)!.trigger('click')
    // The three questions have streamed in and the script has not answered yet
    await vi.advanceTimersByTimeAsync(2200)

    expect(example().find('[data-slot="progress"]').text()).toBe('Question 1 of 3')
    expect(replay(0)!.attributes('disabled')).toBe('')

    await example().findAll('[role="radio"]')[0]!.trigger('click')

    expect(checked()).toEqual(['true', 'false', 'false'])
    expect(replay(0)!.attributes('disabled')).toBeUndefined()

    // The script would have chosen the second option, gone on and sent
    await vi.advanceTimersByTimeAsync(20000)

    expect(checked()).toEqual(['true', 'false', 'false'])
    expect(example().find('[data-slot="progress"]').text()).toBe('Question 1 of 3')
    expect(example().find('[data-slot="status"]').exists()).toBe(false)
  })

  it('lets the script of a Questionnaire replay answer and send when the reader does nothing', async () => {
    const { blocks, replay } = await mount('chat-questionnaire.vue')

    vi.useFakeTimers()
    await replay(0)!.trigger('click')
    await vi.advanceTimersByTimeAsync(4800)

    // The script went on to the second question through v-model:item
    expect(blocks()[0]!.find('[data-slot="progress"]').text()).toBe('Question 2 of 3')

    await vi.advanceTimersByTimeAsync(20000)

    expect(blocks()[0]!.find('[data-slot="status"]').text()).toBe('Answered')
    expect(blocks()[0]!.findAll('[role="radio"]').map(radio => radio.attributes('aria-checked'))).toEqual(['false', 'true', 'false', 'false', 'true', 'false'])
  })

  it('shows the required message, v-model:item and the shortcut styles in the Questionnaire examples', async () => {
    const { blocks } = await mount('chat-questionnaire.vue')
    const button = (index: number, label: string) => blocks()[index]!.findAll('button').find(item => item.text() === label)!
    const wait = () => new Promise(resolve => setTimeout(resolve, 50))

    await button(4, 'Set the version').trigger('click')
    await wait()

    expect(blocks()[4]!.find('[data-slot="error"]').text()).toBe('Pick a kind of release or type a number first.')

    expect(blocks()[6]!.find('[role="status"]').text()).toBe('Showing: Branch')

    await blocks()[6]!.findAll('[role="radio"]')[0]!.trigger('click')
    await button(6, 'Next').trigger('click')
    await wait()

    expect(blocks()[6]!.find('[role="status"]').text()).toBe('Showing: Checks')
    expect(blocks()[6]!.find('[data-slot="progress"]').text()).toBe('Question 2 of 3')

    expect(blocks()[7]!.findAll('[data-slot="shortcut"]').map(badge => badge.text())).toEqual(['A', 'B', 'C'])
  })

  it('shows a running tool call of the subagent as a plain line with a spinner, and a finished one with the check', async () => {
    const { blocks, replay } = await mount('chat-subagent.vue')

    vi.useFakeTimers()
    await replay(0)!.trigger('click')
    await vi.advanceTimersByTimeAsync(1500)

    const rows = () => blocks()[0]!.findAll('[data-slot="items"] > [data-slot="root"]')
    const row = (index: number) => ({
      text: rows()[index]!.find('[data-slot="label"]').text(),
      tag: rows()[index]!.find('[data-slot="trigger"]').element.tagName,
      icon: rows()[index]!.find('[data-slot="leadingIcon"]').classes().filter(name => name.includes('lucide') || name === 'animate-spin')
    })

    expect(rows()).toHaveLength(2)
    expect(row(0)).toEqual({ text: 'Ran grep -rn sendDigest server', tag: 'BUTTON', icon: ['i-lucide:circle-check'] })
    expect(row(1)).toEqual({ text: 'Running sed -n 19,21p server/tasks/digest.ts', tag: 'SPAN', icon: ['i-lucide:loader-circle', 'animate-spin'] })

    await vi.advanceTimersByTimeAsync(5000)

    expect(rows().map((_, index) => row(index).icon)).toEqual([['i-lucide:circle-check'], ['i-lucide:circle-check'], ['i-lucide:circle-check']])
  })

  it('shows an answered Confirmation as a plain line with the terminal icon and no chevron, then the reply', async () => {
    const { blocks, answer } = await mount('chat-confirmation.vue')
    const confirmations = (index: number) => blocks()[index]!.findAll('[data-slot="root"]').filter(root => root.find('[data-slot="trigger"]').exists() && !root.find('[data-slot="root"]').exists())

    // The static example: running, run and denied
    const lines = confirmations(7)

    expect(lines.map(line => line.find('[data-slot="label"]').text())).toEqual(['Running dropdb staging_copy', 'Ran dropdb staging_copy', 'Denied dropdb staging_copy'])
    expect(lines.map(line => line.find('[data-slot="trigger"]').element.tagName)).toEqual(['SPAN', 'SPAN', 'SPAN'])
    expect(lines.map(line => line.find('[data-slot="leadingIcon"]').classes().filter(name => name.includes('lucide')))).toEqual([['i-lucide:terminal'], ['i-lucide:terminal'], ['i-lucide:terminal']])
    expect(blocks()[7]!.findAll('[data-slot="trailingIcon"], [data-slot="chevronIcon"]')).toHaveLength(0)
    expect(blocks()[7]!.findAll('button')).toHaveLength(0)

    // The example that waits: Approve is the first button, as in the approval flow of ChatTool
    expect(blocks()[2]!.text()).toContain('Run dropdb staging_copy?')
    expect(blocks()[2]!.text()).not.toContain('is still there')

    expect(answer(2)!.text()).toBe('Approve')

    await blocks()[2]!.findAll('button').find(button => button.text() === 'Deny')!.trigger('click')

    expect(blocks()[2]!.text()).toContain('Denied dropdb staging_copy')
    expect(blocks()[2]!.text()).toContain('Understood. The staging_copy database is still there.')
  })

  it('shows two source addresses that differ only by a trailing slash as one source', async () => {
    const { blocks } = await mount('chat-sources.vue')
    const example = blocks().find(block => block.find('h2').text().includes('trailing slash'))!

    expect(example.find('[data-slot="trigger"] [data-slot="label"]').text()).toBe('Used 1 source')
    expect(example.findAll('a').map(link => link.attributes('href'))).toEqual(['https://ui.nuxt.com'])
    expect(example.find('a [data-slot="label"]').text()).toBe('Nuxt UIui.nuxt.com')
    expect(example.find('a [data-slot="suffix"]').text()).toBe('ui.nuxt.com')
  })

  it.each(['chat-terminal.vue', 'chat-test-results.vue', 'chat-stack-trace.vue'])('%s: its last example is one card, with inline lines in it', async (name) => {
    const { blocks } = await mount(name)
    const cards = blocks().map(block => block.findAll('[data-variant="card"]').length)

    expect(cards.at(-1)).toBe(1)
    expect(cards.slice(0, -1).every(count => count === 0)).toBe(true)
    expect(blocks().at(-1)!.find('[data-variant="card"]').classes()).toContain('ring')
  })

  it('has a Stack Trace frame whose path is cut after .../, with the whole place in its title', async () => {
    const { blocks } = await mount('chat-stack-trace.vue')
    const example = blocks().find(block => block.find('h2').text().includes('shortened'))!
    const suffixes = example.findAll('[data-slot="suffix"]')

    expect(suffixes.map(suffix => suffix.text())).toEqual(['.../server/utils/invoices/formatTotal.ts:42', 'scripts/export-invoices.ts:18'])
    expect(suffixes.map(suffix => suffix.attributes('title'))).toEqual(['packages/billing/server/utils/invoices/formatTotal.ts:42', undefined])
  })

  it('is a small outline button under the content, only in an example that has a handler', async () => {
    const { blocks, replay } = await mount('chat-terminal.vue')
    const withReplay = blocks().filter((_, index) => replay(index))

    expect(withReplay).toHaveLength(2)
    expect(blocks().length).toBeGreaterThan(2)
    expect(replay(0)!.classes()).toEqual(expect.arrayContaining(['ring', 'ring-accented', 'text-xs']))
    expect(replay(0)!.element.parentElement!.previousElementSibling).not.toBeNull()
  })

  // One timing for the reply on every page: it is not there while the first example plays, and it is there, whole, when the example ends
  it.each(names.filter(name => !['chat-questionnaire.vue', 'chat-trace.vue'].includes(name)))('%s: the reply of the first example shows, whole, at the moment its Replay ends', async (name) => {
    const page = await mount(name)
    const reply = () => page.blocks()[0]!.find('[data-role="assistant"]')

    await new Promise(resolve => setTimeout(resolve, 800))

    expect(reply().exists()).toBe(true)

    const whole = reply().text()
    const seen = new Set<string>()

    vi.useFakeTimers()
    await page.replay(0)!.trigger('click')

    for (let elapsed = 0; elapsed < 20000; elapsed += 250) {
      const playing = page.replay(0)!.attributes('disabled') !== undefined

      seen.add(`${playing ? 'playing' : 'ended'}: ${reply().exists() ? (reply().text() === whole ? 'whole reply' : 'part of the reply') : 'no reply'}`)
      await vi.advanceTimersByTimeAsync(250)
    }

    expect([...seen].sort()).toEqual(['ended: whole reply', 'playing: no reply'])

    page.wrapper.unmount()
  }, 30000)

  // Error text and terminal output are code: at the 384px of the other pages a line of it wraps in the middle
  it.each(['chat-terminal.vue', 'chat-test-results.vue'])('%s: every example is 576px wide at most, max-w-xl', async (name) => {
    const { blocks, wrapper } = await mount(name)
    const widths = blocks().map(block => block.find('[class*="max-w-"]').classes().filter(item => item.startsWith('max-w-')))

    expect(widths).toEqual(blocks().map(() => ['max-w-xl']))

    wrapper.unmount()
  })

  // As in "With approval flow" of the ChatTool docs, where the command is a `pre` in the default slot, which is what makes it monospace
  it('shows the command of a Confirmation in a pre in the card body, in the playground and in the README', async () => {
    const { blocks, wrapper } = await mount('chat-confirmation.vue')
    const example = blocks().find(block => block.find('h2').text().includes('the command as a detail'))!
    const detail = example.find('[data-slot="body"] pre')

    expect(detail.exists()).toBe(true)
    expect(detail.text()).toBe('$ dropdb staging_copy')
    expect(example.find('[data-slot="body"]').element.children).toHaveLength(1)

    const readme = readFileSync(resolve(process.cwd(), 'README.md'), 'utf8')

    expect(readme).toContain('<pre>$ dropdb staging_copy</pre>')
    expect(readme).not.toContain('<span>$ dropdb staging_copy</span>')

    wrapper.unmount()
  })

  it('sets the color scheme on html, as Nuxt UI does, so the page scrollbar follows dark mode', () => {
    const css = readFileSync(resolve(process.cwd(), 'playground/app/assets/css/main.css'), 'utf8')

    expect(css.replace(/\s+/g, ' ')).toContain('@layer base { html { @apply scheme-light dark:scheme-dark; } }')
  })

  it('switches the color mode with the button of Nuxt UI, and has no button of its own for it', () => {
    const app = readFileSync(resolve(process.cwd(), 'playground/app/app.vue'), 'utf8')

    expect(app).toContain('<UColorModeButton />')
    expect(app).not.toMatch(/<(UButton|button)\b/)
    expect(app).not.toMatch(/useColorMode|ClientOnly/)
  })

  it('has examples that replay on every page that streams', async () => {
    const counts: Record<string, number> = {}

    for (const name of names) {
      const { blocks, replay, wrapper } = await mount(name)

      counts[name] = blocks().filter((_, index) => replay(index)).length
      wrapper.unmount()
    }

    expect(counts).toEqual({
      'chat-chain-of-thought.vue': 1,
      'chat-confirmation.vue': 2,
      'chat-plan.vue': 1,
      'chat-questionnaire.vue': 2,
      'chat-queue.vue': 1,
      'chat-sources.vue': 1,
      'chat-stack-trace.vue': 1,
      'chat-subagent.vue': 1,
      'chat-task.vue': 1,
      'chat-terminal.vue': 2,
      'chat-test-results.vue': 1,
      'chat-trace.vue': 0
    })
  }, 30000)
})
