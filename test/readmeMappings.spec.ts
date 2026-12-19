import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import type { DeepPartial, ToolUIPart } from 'ai'
import { isToolStreaming } from '@nuxt/ui/utils/ai'
import ChatConfirmation from '../src/runtime/components/ChatConfirmation.vue'
import type { ChatQuestionnaireQuestion } from '../src/runtime/components/ChatQuestionnaire.vue'

// The two mapping functions of the README examples, as they are written there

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

const source = readFileSync(resolve(process.cwd(), 'test/readmeMappings.spec.ts'), 'utf8')
const readme = readFileSync(resolve(process.cwd(), 'README.md'), 'utf8')

function written(name: string) {
  const start = source.indexOf(`function ${name}(`)

  return source.slice(start, source.indexOf('\n}\n', start) + 3)
}

const part = (state: string, extra: object = {}) => ({ type: 'tool-runCommand', toolCallId: 'call-1', state, input: { command: 'rm -rf dist' }, ...extra }) as unknown as ToolUIPart

describe('the mapping functions of the README', () => {
  it.each(['confirmation', 'complete', 'toErrorText'])('%s is the function the README shows', (name) => {
    expect(written(name).split('\n').length).toBeGreaterThan(4)
    expect(readme).toContain(written(name))
  })

  describe('confirmation', () => {
    it.each([
      ['input-streaming', {}],
      ['input-available', {}],
      ['approval-requested', { approval: { id: 'approval-1', isAutomatic: true } }]
    ])('is loading while the chat streams for %s, with no buttons', async (state, extra) => {
      const props = confirmation(part(state, extra), true)
      const wrapper = await mountSuspended(ChatConfirmation, { props })

      expect(props).toEqual({ text: 'Checking rm -rf dist', loading: true })
      expect(wrapper.find('[data-slot="actions"]').exists()).toBe(false)
    })

    it.each([
      ['input-streaming', {}],
      ['input-available', {}],
      ['approval-requested', { approval: { id: 'approval-1', isAutomatic: true } }]
    ])('is an error once the chat has stopped for %s, with no buttons for an approval that does not exist', async (state, extra) => {
      const props = confirmation(part(state, extra), false)
      const wrapper = await mountSuspended(ChatConfirmation, { props })

      expect(props).toEqual({ text: 'Failed to run rm -rf dist', error: true })
      expect(wrapper.find('[data-slot="actions"]').exists()).toBe(false)
      expect(wrapper.find('button').exists()).toBe(false)
    })

    it.each([true, false])('waits with the two buttons for approval-requested, streaming %s', async (streaming) => {
      const props = confirmation(part('approval-requested', { approval: { id: 'approval-1', requestReason: 'It deletes files.' } }), streaming)
      const wrapper = await mountSuspended(ChatConfirmation, { props })

      expect(props).toEqual({ text: 'Run rm -rf dist?', description: 'It deletes files.' })
      expect(wrapper.findAll('[data-slot="actions"] button').map(button => button.text())).toEqual(['Approve', 'Deny'])
      expect(wrapper.find('[data-slot="description"]').text()).toBe('It deletes files.')
    })

    it('is approved and running once approved while the chat streams, and only approved before the chat is sent again', () => {
      const approved = part('approval-responded', { approval: { id: 'approval-1', approved: true } })

      expect(confirmation(approved, true)).toEqual({ text: 'Running rm -rf dist', approved: true, streaming: true })
      expect(confirmation(approved, false)).toEqual({ text: 'Approved rm -rf dist', approved: true, streaming: false })
    })

    it.each([
      ['approval-responded', { approval: { id: 'approval-1', approved: false } }],
      ['output-denied', { approval: { id: 'approval-1', approved: false } }],
      ['output-denied', {}]
    ])('is denied for %s, whether the chat streams or not', (state, extra) => {
      expect(confirmation(part(state, extra), true)).toEqual({ text: 'Denied rm -rf dist', approved: false })
      expect(confirmation(part(state, extra), false)).toEqual({ text: 'Denied rm -rf dist', approved: false })
    })

    it('is approved for output-available and an error for output-error, with or without the approval on the part', () => {
      expect(confirmation(part('output-available', { output: {} }), false)).toEqual({ text: 'Ran rm -rf dist', approved: true })
      expect(confirmation(part('output-available', { output: {}, approval: { id: 'approval-1', approved: true } }), true)).toEqual({ text: 'Ran rm -rf dist', approved: true })
      expect(confirmation(part('output-error', { errorText: 'ENOENT', approval: { id: 'approval-1', approved: true } }), false)).toEqual({ text: 'Failed to run rm -rf dist', error: true })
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
})
