import { fileURLToPath } from 'node:url'
import { addTemplate, addTypeTemplate } from '@nuxt/kit'
import type { NuxtTemplate, NuxtTypeTemplate } from '@nuxt/schema'
import * as theme from './theme'
import type { ThemeOptions } from './theme/types'

const kebabCase = (value: string) => value.replace(/[A-Z]/g, char => `-${char.toLowerCase()}`)

export function getThemeContents(template: unknown, options: ThemeOptions, source?: string) {
  const result = typeof template === 'function' ? template(options) : template

  const variants = Object.entries<Record<string, unknown>>(result.variants || {})
    .filter(([, values]) => Object.keys(values).some(key => key !== 'true' && key !== 'false'))
    .map(([key]) => key)

  let json = JSON.stringify(result, null, 2)

  // Keep variant values in `compoundVariants` and `defaultVariants` typed as their literal union
  for (const variant of variants) {
    json = json.replace(new RegExp(`("${variant}": "[^"]+")`, 'g'), `$1 as typeof ${variant}[number]`)
  }

  const declarations = variants
    .filter(variant => json.includes(`as typeof ${variant}`))
    .map(variant => `const ${variant} = ${JSON.stringify(Object.keys(result.variants[variant]), null, 2)} as const`)

  // For local development, import the theme source so that an edit reaches the dev server.
  // The JSON is kept for its type and so that Tailwind finds the classes in this file
  if (source) {
    return [
      `import template from ${JSON.stringify(source)}`,
      ...declarations,
      `const options = ${JSON.stringify(options, null, 2)}`,
      'const result = typeof template === \'function\' ? (template as Function)(options) : template',
      `const theme = ${json}`,
      'export default result as typeof theme'
    ].join('\n\n')
  }

  return [...declarations, `export default ${json}`].join('\n\n')
}

export function getTemplates(options: ThemeOptions) {
  const templates: NuxtTemplate[] = []
  const names = Object.keys(theme) as (keyof typeof theme)[]

  // Replaced by `false` in the build, as Nuxt UI does with `--uiDev`
  const isDev = process.argv.includes('--agentUiDev')
  const themeDir = isDev ? fileURLToPath(new URL('./theme', import.meta.url)) : undefined

  for (const name of names) {
    templates.push({
      filename: `agent-ui/${kebabCase(name)}.ts`,
      write: true,
      getContents: () => getThemeContents(theme[name], options, themeDir && `${themeDir}/${kebabCase(name)}`)
    })
  }

  templates.push({
    filename: 'agent-ui/index.ts',
    write: true,
    getContents: () => names.map(name => `export { default as ${name} } from './${kebabCase(name)}'`).join('\n')
  })

  templates.push({
    filename: 'agent-ui.css',
    write: true,
    // In development the theme source is scanned too, for classes added after the server started
    getContents: () => ['@source "./agent-ui";', ...(themeDir ? [`@source ${JSON.stringify(themeDir)};`] : []), ''].join('\n')
  })

  // Adds the themes to Nuxt UI's `#build/ui`, which types `ui` in `app.config.ts`
  templates.push({
    filename: 'types/agent-ui.d.ts',
    getContents: () => [
      'import type * as agentUi from \'#build/agent-ui\'',
      '',
      'declare module \'#build/ui\' {',
      ...names.map(name => `  export const ${name}: typeof agentUi.${name}`),
      '}',
      '',
      'export {}',
      ''
    ].join('\n')
  })

  return templates
}

export function addTemplates(options: ThemeOptions) {
  for (const template of getTemplates(options)) {
    if (template.filename!.endsWith('.d.ts')) {
      addTypeTemplate(template as NuxtTypeTemplate)
    } else {
      addTemplate(template)
    }
  }
}
