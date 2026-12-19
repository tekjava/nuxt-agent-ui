export interface StackFrame {
  /**
   * The frame as it is written in the stack, without its indent.
   */
  text: string
  /**
   * The function the frame is in.
   */
  name?: string
  file?: string
  line?: number
  column?: number
  /**
   * Whether the frame belongs to a dependency or to the runtime, not to the code of the app.
   */
  internal?: boolean
}

const NAMED_FRAME = /^at (.+?) \((.+):(\d+):(\d+)\)$/
const BARE_FRAME = /^at (.+):(\d+):(\d+)$/
const INTERNAL = /node_modules|\bnode:/

function parseFrame(text: string): StackFrame {
  const internal = INTERNAL.test(text)
  const named = text.match(NAMED_FRAME)

  if (named) {
    return { text, name: named[1], file: named[2], line: Number(named[3]), column: Number(named[4]), internal }
  }

  const bare = text.match(BARE_FRAME)

  if (bare) {
    return { text, file: bare[1], line: Number(bare[2]), column: Number(bare[3]), internal }
  }

  // A line in any other form is kept as it is, so nothing of the stack is lost
  return { text, internal }
}

/**
 * Splits a stack in the V8 format into its error and its frames.
 * The lines before the first one that starts with `at ` are the error, which can span several lines.
 */
export function parseStack(stack: string): { message: string, frames: StackFrame[] } {
  const lines = stack.split('\n')
  const first = lines.findIndex(line => line.trim().startsWith('at '))

  if (first === -1) {
    return { message: stack.trim(), frames: [] }
  }

  return {
    message: lines.slice(0, first).join('\n').trim(),
    frames: lines.slice(first).map(line => line.trim()).filter(Boolean).map(parseFrame)
  }
}
