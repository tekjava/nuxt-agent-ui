import { describe, it, expect } from 'vitest'
import { parseStack } from '../../src/runtime/utils/stack'

describe('parseStack', () => {
  const stack = `TypeError: Cannot read properties of undefined (reading 'email')
    at seedUsers (prisma/seed.ts:27:34)
    at main (prisma/seed.ts:51:9)
    at Module._compile (node:internal/modules/cjs/loader:1554:14)
    at Object.transformer (node_modules/tsx/dist/register.cjs:3:1104)`

  it('takes the first line as the error', () => {
    expect(parseStack(stack).message).toBe('TypeError: Cannot read properties of undefined (reading \'email\')')
  })

  it('reads the name, file, line and column of each frame', () => {
    expect(parseStack(stack).frames[0]).toEqual({ text: 'at seedUsers (prisma/seed.ts:27:34)', name: 'seedUsers', file: 'prisma/seed.ts', line: 27, column: 34, internal: false })
  })

  it('marks the frames of node_modules and of node itself as internal', () => {
    expect(parseStack(stack).frames.map(frame => frame.internal)).toEqual([false, false, true, true])
  })

  it('reads a frame with no function name', () => {
    expect(parseStack('Error: x\n    at file:///app/server.mjs:12:7').frames[0]).toEqual({ text: 'at file:///app/server.mjs:12:7', file: 'file:///app/server.mjs', line: 12, column: 7, internal: false })
  })

  it('reads names with spaces and dots, and a Windows path', () => {
    const { frames } = parseStack('Error: x\n    at new Client (src/client.ts:3:5)\n    at async Promise.all (index 0)\n    at Object.<anonymous> (C:\\app\\src\\payment.test.ts:58:22)')

    expect(frames[0]).toMatchObject({ name: 'new Client', file: 'src/client.ts', line: 3 })
    expect(frames[2]).toMatchObject({ name: 'Object.<anonymous>', file: 'C:\\app\\src\\payment.test.ts', line: 58, column: 22 })
  })

  it('keeps a line it cannot read as a frame with only its text', () => {
    const { frames } = parseStack('Error: x\n    at async Promise.all (index 0)\n    at main (a.ts:1:1)\nCaused by: Error: y')

    expect(frames[0]).toEqual({ text: 'at async Promise.all (index 0)', internal: false })
    expect(frames[2]).toEqual({ text: 'Caused by: Error: y', internal: false })
  })

  it('keeps an error of several lines whole', () => {
    expect(parseStack('AssertionError: expected 2\n  received 1\n\n    at check (a.ts:1:1)').message).toBe('AssertionError: expected 2\n  received 1')
  })

  it('returns the whole text as the error when there are no frames', () => {
    expect(parseStack('ERR_PNPM_OUTDATED_LOCKFILE  Cannot install\nwith a frozen lockfile')).toEqual({ message: 'ERR_PNPM_OUTDATED_LOCKFILE  Cannot install\nwith a frozen lockfile', frames: [] })
  })

  it('handles an empty stack and one that starts with a frame', () => {
    expect(parseStack('')).toEqual({ message: '', frames: [] })
    expect(parseStack('    at main (a.ts:1:1)')).toMatchObject({ message: '', frames: [{ name: 'main' }] })
  })

  it('skips empty lines between frames and handles CRLF', () => {
    expect(parseStack('Error: x\r\n    at a (a.ts:1:1)\r\n\r\n    at b (b.ts:2:2)\r\n').frames.map(frame => frame.name)).toEqual(['a', 'b'])
  })
})
