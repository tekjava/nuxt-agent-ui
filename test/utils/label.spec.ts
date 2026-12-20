import { describe, it, expect } from 'vitest'
import { fillLabel } from '../../src/runtime/utils/label'

describe('fillLabel', () => {
  it('fills each placeholder as often as it appears', () => {
    expect(fillLabel('{command} and {command} gave {code}', { command: 'pnpm lint', code: 1 })).toBe('pnpm lint and pnpm lint gave 1')
  })

  it('leaves a placeholder without a value in place', () => {
    expect(fillLabel('Ran {command} in {time}', { command: 'pnpm lint' })).toBe('Ran pnpm lint in {time}')
  })

  it('inserts a value as it is', () => {
    expect(fillLabel('Ran {command}', { command: 'echo $& {code} $$' })).toBe('Ran echo $& {code} $$')
  })

  it('keeps a pipe when no count is given', () => {
    expect(fillLabel('Ran {command}', { command: 'cat a | wc' })).toBe('Ran cat a | wc')
    expect(fillLabel('one | two', {})).toBe('one | two')
  })

  it('uses the first form for a count of 1', () => {
    expect(fillLabel('Used {count} source | Used {count} sources', { count: 1 }, 1)).toBe('Used 1 source')
  })

  it('uses the second form for every other count', () => {
    expect(fillLabel('Used {count} source | Used {count} sources', { count: 0 }, 0)).toBe('Used 0 sources')
    expect(fillLabel('Used {count} source | Used {count} sources', { count: 3 }, 3)).toBe('Used 3 sources')
  })

  it('uses a label with one form for every count', () => {
    expect(fillLabel('{count} failed', { count: 1 }, 1)).toBe('1 failed')
    expect(fillLabel('{count} failed', { count: 2 }, 2)).toBe('2 failed')
  })

  it('holds two forms and no more: a third form is never used', () => {
    const label = 'no sources | {count} source | {count} sources'

    expect(fillLabel(label, { count: 0 }, 0)).toBe('0 source')
    expect(fillLabel(label, { count: 1 }, 1)).toBe('no sources')
    expect(fillLabel(label, { count: 5 }, 5)).toBe('5 source')
  })

  it('does not split a value that holds a pipe', () => {
    expect(fillLabel('{name}, {count} test | {name}, {count} tests', { name: 'a | b', count: 2 }, 2)).toBe('a | b, 2 tests')
  })
})
