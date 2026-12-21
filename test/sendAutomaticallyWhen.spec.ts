import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { isToolUIPart, lastAssistantMessageIsCompleteWithApprovalResponses, lastAssistantMessageIsCompleteWithToolCalls } from 'ai'
import type { UIMessage } from 'ai'

// The predicate of the README example for a chat with both a confirmation and a questionnaire
function sendAutomaticallyWhen({ messages }: { messages: UIMessage[] }) {
  // The tool call helper does not count a call the server denied by itself as settled, so it is given the messages without those
  const withoutDenied = messages.map(message => ({ ...message, parts: message.parts.filter(part => !(isToolUIPart(part) && part.state === 'output-denied')) }))

  return lastAssistantMessageIsCompleteWithToolCalls({ messages: withoutDenied }) || lastAssistantMessageIsCompleteWithApprovalResponses({ messages })
}

const question = { type: 'tool-askUser', toolCallId: 'call-1', input: { questions: [] } }
const command = { type: 'tool-runCommand', toolCallId: 'call-2', input: { command: 'dropdb staging_copy' } }

const asked = { ...question, state: 'input-available' }
const answered = { ...question, state: 'output-available', output: { answers: { approach: 'Rewrite it' } } }
const dismissed = { ...question, state: 'output-available', output: { dismissed: true } }
const undelivered = { ...question, state: 'output-error', errorText: 'The answer could not be sent' }
const requested = { ...command, state: 'approval-requested', approval: { id: 'approval-1' } }
const approved = { ...command, state: 'approval-responded', approval: { id: 'approval-1', approved: true } }
const denied = { ...command, state: 'approval-responded', approval: { id: 'approval-1', approved: false } }
const ran = { ...command, state: 'output-available', output: { stdout: '' } }
// Denied by the server itself, with no answer from the reader
const refused = { ...command, toolCallId: 'call-3', state: 'output-denied', approval: { id: 'approval-2', approved: false, isAutomatic: true } }

const text = (state: 'streaming' | 'done' = 'done') => ({ type: 'text', text: 'Done.', state })
const step = { type: 'step-start' }

const chat = (...parts: object[]) => ({
  messages: [
    { id: 'message-1', role: 'user', parts: [{ type: 'text', text: 'Clean up the build folder.' }] },
    { id: 'message-2', role: 'assistant', parts }
  ] as UIMessage[]
})

describe('sendAutomaticallyWhen for a chat with both flows', () => {
  it('is the predicate the README shows', () => {
    const readme = readFileSync(resolve(process.cwd(), 'README.md'), 'utf8')

    const source = readFileSync(resolve(process.cwd(), 'test/sendAutomaticallyWhen.spec.ts'), 'utf8')
    const predicate = source.slice(source.indexOf('function sendAutomaticallyWhen('), source.indexOf('\n}\n', source.indexOf('function sendAutomaticallyWhen(')) + 3)

    expect(predicate.split('\n').length).toBe(7)
    expect(readme).toContain(predicate)
  })

  it.each([
    ['a question is waiting', [step, asked]],
    ['an approval is waiting', [step, requested]],
    ['the question is answered and the approval is waiting', [step, answered, requested]],
    ['the approval is answered and the question is waiting', [step, asked, approved]],
    ['the approval is denied and the question is waiting', [step, asked, denied]],
    ['the reply after the answer is still streaming', [step, answered, text('streaming')]],
    ['the last step has no tool call', [step, answered, step, text()]],
    ['the approved tool ran and the model replied in a new step', [step, ran, step, text()]],
    ['a call was denied by the server and the question is waiting', [step, asked, refused]],
    ['a call was denied by the server and an approval is waiting', [step, requested, refused]],
    ['a call was denied by the server and nothing else is in the step', [step, refused]]
  ])('waits while %s', (_name, parts) => {
    expect(sendAutomaticallyWhen(chat(...parts))).toBe(false)
  })

  it.each([
    ['the question is answered', [step, answered]],
    ['the question is dismissed', [step, dismissed]],
    ['the answer could not be delivered', [step, undelivered]],
    ['the approval is approved', [step, approved]],
    ['the approval is denied', [step, denied]],
    ['the question is answered and the approval is approved', [step, answered, approved]],
    ['the question is answered and the approval is denied', [step, answered, denied]],
    ['the question is dismissed and the approval is approved', [step, dismissed, approved]],
    ['the question is answered next to a call the server denied', [step, answered, refused]],
    ['the question is dismissed next to a call the server denied', [step, refused, dismissed]],
    ['the approval is answered next to a call the server denied', [step, approved, refused]],
    ['the question and the approval are answered next to a call the server denied', [step, answered, denied, refused]]
  ])('sends once %s', (_name, parts) => {
    expect(sendAutomaticallyWhen(chat(...parts))).toBe(true)
  })

  it('needs both helpers: each one alone misses a case the other covers', () => {
    expect(lastAssistantMessageIsCompleteWithToolCalls(chat(step, approved))).toBe(false)
    expect(lastAssistantMessageIsCompleteWithToolCalls(chat(step, answered, approved))).toBe(false)
    expect(lastAssistantMessageIsCompleteWithApprovalResponses(chat(step, answered))).toBe(false)
  })

  it('needs the denied call left out: with the two helpers alone, an answer next to an automatic denial is never sent', () => {
    const stalled = chat(step, answered, refused)

    expect(lastAssistantMessageIsCompleteWithToolCalls(stalled)).toBe(false)
    expect(lastAssistantMessageIsCompleteWithApprovalResponses(stalled)).toBe(false)
    expect(sendAutomaticallyWhen(stalled)).toBe(true)
  })

  it('does not change the messages it is given', () => {
    const stalled = chat(step, answered, refused)

    sendAutomaticallyWhen(stalled)

    expect(stalled.messages[1]!.parts).toHaveLength(3)
  })

  it('does not send for a user message or an empty chat', () => {
    expect(sendAutomaticallyWhen({ messages: [] })).toBe(false)
    expect(sendAutomaticallyWhen({ messages: chat().messages.slice(0, 1) })).toBe(false)
  })
})
