import { describe, it, expect } from 'vitest'
import { MAX_FRAMES, MAX_FRAME_LENGTH, parseStack, shortenPath } from '../../src/runtime/utils/stack'

describe('parseStack', () => {
  const stack = `TypeError: Cannot read properties of undefined (reading 'email')
    at formatTotal (server/utils/invoice.ts:27:34)
    at main (server/utils/invoice.ts:51:9)
    at Module._compile (node:internal/modules/cjs/loader:1554:14)
    at Object.transformer (node_modules/tsx/dist/register.cjs:3:1104)`

  it('takes the first line as the error', () => {
    expect(parseStack(stack).message).toBe('TypeError: Cannot read properties of undefined (reading \'email\')')
  })

  it('reads the name, file, line and column of each frame', () => {
    expect(parseStack(stack).frames[0]).toEqual({ text: 'at formatTotal (server/utils/invoice.ts:27:34)', name: 'formatTotal', file: 'server/utils/invoice.ts', line: 27, column: 34, internal: false })
  })

  it('marks the frames of node_modules and of node itself as internal', () => {
    expect(parseStack(stack).frames.map(frame => frame.internal)).toEqual([false, false, true, true])
  })

  it.each([
    'at Array.map (<anonymous>)',
    'at JSON.parse (<anonymous>)',
    'at new Promise (<anonymous>)',
    'at async Promise.all (index 0)',
    'at async Promise.all (index 12)',
    'at Array.forEach (native)',
    'at processTicksAndRejections (internal/process/task_queues.js:93:5)',
    'at internal/main/run_main_module.js:17:47',
    'at Object.op_read (ext:core/01_core.js:254:13)',
    'at ext:deno_web/02_timers.js:38:11',
    'at Module._compile (node:internal/modules/cjs/loader:1554:14)',
    'at run (/app/node_modules/tsx/dist/register.cjs:3:1104)'
  ])('marks a frame of the runtime as internal: %s', (line) => {
    expect(parseStack(`Error: x\n    ${line}`).frames[0]).toMatchObject({ text: line, internal: true })
  })

  it.each([
    'at formatTotal (server/utils/invoice.ts:27:34)',
    'at render (src/internal/render.ts:3:1)',
    'at next (src/index 0.ts:3:1)',
    'at native (src/native.ts:3:1)',
    'at text (src/text:1:1)',
    'at eval (<anonymous>:1:26)',
    'at file:///app/internal/server.mjs:12:7'
  ])('leaves a frame of the app as it is: %s', (line) => {
    expect(parseStack(`Error: x\n    ${line}`).frames[0]).toMatchObject({ text: line, internal: false })
  })

  it('reads a frame with no function name', () => {
    expect(parseStack('Error: x\n    at file:///app/server.mjs:12:7').frames[0]).toEqual({ text: 'at file:///app/server.mjs:12:7', file: 'file:///app/server.mjs', line: 12, column: 7, internal: false })
  })

  it('leaves async out of the file of a frame with no function name', () => {
    expect(parseStack('Error: x\n    at async file:///app/server.mjs:12:7').frames[0]).toEqual({ text: 'at async file:///app/server.mjs:12:7', file: 'file:///app/server.mjs', line: 12, column: 7, internal: false })
    expect(parseStack('Error: x\n    at async C:\\app\\server.mjs:12:7').frames[0]).toMatchObject({ file: 'C:\\app\\server.mjs', line: 12 })
  })

  it('keeps async in the name of a frame that has one, and in a file that is only named async', () => {
    expect(parseStack('Error: x\n    at async run (src/run.ts:3:5)').frames[0]).toMatchObject({ name: 'async run', file: 'src/run.ts' })
    expect(parseStack('Error: x\n    at async.ts:3:5').frames[0]).toMatchObject({ file: 'async.ts', line: 3 })
  })

  it('reads names with spaces and dots, and a Windows path', () => {
    const { frames } = parseStack('Error: x\n    at new Client (src/client.ts:3:5)\n    at async Promise.all (index 0)\n    at Object.<anonymous> (C:\\app\\src\\reorder.spec.ts:58:22)')

    expect(frames[0]).toMatchObject({ name: 'new Client', file: 'src/client.ts', line: 3 })
    expect(frames[2]).toMatchObject({ name: 'Object.<anonymous>', file: 'C:\\app\\src\\reorder.spec.ts', line: 58, column: 22 })
  })

  it('keeps a line it cannot read as a frame with only its text', () => {
    const { frames } = parseStack('Error: x\n    at async Promise.all (index 0)\n    at main (a.ts:1:1)\nCaused by: Error: y')

    expect(frames[0]).toEqual({ text: 'at async Promise.all (index 0)', internal: true })
    expect(frames[2]).toEqual({ text: 'Caused by: Error: y', internal: false })
  })

  it('keeps an error of several lines whole', () => {
    expect(parseStack('AssertionError: expected 2\n  received 1\n\n    at check (a.ts:1:1)').message).toBe('AssertionError: expected 2\n  received 1')
  })

  it('keeps an eval frame as its text', () => {
    const line = 'at evald (eval at <anonymous> (file:///x.mjs:13:7), <anonymous>:1:26)'
    const nested = 'at eval (eval at run (eval at <anonymous> (file:///x.mjs:13:7)), <anonymous>:1:1)'

    expect(parseStack(`Error: x\n    ${line}`).frames[0]).toEqual({ text: line, internal: false })
    expect(parseStack(`Error: x\n    ${nested}`).frames[0]).toEqual({ text: nested, internal: false })
  })

  it('still reads a frame of a function or a file named eval', () => {
    expect(parseStack('Error: x\n    at eval (src/eval at.ts:1:26)').frames[0]).toMatchObject({ name: 'eval', file: 'src/eval at.ts', line: 1 })
    expect(parseStack('Error: x\n    at run (eval.ts:1:26)').frames[0]).toMatchObject({ name: 'run', file: 'eval.ts' })
  })

  it('keeps a line of the error that starts with "at " in the error', () => {
    const { message, frames } = parseStack('Error: line one\nat least 3 items are required\nat most 5\n    at check (a.ts:1:1)\n    at main (a.ts:9:1)')

    expect(message).toBe('Error: line one\nat least 3 items are required\nat most 5')
    expect(frames.map(frame => frame.name)).toEqual(['check', 'main'])
  })

  it('takes a tab as an indent', () => {
    expect(parseStack('Error: x\nat least one\n\tat check (a.ts:1:1)')).toMatchObject({ message: 'Error: x\nat least one', frames: [{ name: 'check' }] })
  })

  it('reads a stack whose indent was removed', () => {
    expect(parseStack('Error: x\nat check (a.ts:1:1)\nat main (a.ts:9:1)')).toMatchObject({ message: 'Error: x', frames: [{ name: 'check' }, { name: 'main' }] })
  })

  it('finds the first frame of a 1 MB line of spaces well under 100 ms', () => {
    const start = performance.now()
    const result = parseStack(`Error: x\n${' '.repeat(1_000_000)}\n    at main (a.ts:1:1)`)

    expect(performance.now() - start).toBeLessThan(100)
    expect(result.frames.length).toBe(1)
  })

  it('returns the whole text as the error when there are no frames', () => {
    expect(parseStack('ERR_PNPM_OUTDATED_LOCKFILE  Cannot install\nwith a frozen lockfile')).toEqual({ message: 'ERR_PNPM_OUTDATED_LOCKFILE  Cannot install\nwith a frozen lockfile', frames: [], omitted: 0 })
  })

  it('handles an empty stack and one that starts with a frame', () => {
    expect(parseStack('')).toEqual({ message: '', frames: [], omitted: 0 })
    expect(parseStack('    at main (a.ts:1:1)')).toMatchObject({ message: '', frames: [{ name: 'main' }] })
  })

  it('skips empty lines between frames and handles CRLF', () => {
    expect(parseStack('Error: x\r\n    at a (a.ts:1:1)\r\n\r\n    at b (b.ts:2:2)\r\n').frames.map(frame => frame.name)).toEqual(['a', 'b'])
  })

  it('reads a path that holds colons and parentheses', () => {
    expect(parseStack('Error: x\n    at run (webpack-internal:///(rsc)/./app/page.tsx:12:7)').frames[0]).toMatchObject({ name: 'run', file: 'webpack-internal:///(rsc)/./app/page.tsx', line: 12, column: 7 })
    expect(parseStack('Error: x\n    at http://localhost:3000/_nuxt/app.js:10:5').frames[0]).toMatchObject({ file: 'http://localhost:3000/_nuxt/app.js', line: 10, column: 5 })
  })

  it('keeps a frame whose line or column is not a number as its text', () => {
    expect(parseStack('Error: x\n    at main (a.ts:one:2)').frames[0]).toEqual({ text: 'at main (a.ts:one:2)', internal: false })
    expect(parseStack('Error: x\n    at main (a.ts:1:)').frames[0]).toEqual({ text: 'at main (a.ts:1:)', internal: false })
    expect(parseStack('Error: x\n    at (a.ts:1:2)').frames[0]).toEqual({ text: 'at (a.ts:1:2)', internal: false })
    expect(parseStack('Error: x\n    at :1:2').frames[0]).toEqual({ text: 'at :1:2', internal: false })
  })

  describe('omitted', () => {
    const frame = (index: number) => `    at step${index} (src/steps.ts:${index + 1}:3)`
    const stackOf = (count: number) => `Error: x\n${Array.from({ length: count }, (_, index) => frame(index)).join('\n')}`

    it.each([
      [0, 0],
      [1, 0],
      [MAX_FRAMES, 0],
      [MAX_FRAMES + 1, 1],
      [MAX_FRAMES + 2, 2],
      [MAX_FRAMES + 250, 250]
    ])('is how many frames were left out: %i frames, %i left out', (count, omitted) => {
      const result = parseStack(stackOf(count))

      expect(result.frames.length).toBe(Math.min(count, MAX_FRAMES))
      expect(result.omitted).toBe(omitted)
    })

    it('is 0 for text with no frames', () => {
      expect(parseStack('Error: x').omitted).toBe(0)
      expect(parseStack('').omitted).toBe(0)
    })

    it('does not count empty lines', () => {
      expect(parseStack(`${stackOf(MAX_FRAMES)}\n\n   \n    at last (a.ts:1:1)\n\n`).omitted).toBe(1)
    })

    it('counts only the lines that start with "at ": not a Caused by line, nor the lines of its message', () => {
      const rest = [
        'Caused by: Error: connection refused',
        '  the pool was closed',
        '  attempt 3 of 3',
        '    at connect (src/db.ts:4:9)',
        '    at async retry (src/db.ts:20:5)',
        '',
        'Caused by: TypeError: fetch failed',
        '    at node:internal/deps/undici/undici:13510:13',
        '    ... 7 lines matching cause stack trace ...',
        '    at Array.map (<anonymous>)',
        '    {',
        '      code: \'ECONNREFUSED\'',
        '    }'
      ].join('\n')
      const result = parseStack(`${stackOf(MAX_FRAMES)}\n${rest}`)

      expect(result.frames.length).toBe(MAX_FRAMES)
      expect(result.omitted).toBe(4)
    })

    it('counts a frame past the limit that the parser could not have read, without reading it', () => {
      expect(parseStack(`${stackOf(MAX_FRAMES)}\n    at ${'x'.repeat(5000)}\n    at eval (eval at run (a.ts:1:1), <anonymous>:1:1)`).omitted).toBe(2)
    })

    it('counts nothing when only other lines are past the limit', () => {
      expect(parseStack(`${stackOf(MAX_FRAMES)}\nCaused by: Error: y\n  attempt 3`).omitted).toBe(0)
    })
  })

  describe('on hostile input', () => {
    function timed<T>(run: () => T) {
      const start = performance.now()
      const result = run()

      return { result, ms: performance.now() - start }
    }

    it.each([
      ['a line of " (" repeated', `at ${' ('.repeat(500_000)}`],
      ['a line of " (" repeated that ends like a frame', `at ${' ('.repeat(500_000)}:1:1)`],
      ['a line of ":" repeated', `at ${':'.repeat(1_000_000)}`],
      ['a line of ":1" repeated', `at a (${':1'.repeat(500_000)})`],
      ['a line of spaces', `at ${' '.repeat(1_000_000)}x`]
    ])('reads 1 MB of %s well under 100 ms', (_name, line) => {
      expect(line.length).toBeGreaterThanOrEqual(1_000_000)

      const { result, ms } = timed(() => parseStack(`Error: x\n    ${line}\n    at main (a.ts:1:1)`))

      expect(ms).toBeLessThan(100)
      expect(result.frames.length).toBe(2)
      expect(result.frames[1]).toMatchObject({ name: 'main', file: 'a.ts' })
    })

    it('reads 1,000 hostile lines that are each just under the limit well under 100 ms', () => {
      const line = `at ${' ('.repeat((MAX_FRAME_LENGTH - 10) / 2)}:1:1)`
      const { result, ms } = timed(() => parseStack(`Error: x\n${Array.from({ length: MAX_FRAMES }, () => `    ${line}`).join('\n')}`))

      expect(line.length).toBeLessThanOrEqual(MAX_FRAME_LENGTH)
      expect(ms).toBeLessThan(100)
      expect(result.frames.length).toBe(MAX_FRAMES)
    })

    it('does not read a line longer than the limit, and keeps only its start', () => {
      const long = `at main (${'a'.repeat(MAX_FRAME_LENGTH)}.ts:1:1)`
      const [frame] = parseStack(`Error: x\n    ${long}`).frames

      expect(frame!.name).toBeUndefined()
      expect(frame!.file).toBeUndefined()
      expect(frame!.text).toBe(`${long.slice(0, MAX_FRAME_LENGTH)}...`)
    })

    it('reads a line of exactly the limit', () => {
      const file = 'a'.repeat(MAX_FRAME_LENGTH - 'at main (:1:1)'.length)
      const [frame] = parseStack(`Error: x\n    at main (${file}:1:1)`).frames

      expect(frame).toMatchObject({ name: 'main', file, line: 1, column: 1 })
    })

    it('reads 100,000 frames well under 100 ms, and keeps the first ones up to the limit', () => {
      const stack = `Error: x\n${Array.from({ length: 100_000 }, (_, index) => `    at step${index} (src/steps.ts:${index + 1}:3)`).join('\n')}`
      const { result, ms } = timed(() => parseStack(stack))

      expect(ms).toBeLessThan(100)
      expect(result.frames.length).toBe(MAX_FRAMES)
      expect(result.frames[0]).toMatchObject({ name: 'step0', line: 1 })
      expect(result.frames.at(-1)).toMatchObject({ name: `step${MAX_FRAMES - 1}`, line: MAX_FRAMES })
      expect(result.omitted).toBe(100_000 - MAX_FRAMES)
    })

    it('counts 1 MB hostile lines past the limit without reading them, well under 100 ms', () => {
      const frames = Array.from({ length: MAX_FRAMES }, () => '    at main (a.ts:1:1)').join('\n')
      const hostile = `    at ${' ('.repeat(500_000)}:1:1)`
      const { result, ms } = timed(() => parseStack(`Error: x\n${frames}\n${hostile}\n${hostile}\n${hostile}`))

      expect(ms).toBeLessThan(100)
      expect(result.frames.length).toBe(MAX_FRAMES)
      expect(result.omitted).toBe(3)
    })

    it('reads a 1 MB error with no frames in it well under 100 ms', () => {
      const message = 'at'.repeat(500_000)
      const { result, ms } = timed(() => parseStack(message))

      expect(ms).toBeLessThan(100)
      expect(result).toEqual({ message, frames: [], omitted: 0 })
    })
  })
})

