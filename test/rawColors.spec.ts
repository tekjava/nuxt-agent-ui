import { readdirSync, readFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

// Every color in `src/` goes through a Nuxt UI semantic token, so that an app's theme and its dark mode reach it.
// `neutral` with a shade is a palette class too: the semantic tokens (`text-muted`, `bg-elevated`, `border-default`) stand in for it

const palette = ['red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose', 'slate', 'gray', 'zinc', 'neutral', 'stone', 'taupe', 'mauve', 'mist', 'olive']
const utilities = ['text', 'bg', 'border', 'border-[xytrblse]', 'ring', 'ring-offset', 'inset-ring', 'outline', 'fill', 'stroke', 'from', 'via', 'to', 'divide', 'decoration', 'shadow', 'inset-shadow', 'drop-shadow', 'text-shadow', 'accent', 'caret', 'placeholder']

const rules: [string, RegExp][] = [
  ['a palette class', new RegExp(`(?<![\\w-])(?:${utilities.join('|')})-(?:(?:${palette.join('|')})-\\d{2,3}|black|white)(?![\\w-])`, 'g')],
  ['a palette variable', new RegExp(`--color-(?:(?:${palette.join('|')})-\\d{2,3}|black|white)(?![\\w-])`, 'g')],
  ['a hex color', /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/gi],
  ['a color function', /(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/gi]
]

function findRawColors(text: string) {
  return rules.flatMap(([name, rule]) => [...text.matchAll(rule)].map(match => `${name}: ${match[0]}`))
}

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(dir, entry.name)

    return entry.isDirectory() ? listFiles(path) : [path]
  })
}

describe('raw colors', () => {
  it.each([
    ['text-red-500', 'a palette class: text-red-500'],
    ['hover:bg-zinc-100/50', 'a palette class: bg-zinc-100'],
    ['dark:border-s-neutral-800', 'a palette class: border-s-neutral-800'],
    ['ring-offset-blue-50', 'a palette class: ring-offset-blue-50'],
    ['bg-white', 'a palette class: bg-white'],
    ['text-black/80', 'a palette class: text-black'],
    ['var(--color-emerald-500)', 'a palette variable: --color-emerald-500'],
    ['text-[#0f0]', 'a hex color: #0f0'],
    ['color: #1A2B3C;', 'a hex color: #1A2B3C'],
    ['bg-[#00000080]', 'a hex color: #00000080'],
    ['rgb(0 0 0 / 50%)', 'a color function: rgb('],
    ['rgba(0, 0, 0, 0.5)', 'a color function: rgba('],
    ['oklch(70% 0.1 200)', 'a color function: oklch('],
    ['hsl(200 50% 50%)', 'a color function: hsl(']
  ])('finds %s', (text, found) => {
    expect(findRawColors(text)).toEqual([found])
  })

  it.each([
    'text-muted bg-elevated/50 border-default text-highlighted bg-inverted',
    'text-primary border-primary/50 bg-error/10 outline-primary/25 ring-accented',
    'bg-transparent text-start border-s to-transparent',
    'border-${color}/50 bg-${color}/10',
    'var(--ui-primary) var(--ui-text-muted) color-mix(in oklab, var(--ui-primary) 25%, transparent)',
    '<template #default> <template #actions> <template #badge>',
    'import theme from \'#build/agent-ui/chat-plan\'',
    'text-[10px] size-5 gap-2 calc(--spacing(2)-1px)'
  ])('leaves %s', (text) => {
    expect(findRawColors(text)).toEqual([])
  })

  it('finds none in src', () => {
    const src = resolve(process.cwd(), 'src')
    const files = listFiles(src)
    const found = files.flatMap(file => findRawColors(readFileSync(file, 'utf8')).map(color => `${relative(process.cwd(), file)}: ${color}`))

    expect(files.length).toBeGreaterThan(30)
    expect(found).toEqual([])
  })
})
