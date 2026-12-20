export interface StackFrame {
  /**
   * The frame as it is written in the stack, without its indent.
   */
  text: string
  /**
   * The function the frame is in.
   */
  name?: string
  /**
   * The file the frame is in, as the stack writes it: a path, or an address such as `file:///app/server.mjs`.
   * Not set for a frame that could not be read.
   */
  file?: string
  /**
   * The line in `file`, counted from 1.
   */
  line?: number
  /**
   * The column in `line`, counted from 1.
   */
  column?: number
  /**
   * Whether the frame belongs to a dependency or to the runtime, not to the code of the app:
   * it mentions `node_modules`, `node:`, `ext:` or a path that starts with `internal/`, or it has no file, as `(<anonymous>)`, `(native)` and `(index 0)`.
   */
  internal?: boolean
}

/**
 * A stack is text from a tool or a model, read while rendering, on the server too.
 * Both limits keep the work, and what is rendered, bounded whatever the text is.
 */
export const MAX_FRAME_LENGTH = 2000
export const MAX_FRAMES = 1000

// Dependencies, and the runtime itself: Node (`node:`, and `internal/` before Node 16) and Deno (`ext:`)
const INTERNAL = /node_modules|\bnode:|\bext:|\(internal\/|^at internal\//
// A frame with no file is the runtime's: `(<anonymous>)`, `(native)` and `(index 0)` of `Promise.all`
const NO_FILE = /\((?:<anonymous>|native|index \d+)\)$/

// Both patterns are alternations of fixed text with no nested repeat, read over a line that is already cut to the limit
function isInternal(text: string) {
  return INTERNAL.test(text) || NO_FILE.test(text)
}

function isDigits(text: string) {
  if (!text.length) return false

  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index)

    if (code < 48 || code > 57) return false
  }

  return true
}

// Reads `file:line:column` from its end, so the time it takes grows with the length of the text and no faster
function parseLocation(location: string) {
  const columnAt = location.lastIndexOf(':')
  const lineAt = columnAt > 0 ? location.lastIndexOf(':', columnAt - 1) : -1

  if (lineAt <= 0) return undefined

  const line = location.slice(lineAt + 1, columnAt)
  const column = location.slice(columnAt + 1)

  if (!isDigits(line) || !isDigits(column)) return undefined

  return { file: location.slice(0, lineAt), line: Number(line), column: Number(column) }
}

function parseFrame(line: string): StackFrame {
  // A line too long to be a frame is not read, and only its start is kept
  if (line.length > MAX_FRAME_LENGTH) {
    const text = `${line.slice(0, MAX_FRAME_LENGTH)}...`

    return { text, internal: isInternal(text) }
  }

  const text = line
  const internal = isInternal(text)

  if (!text.startsWith('at ')) return { text, internal }

  const rest = text.slice(3)

  // `at name (file:line:column)`
  if (rest.endsWith(')')) {
    const open = rest.indexOf(' (')
    const place = open > 0 ? rest.slice(open + 2, -1) : ''
    // `at name (eval at other (file:line:column), <anonymous>:line:column)` holds two places and no file of its own
    const location = place && !place.startsWith('eval at ') ? parseLocation(place) : undefined

    return location ? { text, name: rest.slice(0, open), ...location, internal } : { text, internal }
  }

  // `at file:line:column`, or `at async file:line:column` after an await at the top of a module
  const location = parseLocation(rest.startsWith('async ') ? rest.slice(6) : rest)

  // A line in any other form is kept as it is, so nothing of the stack is lost
  return location ? { text, ...location, internal } : { text, internal }
}

/**
 * A path short enough to stand whole in a suffix, which does not truncate: at most `max` characters,
 * made of its last parts, after `.../`. The file name is always kept, whatever its length.
 */
export function shortenPath(path: string, max = 40) {
  if (path.length <= max) return path

  const parts = path.split(/[\\/]/)
  let kept = parts.pop()!

  while (parts.length && kept.length + parts.at(-1)!.length + 5 <= max) {
    kept = `${parts.pop()}/${kept}`
  }

  return parts.length ? `.../${kept}` : kept
}

function isFrameLine(line: string, indented: boolean) {
  const text = line.trimStart()

  return text.startsWith('at ') && (!indented || text.length < line.length)
}

/**
 * Splits a stack in the V8 format into its error and its frames.
 * The lines before the first frame are the error, which can span several lines.
 * A frame is an indented line that starts with `at `, as V8 prints it, so a line of the error that starts with "at " is not taken for one.
 * Only when no line is indented that way, in a stack whose indent was removed, is a line that starts with `at ` a frame.
 * At most `MAX_FRAMES` frames are read. The lines after them are not read, and those that start with `at ` are counted in `omitted`.
 */
export function parseStack(stack: string): { message: string, frames: StackFrame[], omitted: number } {
  const lines = stack.split('\n')
  const indented = lines.findIndex(line => isFrameLine(line, true))
  const first = indented === -1 ? lines.findIndex(line => isFrameLine(line, false)) : indented

  if (first === -1) {
    return { message: stack.trim(), frames: [], omitted: 0 }
  }

  const frames: StackFrame[] = []

  let omitted = 0

  for (let index = first; index < lines.length; index++) {
    const line = lines[index]!.trim()

    if (!line) continue

    if (frames.length < MAX_FRAMES) frames.push(parseFrame(line))
    // Past the limit a line is not read. It is counted when it is a frame by the test used above, that it starts with `at `,
    // so the lines of a `Caused by:` and of its message are not counted as frames
    else if (line.startsWith('at ')) omitted++
  }

  return { message: lines.slice(0, first).join('\n').trim(), frames, omitted }
}
