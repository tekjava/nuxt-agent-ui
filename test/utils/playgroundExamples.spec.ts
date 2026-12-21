import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { pageExamples } from '../../playground/examples'

const page = `<script setup lang="ts">
import type { ChatPlanStep, ChatTraceItem } from 'nuxt-agent-ui'

const titles = ['One', 'Two']

// How far the plan has got
function stepsAt(current: number): ChatPlanStep[] {
  return titles.map((text, index) => ({ text, status: index < current ? 'done' : 'pending' }))
}

const current = ref(0)
const streaming = ref(false)
let timer: ReturnType<typeof setInterval> | undefined

function replay() {
  timer = setInterval(() => current.value++, 1200)
}

onBeforeUnmount(() => clearInterval(timer))

const items: ChatTraceItem[] = [{ text: 'Read a file' }]
</script>

<template>
  <div>
    <ExampleBlock title="Static">
      <UChatPlan text="streaming" :steps="stepsAt(1)" />
    </ExampleBlock>

    <ExampleBlock title="Replay" :replaying="streaming" @replay="replay">
      <UChatPlan :steps="stepsAt(current)" />
    </ExampleBlock>

    <ExampleBlock title="Answer" :reset-disabled="current === 0" @reset="current = 0">
      <UChatPlan :steps="stepsAt(current)" />
    </ExampleBlock>

    <ExampleBlock title="No script">
      <UChatTraceLine text="Created a branch" />
    </ExampleBlock>
  </div>
</template>
`

describe('pageExamples', () => {
  const examples = pageExamples(page)

  it('returns one example per block, by title', () => {
    expect(Object.keys(examples)).toEqual(['Static', 'Replay', 'Answer', 'No script'])
  })

  it('shows the script an example needs and nothing else', () => {
    expect(examples.Static).toBe(`<script setup lang="ts">
import type { ChatPlanStep } from 'nuxt-agent-ui'

const titles = ['One', 'Two']

// How far the plan has got
function stepsAt(current: number): ChatPlanStep[] {
  return titles.map((text, index) => ({ text, status: index < current ? 'done' : 'pending' }))
}
</script>

<template>
  <UChatPlan text="streaming" :steps="stepsAt(1)" />
</template>`)
  })

  it('shows the replay handler of the block and what it touches, down to the hook that cleans up after it', () => {
    expect(examples.Replay).toBe(`<script setup lang="ts">
import type { ChatPlanStep } from 'nuxt-agent-ui'

const titles = ['One', 'Two']

// How far the plan has got
function stepsAt(current: number): ChatPlanStep[] {
  return titles.map((text, index) => ({ text, status: index < current ? 'done' : 'pending' }))
}

const current = ref(0)
const streaming = ref(false)
let timer: ReturnType<typeof setInterval> | undefined

function replay() {
  timer = setInterval(() => current.value++, 1200)
}

onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <UChatPlan :steps="stepsAt(current)" />
  <UButton label="Replay" color="neutral" variant="outline" size="xs" :disabled="streaming" @click="replay" />
</template>`)
  })

  it('adds a plain button for each handler of the block, so the shown code calls what it defines', () => {
    expect(examples.Answer).toContain(`<template>
  <UChatPlan :steps="stepsAt(current)" />
  <UButton label="Reset" color="neutral" variant="outline" size="xs" :disabled="current === 0" @click="current = 0" />
</template>`)
    expect(examples.Static).not.toContain('<UButton')
    expect(examples['No script']).not.toContain('<UButton')
  })

  it('shows the template alone when the example uses nothing from the script', () => {
    expect(examples['No script']).toBe('<template>\n  <UChatTraceLine text="Created a branch" />\n</template>')
  })
})

