import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { getToolName, isToolUIPart } from 'ai'
import type { DeepPartial, ToolUIPart, UIMessage } from 'ai'
import { isToolStreaming } from '@nuxt/ui/utils/ai'
import { labelText } from './component-render'
import ChatConfirmation from '../src/runtime/components/ChatConfirmation.vue'
import type { ChatQuestionnaireQuestion } from '../src/runtime/components/ChatQuestionnaire.vue'
import ChatChainOfThought from '../src/runtime/components/ChatChainOfThought.vue'
import type { ChatChainOfThoughtStep } from '../src/runtime/components/ChatChainOfThought.vue'
import ChatSources from '../src/runtime/components/ChatSources.vue'
import type { ChatSource } from '../src/runtime/components/ChatSources.vue'
import ChatTestResults from '../src/runtime/components/ChatTestResults.vue'
import type { ChatTestSuite } from '../src/runtime/components/ChatTestResults.vue'

// The mapping functions of the README examples, as they are written there

function confirmation(part: ToolUIPart, streaming: boolean) {
  const { command = 'the command' } = (part.input ?? {}) as { command?: string }
  const running = isToolStreaming(part, streaming)

  if (part.state === 'output-error') return { text: `Failed to run ${command}`, error: true }
  if (part.state === 'output-denied' || part.approval?.approved === false) return { text: `Denied ${command}`, approved: false }
  if (part.state === 'output-available') return { text: `Ran ${command}`, approved: true }
  if (part.state === 'approval-responded') return { text: running ? `Running ${command}` : `Approved ${command}`, approved: true, streaming: running }
  if (part.state === 'approval-requested' && !part.approval?.isAutomatic) return { text: `Run ${command}?`, description: part.approval?.requestReason }
  // Not asked yet, or the server decides: no buttons. Once the chat has stopped, no answer will come
  if (streaming) return { text: `Checking ${command}`, loading: true }

  return { text: `Failed to run ${command}`, error: true }
}

// While the input streams it is partial at every level: keep the questions that are complete
function complete(questions: DeepPartial<ChatQuestionnaireQuestion[]> = []) {
  return questions.flatMap((question): ChatQuestionnaireQuestion[] => {
    const options = question?.options?.filter(option => typeof option === 'string') ?? []

    return question?.name && question.text && options.length ? [{ ...question, name: question.name, text: question.text, options }] : []
  })
}

// What the server sends as `errorText` when a tool throws: the stack in development, and never in production
function toErrorText(error: unknown, dev: boolean) {
  if (!(error instanceof Error)) return String(error)

  // Only in development: a stack holds the file paths of the server
  return dev ? (error.stack ?? error.message) : error.message
}

type RunTests = {
  runTests: {
    input: { command: string }
    output: { suites: ChatTestSuite[] }
  }
}

function testResults(part: ToolUIPart<RunTests>, streaming: boolean) {
  const { command = 'the tests' } = part.input ?? {}

  // A preliminary output holds the results so far, and the run goes on
  if (part.state === 'output-available') return { command, suites: part.output.suites, streaming: streaming && part.preliminary === true }
  if (part.state === 'output-error') return { command, error: true }
  if (part.state === 'output-denied' || part.approval?.approved === false) return { command, text: `Denied ${command}` }
  // Waiting for the reader is not a run, and not a failure
  if (part.state === 'approval-requested') return { command, text: `Waiting to run ${command}` }
  if (streaming) return { command, streaming: true }
  if (part.state === 'approval-responded') return { command, text: `Approved ${command}` }

  // The chat stopped while the tests ran: no results will come
  return { command, error: true }
}
function getSources(message: UIMessage) {
  return message.parts.flatMap((part): ChatSource[] => {
    if (part.type === 'source-url') return [part]
    if (part.type === 'source-document') return [{ title: part.title, suffix: part.filename }]

    return []
  })
}

// The `#part` slot runs once per part: the list is rendered at the last source part of the message
function isLastSource(message: UIMessage, part: UIMessage['parts'][number]) {
  const isSource = (other: typeof part) => other.type === 'source-url' || other.type === 'source-document'

  return isSource(part) && message.parts.findLast(isSource) === part
}