describe('shortenPath', () => {
  it.each([
    ['server/utils/invoice.ts', 'server/utils/invoice.ts'],
    ['file:///app/server.mjs', 'file:///app/server.mjs'],
    ['src/runtime/components/ChatTestResults.vue', '.../components/ChatTestResults.vue'],
    ['file:///home/deploy/apps/storefront/.output/server/chunks/routes/api/checkout.post.mjs', '.../chunks/routes/api/checkout.post.mjs'],
    ['C:\\Users\\deploy\\apps\\storefront\\src\\server\\api\\checkout.post.ts', '.../src/server/api/checkout.post.ts'],
    ['/a/very/long/path/to/' + 'x'.repeat(60) + '.ts', '.../' + 'x'.repeat(60) + '.ts'],
    ['x'.repeat(60) + '.ts', 'x'.repeat(60) + '.ts'],
    ['', '']
  ])('%s', (path, short) => {
    expect(shortenPath(path)).toBe(short)
  })

  it('returns at most the given length, unless the file name alone is longer', () => {
    for (const path of ['a/b/c/d/e/f/g/h/i/j/k/l/m/n/o/p/q/r/s/t/u/v/w/x/y/z.ts', '/home/deploy/apps/storefront/server/api/checkout.post.ts']) {
      expect(shortenPath(path).length).toBeLessThanOrEqual(40)
      expect(shortenPath(path, 20).length).toBeLessThanOrEqual(20)
    }
  })

  it('takes a 1 MB path well under 100 ms', () => {
    const start = performance.now()

    shortenPath('a/'.repeat(500_000))

    expect(performance.now() - start).toBeLessThan(100)
  })
})
