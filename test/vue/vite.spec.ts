// @vitest-environment node
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, describe, it, expect } from 'vitest'
import agentUi, { AgentUIResolver, withAgentUi } from '../../src/vite'
import icons from '../../src/icons'
import { getTemplates } from '../../src/templates'

describe('withAgentUi', () => {
  it('adds the default icons without overwriting the ones the app set', () => {
    const options = withAgentUi({ ui: { icons: { plan: 'i-lucide-map', loading: 'i-lucide-loader' } } })

    expect(options.ui?.icons).toEqual({ ...icons, plan: 'i-lucide-map', loading: 'i-lucide-loader' })
  })

  it('keeps the other Nuxt UI options', () => {
    const options = withAgentUi({ colorMode: false, ui: { colors: { primary: 'blue' } } })

    expect(options.colorMode).toBe(false)
    expect(options.ui?.colors).toEqual({ primary: 'blue' })
  })

  it('appends the component resolver after the resolvers the app set', () => {
    const own = () => undefined
    const options = withAgentUi({ components: { resolvers: [own] } })
    const resolvers = (options.components as { resolvers: ((name: string) => unknown)[] }).resolvers

    expect(resolvers).toHaveLength(2)
    expect(resolvers[0]).toBe(own)
    expect(resolvers[1]!('UChatTrace')).toMatchObject({ name: 'default' })
  })

  it('leaves component auto-imports off when the app turned them off', () => {
    expect(withAgentUi({ components: false }).components).toBe(false)
  })
})

describe('AgentUIResolver', () => {
  it('resolves the components under the default U prefix', () => {
    const resolve = AgentUIResolver()

    for (const name of ['ChatTrace', 'ChatTraceLine', 'ChatPlan', 'ChatQueue', 'ChatTask', 'ChatTerminal', 'ChatSubagent', 'ChatConfirmation', 'ChatQuestionnaire', 'ChatSources', 'ChatChainOfThought', 'ChatStackTrace', 'ChatTestResults']) {
      const resolved = resolve(`U${name}`)

      expect(resolved?.name).toBe('default')
      expect(resolved?.from.endsWith(`/runtime/components/${name}.vue`)).toBe(true)
      expect(existsSync(resolved!.from)).toBe(true)
    }

    expect(resolve('UButton')).toBeUndefined()
    expect(resolve('ChatTrace')).toBeUndefined()
  })

  it('resolves the components under a custom prefix only', () => {
    const resolve = AgentUIResolver({ prefix: 'Agent' })

    expect(resolve('AgentChatPlan')).toBeDefined()
    expect(resolve('UChatPlan')).toBeUndefined()
  })
})

describe('plugin', () => {
  const root = mkdtempSync(join(tmpdir(), 'nuxt-agent-ui-'))
  const dir = join(root, 'node_modules', '.nuxt-agent-ui')

  afterAll(() => rmSync(root, { recursive: true, force: true }))

  async function config(options?: Parameters<typeof agentUi>[0]) {
    const plugin = agentUi(options)

    return await (plugin.config as (config: object) => Promise<any>)({ root })
  }

  it('writes the theme templates and aliases them', async () => {
    const result = await config()

    expect(result.resolve.alias).toEqual({
      '#build/agent-ui/chat-chain-of-thought.ts': join(dir, 'agent-ui/chat-chain-of-thought.ts'),
      '#build/agent-ui/chat-confirmation.ts': join(dir, 'agent-ui/chat-confirmation.ts'),
      '#build/agent-ui/chat-plan.ts': join(dir, 'agent-ui/chat-plan.ts'),
      '#build/agent-ui/chat-questionnaire.ts': join(dir, 'agent-ui/chat-questionnaire.ts'),
      '#build/agent-ui/chat-queue.ts': join(dir, 'agent-ui/chat-queue.ts'),
      '#build/agent-ui/chat-sources.ts': join(dir, 'agent-ui/chat-sources.ts'),
      '#build/agent-ui/chat-stack-trace.ts': join(dir, 'agent-ui/chat-stack-trace.ts'),
      '#build/agent-ui/chat-subagent.ts': join(dir, 'agent-ui/chat-subagent.ts'),
      '#build/agent-ui/chat-task.ts': join(dir, 'agent-ui/chat-task.ts'),
      '#build/agent-ui/chat-terminal.ts': join(dir, 'agent-ui/chat-terminal.ts'),
      '#build/agent-ui/chat-test-results.ts': join(dir, 'agent-ui/chat-test-results.ts'),
      '#build/agent-ui/chat-trace.ts': join(dir, 'agent-ui/chat-trace.ts'),
      '#build/agent-ui/chat-trace-line.ts': join(dir, 'agent-ui/chat-trace-line.ts'),
      '#build/agent-ui/index.ts': join(dir, 'agent-ui/index.ts'),
      '#build/agent-ui.css': join(dir, 'agent-ui.css')
    })
    expect(readFileSync(join(dir, 'agent-ui.css'), 'utf8')).toBe('@source "./agent-ui";\n')
    expect(readFileSync(join(dir, 'agent-ui/chat-trace-line.ts'), 'utf8')).toContain('transition-colors')
    expect(existsSync(join(dir, 'types'))).toBe(false)
  })

  it('keeps the package out of dependency pre-bundling', async () => {
    const result = await config()

    expect(result.optimizeDeps.exclude).toEqual(['nuxt-agent-ui'])
    expect(result.test.server.deps.inline).toEqual(['nuxt-agent-ui'])
  })

  it('applies theme.transitions', async () => {
    await config({ theme: { transitions: false } })

    expect(readFileSync(join(dir, 'agent-ui/chat-trace-line.ts'), 'utf8')).not.toContain('transition-colors')
  })

  it('resolves theme imports without an extension', () => {
    const plugin = agentUi()
    const resolveId = plugin.resolveId as (id: string) => string | undefined

    expect(resolveId('#build/agent-ui/chat-plan')).toBe('virtual:nuxt-agent-ui-templates/agent-ui/chat-plan.ts')
    expect(resolveId('#build/ui/button')).toBeUndefined()
  })
})

describe('theme templates in development', () => {
  const contents = (filename: string) => getTemplates({ theme: { transitions: true } }).find(template => template.filename === filename)!.getContents!({} as any)

  it('inlines the themes without the --agentUiDev flag', async () => {
    expect(await contents('agent-ui/chat-trace.ts')).toMatch(/^export default \{/)
    expect(await contents('agent-ui.css')).toBe('@source "./agent-ui";\n')
  })

  it('imports the themes from source with the --agentUiDev flag', async () => {
    process.argv.push('--agentUiDev')

    try {
      const theme = await contents('agent-ui/chat-trace-line.ts')
      const source = fileURLToPath(new URL('../../src/theme', import.meta.url))

      expect(theme).toContain(`import template from ${JSON.stringify(`${source}/chat-trace-line`)}`)
      expect(theme).toContain('export default result as typeof theme')
      expect(theme).toContain('"transition-colors"')
      expect(await contents('agent-ui.css')).toBe(`@source "./agent-ui";\n@source ${JSON.stringify(source)};\n`)
    } finally {
      process.argv.pop()
    }
  })
})