function getSteps(message: UIMessage): ChatChainOfThoughtStep[] {
  return message.parts.filter(isToolUIPart).map((part) => {
    const name = getToolName(part)

    if (part.state === 'output-available') return { text: `Ran ${name}`, content: JSON.stringify(part.output, null, 2) }
    if (part.state === 'output-error') return { text: `Failed to run ${name}`, status: 'error', content: part.errorText }
    if (part.state === 'output-denied' || part.approval?.approved === false) return { text: `Denied ${name}` }
    // Waiting for the reader is not running: a step left running when the chat stops is shown as failed
    if (part.state === 'approval-requested') return { text: `Waiting to run ${name}` }

    return { text: `Running ${name}`, status: 'running' }
  })
}

// `streaming`: the chat is streaming, this is the last message and it has no text yet
function isThinking(message: UIMessage, isLast: boolean, status: string) {
  return (status === 'submitted' || status === 'streaming') && isLast && !message.parts.some(part => part.type === 'text' && part.text)
}

const source = readFileSync(resolve(process.cwd(), 'test/readmeMappings.spec.ts'), 'utf8')
const readme = readFileSync(resolve(process.cwd(), 'README.md'), 'utf8')

function written(name: string) {
  const start = source.indexOf(`function ${name}(`)

  return source.slice(start, source.indexOf('\n}\n', start) + 3)
}

const part = (state: string, extra: object = {}) => ({ type: 'tool-runCommand', toolCallId: 'call-1', state, input: { command: 'dropdb staging_copy' }, ...extra }) as unknown as ToolUIPart