describe('the playground pages', () => {
  const dir = resolve(process.cwd(), 'playground/app/pages')
  const pages = readdirSync(dir).filter(name => name.startsWith('chat-'))

  it.each(pages)('%s has code for every example', (name) => {
    const source = readFileSync(resolve(dir, name), 'utf8')
    const examples = pageExamples(source)

    expect(Object.keys(examples)).toHaveLength(source.split('<ExampleBlock').length - 1)

    for (const code of Object.values(examples)) {
      expect(code).toMatch(/<template>\n {2}\S[\s\S]*\n<\/template>$/)
    }
  })

  it.each(pages)('%s shows the replay handler of every example that has one, and gives none to a static example', (name) => {
    const source = readFileSync(resolve(dir, name), 'utf8')
    const examples = pageExamples(source)

    for (const part of source.split('<ExampleBlock').slice(1)) {
      const tag = part.slice(0, part.indexOf('>'))
      const title = /title="([^"]*)"/.exec(tag)![1]!
      const handler = /@replay="([a-z]+)/i.exec(tag)?.[1]

      if (handler) {
        expect(examples[title]).toContain(`function ${handler}(`)
        expect(examples[title]).toMatch(new RegExp(`<UButton label="Replay" color="neutral" variant="outline" size="xs" :disabled="[^"]+" @click="${handler}[^"]*" />\\n(?:  <UButton label="Reset"[^\\n]*\\n)?</template>$`))
        expect(tag).not.toContain('static=')
        expect(tag).toContain(':replaying=')
      } else {
        expect(examples[title]).not.toMatch(/function replay/)
      }
    }
  })

  it.each(pages)('%s has no control in its page header: Replay and Reset belong to the examples', (name) => {
    const source = readFileSync(resolve(dir, name), 'utf8')
    const header = /<UPageHeader[^>]*>/.exec(source)![0]

    expect(header.endsWith('/>')).toBe(true)
    expect(header).not.toMatch(/replay|reset|@click|v-model/i)
    expect(source).not.toContain('</UPageHeader>')
    expect(source).not.toContain('label="Replay"')
    expect(source).not.toMatch(/label="Reset/)
  })

  it.each(pages)('%s shows the reset handler of every example that has one, and gives none to a static example', (name) => {
    const source = readFileSync(resolve(dir, name), 'utf8')
    const examples = pageExamples(source)

    for (const part of source.split('<ExampleBlock').slice(1)) {
      const tag = part.slice(0, part.indexOf('>'))
      const handler = /@reset="([a-z]+)/i.exec(tag)?.[1]

      if (handler) {
        expect(examples[/title="([^"]*)"/.exec(tag)![1]!]).toContain(`function ${handler}(`)
        expect(examples[/title="([^"]*)"/.exec(tag)![1]!]).toMatch(new RegExp(`<UButton label="Reset" color="neutral" variant="outline" size="xs" :disabled="[^"]+" @click="${handler}[^"]*" />\\n</template>$`))
        // The condition is the one written on the page, not a negation built around it
        expect(examples[/title="([^"]*)"/.exec(tag)![1]!]).not.toContain(':disabled="!(')
        expect(tag).not.toContain('static=')
        expect(tag).toContain(':reset-disabled=')
      }
    }
  })

  it('gives every Terminal example 576px, wide enough for a line of test output with its duration', () => {
    const source = readFileSync(resolve(dir, 'chat-terminal.vue'), 'utf8')
    const blocks = source.split('<ExampleBlock').slice(1)

    expect(blocks).toHaveLength(9)
    expect(blocks.every(block => block.includes('max-w-xl'))).toBe(true)
    expect(source).not.toContain('max-w-sm')
  })

  it('gives every Questionnaire example the width of the source demo, 448px', () => {
    const source = readFileSync(resolve(dir, 'chat-questionnaire.vue'), 'utf8')
    const tags = source.match(/<UChatQuestionnaire[^>]*>/g)!

    expect(tags).toHaveLength(13)
    expect(tags.every(tag => tag.includes('class="max-w-md"'))).toBe(true)
  })

  it('prints what every Questionnaire example sent in one format: the sent JSON on one line, and nothing before', () => {
    const source = readFileSync(resolve(dir, 'chat-questionnaire.vue'), 'utf8')
    const outputs = source.match(/<pre[^>]*>[^<]*<\/pre>/g)!

    expect(outputs).toHaveLength(8)

    for (const output of outputs) {
      expect(output).toMatch(/^<pre v-(?:else-)?if="[^"]+" class="text-xs text-muted">\{\{ examples\.[a-z]+\.sent \}\}<\/pre>$/)
    }
  })

  it('has a page with two examples that replay, each with its own handler', () => {
    const examples = pageExamples(readFileSync(resolve(dir, 'chat-terminal.vue'), 'utf8'))
    const [first, second] = Object.values(examples).filter(code => /function replay/.test(code))

    expect(first).toContain('function replay(')
    expect(first).not.toContain('function replayTests(')
    expect(second).toContain('function replayTests(')
    expect(second).not.toContain('function replay(')
  })
})