describe('the mapping functions of the README', () => {
  it.each(['confirmation', 'complete', 'toErrorText', 'testResults', 'getSources', 'isLastSource', 'getSteps', 'isThinking'])('%s is the function the README shows', (name) => {
    expect(written(name).split('\n').length).toBeGreaterThan(3)
    expect(readme).toContain(written(name))
  })

  it('shows each function once, under a heading that is there once', () => {
    const headings = readme.split('\n').filter(line => /^#{2,3} /.test(line))

    expect(headings.filter((heading, index) => headings.indexOf(heading) !== index)).toEqual([])

    for (const name of ['confirmation', 'complete', 'toErrorText', 'testResults', 'getSources', 'isLastSource', 'getSteps', 'isThinking']) {
      expect(readme.split(`function ${name}(`).length - 1, name).toBe(1)
    }
  })

  describe('confirmation', () => {
    it.each([
      ['input-streaming', {}],
      ['input-available', {}],
      ['approval-requested', { approval: { id: 'approval-1', isAutomatic: true } }]
    ])('is loading while the chat streams for %s, with no buttons', async (state, extra) => {
      const props = confirmation(part(state, extra), true)
      const wrapper = await mountSuspended(ChatConfirmation, { props })

      expect(props).toEqual({ text: 'Checking dropdb staging_copy', loading: true })
      expect(wrapper.find('[data-slot="actions"]').exists()).toBe(false)
    })

    it.each([
      ['input-streaming', {}],
      ['input-available', {}],
      ['approval-requested', { approval: { id: 'approval-1', isAutomatic: true } }]
    ])('is an error once the chat has stopped for %s, with no buttons for an approval that does not exist', async (state, extra) => {
      const props = confirmation(part(state, extra), false)
      const wrapper = await mountSuspended(ChatConfirmation, { props })

      expect(props).toEqual({ text: 'Failed to run dropdb staging_copy', error: true })
      expect(wrapper.find('[data-slot="actions"]').exists()).toBe(false)
      expect(wrapper.find('button').exists()).toBe(false)
    })

    it.each([true, false])('waits with the two buttons for approval-requested, streaming %s', async (streaming) => {
      const props = confirmation(part('approval-requested', { approval: { id: 'approval-1', requestReason: 'It deletes files.' } }), streaming)
      const wrapper = await mountSuspended(ChatConfirmation, { props })

      expect(props).toEqual({ text: 'Run dropdb staging_copy?', description: 'It deletes files.' })
      expect(wrapper.findAll('[data-slot="actions"] button').map(button => button.text())).toEqual(['Approve', 'Deny'])
      expect(wrapper.find('[data-slot="description"]').text()).toBe('It deletes files.')
    })

    it('is approved and running once approved while the chat streams, and only approved before the chat is sent again', () => {
      const approved = part('approval-responded', { approval: { id: 'approval-1', approved: true } })

      expect(confirmation(approved, true)).toEqual({ text: 'Running dropdb staging_copy', approved: true, streaming: true })
      expect(confirmation(approved, false)).toEqual({ text: 'Approved dropdb staging_copy', approved: true, streaming: false })
    })

    it.each([
      ['approval-responded', { approval: { id: 'approval-1', approved: false } }],
      ['output-denied', { approval: { id: 'approval-1', approved: false } }],
      ['output-denied', {}]
    ])('is denied for %s, whether the chat streams or not', (state, extra) => {
      expect(confirmation(part(state, extra), true)).toEqual({ text: 'Denied dropdb staging_copy', approved: false })
      expect(confirmation(part(state, extra), false)).toEqual({ text: 'Denied dropdb staging_copy', approved: false })
    })

    it('is approved for output-available and an error for output-error, with or without the approval on the part', () => {
      expect(confirmation(part('output-available', { output: {} }), false)).toEqual({ text: 'Ran dropdb staging_copy', approved: true })
      expect(confirmation(part('output-available', { output: {}, approval: { id: 'approval-1', approved: true } }), true)).toEqual({ text: 'Ran dropdb staging_copy', approved: true })
      expect(confirmation(part('output-error', { errorText: 'ENOENT', approval: { id: 'approval-1', approved: true } }), false)).toEqual({ text: 'Failed to run dropdb staging_copy', error: true })
    })

    it('never leaves a state but approval-requested for the reader as a waiting confirmation', () => {
      const states = ['input-streaming', 'input-available', 'approval-responded', 'output-available', 'output-error', 'output-denied']
      const extras = [{}, { approval: { id: 'approval-1', approved: true } }, { approval: { id: 'approval-1', approved: false } }, { approval: { id: 'approval-1', isAutomatic: true } }]
      const waiting = (props: { approved?: boolean, loading?: boolean, error?: boolean }) => props.approved === undefined && !props.loading && !props.error

      for (const streaming of [true, false]) {
        for (const extra of extras) {
          for (const state of states) expect([state, waiting(confirmation(part(state, extra), streaming))]).toEqual([state, false])
        }

        expect(waiting(confirmation(part('approval-requested', { approval: { id: 'approval-1', isAutomatic: true } }), streaming))).toBe(false)
      }
    })

    it('names the command when the input has not arrived', () => {
      expect(confirmation(part('input-streaming', { input: undefined }), true).text).toBe('Checking the command')
    })
  })

  describe('complete', () => {
    const whole = { name: 'approach', text: 'How?', options: ['A', 'B'] }

    it('keeps a complete question as it is, with its other fields', () => {
      expect(complete([{ ...whole, multiple: true, other: true }])).toEqual([{ ...whole, multiple: true, other: true }])
    })

    it.each([
      ['nothing', undefined, []],
      ['an empty list', [], []],
      ['an undefined entry', [whole, undefined], [whole]],
      ['a question with no name yet', [whole, { text: 'Why?' }], [whole]],
      ['a question with no text yet', [whole, { name: 'why' }], [whole]],
      ['a question with no option yet', [whole, { name: 'why', text: 'Why?', options: [] }], [whole]],
      ['a question whose only option is undefined', [whole, { name: 'why', text: 'Why?', options: [undefined] }], [whole]]
    ])('returns only the complete questions for %s', (_name, input, output) => {
      expect(complete(input as DeepPartial<ChatQuestionnaireQuestion[]> | undefined)).toEqual(output)
    })

    it('drops an option that is still undefined and keeps the ones that arrived', () => {
      expect(complete([{ ...whole, options: ['A', undefined] }])).toEqual([{ ...whole, options: ['A'] }])
    })
  })

  describe('toErrorText', () => {
    const error = new TypeError('Cannot read properties of undefined')

    it('sends the stack in development', () => {
      expect(toErrorText(error, true)).toBe(error.stack)
      expect(toErrorText(error, true)).toContain('    at ')
    })

    it('sends only the message outside development, with no file path', () => {
      expect(toErrorText(error, false)).toBe('Cannot read properties of undefined')
      expect(toErrorText(error, false)).not.toContain('    at ')
    })

    it('handles a thrown value that is not an error', () => {
      expect(toErrorText('no such table', true)).toBe('no such table')
      expect(toErrorText('no such table', false)).toBe('no such table')
    })

    it('is called with the development flag in the README, next to the warning', () => {
      const section = readme.slice(readme.indexOf('### Stack Trace'), readme.indexOf('### Test Results'))

      expect(section).toContain('onError: error => toErrorText(error, import.meta.dev)')
      expect(section).toContain('exposes the file paths of your server')
      expect(section).toContain('only in development')
      expect(section.indexOf('exposes the file paths of your server')).toBeLessThan(section.indexOf('function toErrorText('))
    })
  })

  describe('testResults', () => {
    const suites: ChatTestSuite[] = [{ name: 'cart.test.ts', tests: [{ name: 'adds an item', status: 'passed' }, { name: 'removes an item', status: 'failed', error: 'Expected 0' }] }]
    const run = (state: string, extra: object = {}) => ({ type: 'tool-runTests', toolCallId: 'call-1', state, input: { command: 'pnpm test' }, ...extra }) as unknown as ToolUIPart<RunTests>
    const approval = (approved?: boolean) => ({ approval: { id: 'approval-1', approved } })

    async function title(part: ToolUIPart<RunTests>, streaming: boolean) {
      const wrapper = await mountSuspended(ChatTestResults, { props: testResults(part, streaming) })
      const trigger = wrapper.find('[data-slot="trigger"]')

      return { text: trigger.find('[data-slot="label"]').text(), failed: trigger.classes().includes('text-error'), running: wrapper.find('[data-slot="root"]').html().includes('animate-') }
    }

    it.each([
      ['input-streaming', {}, true, { command: 'pnpm test', streaming: true }],
      ['input-available', {}, true, { command: 'pnpm test', streaming: true }],
      ['approval-responded', approval(true), true, { command: 'pnpm test', streaming: true }],
      ['approval-responded', approval(true), false, { command: 'pnpm test', text: 'Approved pnpm test' }],
      ['approval-requested', approval(), true, { command: 'pnpm test', text: 'Waiting to run pnpm test' }],
      ['approval-requested', approval(), false, { command: 'pnpm test', text: 'Waiting to run pnpm test' }],
      ['approval-responded', approval(false), true, { command: 'pnpm test', text: 'Denied pnpm test' }],
      ['approval-responded', approval(false), false, { command: 'pnpm test', text: 'Denied pnpm test' }],
      ['output-denied', approval(false), false, { command: 'pnpm test', text: 'Denied pnpm test' }],
      ['output-denied', approval(false), true, { command: 'pnpm test', text: 'Denied pnpm test' }],
      ['output-error', { errorText: 'spawn ENOENT' }, false, { command: 'pnpm test', error: true }],
      ['output-error', { errorText: 'spawn ENOENT' }, true, { command: 'pnpm test', error: true }],
      ['input-streaming', {}, false, { command: 'pnpm test', error: true }],
      ['input-available', {}, false, { command: 'pnpm test', error: true }],
      ['output-available', { output: { suites } }, false, { command: 'pnpm test', suites, streaming: false }],
      ['output-available', { output: { suites } }, true, { command: 'pnpm test', suites, streaming: false }],
      ['output-available', { output: { suites }, preliminary: true }, true, { command: 'pnpm test', suites, streaming: true }],
      ['output-available', { output: { suites }, preliminary: true }, false, { command: 'pnpm test', suites, streaming: false }]
    ])('maps %s %j, streaming %s', (state, extra, streaming, props) => {
      expect(testResults(run(state, extra), streaming)).toEqual(props)
    })

    it('does not read a run that waits for the reader as failed, streaming or not', async () => {
      for (const streaming of [true, false]) {
        expect(await title(run('approval-requested', approval()), streaming)).toMatchObject({ text: 'Waiting to run pnpm test', failed: false })
      }
    })

    it('does not read a denied run as failed', async () => {
      expect(await title(run('output-denied', approval(false)), false)).toMatchObject({ text: 'Denied pnpm test', failed: false })
    })

    it('reads a preliminary output as still running, with the results so far under it', async () => {
      const wrapper = await mountSuspended(ChatTestResults, { props: testResults(run('output-available', { output: { suites }, preliminary: true }), true) })

      expect(wrapper.find('[data-slot="trigger"] [data-slot="label"]').text()).toBe('Running pnpm test')
      expect(wrapper.findAll('[data-slot="suite"]').length).toBe(1)
    })

    it('reads the final output as the counts', async () => {
      expect(await title(run('output-available', { output: { suites } }), false)).toMatchObject({ text: 'Ran 2 tests, 1 failed', failed: true })
    })

    it('reads a tool that threw, and a run cut off by a stop, as failed to run', async () => {
      expect(await title(run('output-error', { errorText: 'spawn ENOENT' }), false)).toMatchObject({ text: 'Failed to run pnpm test', failed: true })
      expect(await title(run('input-available'), false)).toMatchObject({ text: 'Failed to run pnpm test', failed: true })
    })

    it('has words for the command while the input still streams', () => {
      expect(testResults(run('input-streaming', { input: undefined }), true)).toEqual({ command: 'the tests', streaming: true })
      expect(testResults(run('input-streaming', { input: {} }), true)).toEqual({ command: 'the tests', streaming: true })
    })
  })

  describe('getSources and isLastSource', () => {
    const url = (id: string, address: string, title?: string) => ({ type: 'source-url' as const, sourceId: id, url: address, title })
    const text = { type: 'text' as const, text: 'Use a frozen lockfile.' }
    const document = { type: 'source-document' as const, sourceId: 'source-3', mediaType: 'application/pdf', title: 'Handbook', filename: 'handbook.pdf' }
    const message = (parts: UIMessage['parts']): UIMessage => ({ id: 'message-1', role: 'assistant', parts })

    it('keeps a source-url part as it is and takes the title and file name of a source-document', () => {
      const first = url('source-1', 'https://pnpm.io/cli/install', 'pnpm install')

      expect(getSources(message([text, first, document]))).toEqual([first, { title: 'Handbook', suffix: 'handbook.pdf' }])
      expect(getSources(message([text, first, document]))[0]).toBe(first)
    })

    it('returns nothing for a message with no sources', () => {
      expect(getSources(message([text, { type: 'reasoning', text: 'Thinking' }]))).toEqual([])
      expect(getSources(message([]))).toEqual([])
    })

    it('gives the component a list it shows whole', async () => {
      const sources = getSources(message([url('source-1', 'https://pnpm.io/cli/install', 'pnpm install'), text, url('source-2', 'https://pnpm.io/git'), document]))
      const wrapper = await mountSuspended(ChatSources, { props: { sources, defaultOpen: true } })

      expect(wrapper.find('[data-slot="trigger"] [data-slot="label"]').text()).toBe('Used 3 sources')
      expect(wrapper.findAll('[data-slot="item"]').map(item => labelText(item))).toEqual(['pnpm install', 'pnpm.io', 'Handbook'])
    })

    it('is true at the last source part of a message and at no other part', () => {
      const parts = [url('source-1', 'https://a.com'), text, document, url('source-2', 'https://b.com'), text]

      expect(parts.map(part => isLastSource(message(parts), part))).toEqual([false, false, false, true, false])
    })

    it('is true at a source-document when that is the last source', () => {
      const parts = [url('source-1', 'https://a.com'), document]

      expect(parts.map(part => isLastSource(message(parts), part))).toEqual([false, true])
    })

    it('is false everywhere in a message with no sources, so nothing is rendered', () => {
      expect(isLastSource(message([text]), text)).toBe(false)
    })
  })

  describe('getSteps and isThinking', () => {
    const tool = (state: string, extra: object = {}) => ({ type: 'tool-searchWeb', toolCallId: 'call-1', state, input: { query: 'image cache' }, ...extra })
    const text = { type: 'text' as const, text: 'The cache key changed.' }
    const message = (parts: unknown[]) => ({ id: 'message-1', role: 'assistant', parts }) as UIMessage
    const approval = (approved?: boolean) => ({ approval: { id: 'approval-1', approved } })

    it.each([
      ['input-streaming', {}, { text: 'Running searchWeb', status: 'running' }],
      ['input-available', {}, { text: 'Running searchWeb', status: 'running' }],
      ['approval-requested', approval(), { text: 'Waiting to run searchWeb' }],
      ['approval-responded', approval(true), { text: 'Running searchWeb', status: 'running' }],
      ['approval-responded', approval(false), { text: 'Denied searchWeb' }],
      ['output-denied', approval(false), { text: 'Denied searchWeb' }],
      ['output-error', { errorText: 'fetch failed' }, { text: 'Failed to run searchWeb', status: 'error', content: 'fetch failed' }],
      ['output-available', { output: { results: 2 } }, { text: 'Ran searchWeb', content: '{\n  "results": 2\n}' }]
    ])('maps %s %j to a step', (state, extra, step) => {
      expect(getSteps(message([tool(state, extra)]))).toEqual([step])
    })

    it('takes the tool parts of a message in order and leaves the others out', () => {
      const parts = [{ type: 'reasoning', text: 'Thinking' }, tool('output-available', { output: 1 }), text, { ...tool('input-available'), type: 'tool-readFile', toolCallId: 'call-2' }]

      expect(getSteps(message(parts)).map(step => step.text)).toEqual(['Ran searchWeb', 'Running readFile'])
      expect(getSteps(message([text]))).toEqual([])
    })

    it('names a dynamic tool by its toolName', () => {
      const dynamic = { type: 'dynamic-tool', toolName: 'queryDatabase', toolCallId: 'call-3', state: 'output-available', input: {}, output: 'ok' }

      expect(getSteps(message([dynamic]))).toEqual([{ text: 'Ran queryDatabase', content: '"ok"' }])
    })

    it('does not show a tool that waits for the reader as failed once the chat has stopped', async () => {
      const waiting = message([tool('output-available', { output: 1 }), tool('approval-requested', approval())])
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: getSteps(waiting), streaming: isThinking(waiting, true, 'ready'), defaultOpen: true } })

      expect(wrapper.find('[data-slot="trigger"] [data-slot="label"]').text()).toBe('Finished 2 steps')
      expect(wrapper.find('[data-slot="trigger"]').classes()).not.toContain('text-error')
      expect(wrapper.findAll('[data-slot="step"] [data-slot="label"]').map(label => label.text())).toEqual(['Ran searchWeb', 'Waiting to run searchWeb'])
    })

    it('shows a tool cut off by a stop as failed', async () => {
      const stopped = message([tool('input-available')])
      const wrapper = await mountSuspended(ChatChainOfThought, { props: { steps: getSteps(stopped), streaming: isThinking(stopped, true, 'ready'), defaultOpen: true } })

      expect(wrapper.find('[data-slot="trigger"] [data-slot="label"]').text()).toBe('Finished 1 step, 1 failed')
    })

    it.each([
      ['submitted', true, [], true],
      ['streaming', true, [tool('input-available')], true],
      ['streaming', true, [tool('output-available'), { type: 'text', text: '' }], true],
      ['streaming', true, [tool('output-available'), text], false],
      ['streaming', false, [tool('input-available')], false],
      ['ready', true, [tool('output-available')], false],
      ['error', true, [tool('input-available')], false]
    ])('is thinking with status %s, last %s: %#', (status, isLast, parts, expected) => {
      expect(isThinking(message(parts), isLast, status)).toBe(expected)
    })
  })
})
