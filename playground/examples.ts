import { readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import ts from 'typescript'
import type { Plugin } from 'vite'

const VIRTUAL_ID = 'virtual:playground-examples'
const BOUND_ATTRIBUTE = /(?:[:@#]|v-)[\w.:-]*="([^"]*)"/g
const INTERPOLATION = /\{\{([\s\S]*?)\}\}/g
const QUOTED = /'[^']*'/g
const IDENTIFIER = /[a-z_$][\w$]*/gi

type Statement = {
  node: ts.Statement
  start: number
  declares: string[]
  uses: Set<string>
}

function bindingNames(name: ts.BindingName): string[] {
  if (ts.isIdentifier(name)) {
    return [name.text]
  }

  return name.elements.flatMap(element => ts.isOmittedExpression(element) ? [] : bindingNames(element.name))
}

function declaredNames(node: ts.Statement): string[] {
  if (ts.isImportDeclaration(node)) {
    const clause = node.importClause
    const bindings = clause?.namedBindings

    return [
      ...(clause?.name ? [clause.name.text] : []),
      ...(bindings && ts.isNamedImports(bindings) ? bindings.elements.map(element => element.name.text) : []),
      ...(bindings && ts.isNamespaceImport(bindings) ? [bindings.name.text] : [])
    ]
  }

  if (ts.isVariableStatement(node)) {
    return node.declarationList.declarations.flatMap(declaration => bindingNames(declaration.name))
  }

  if (ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node) || ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node) || ts.isEnumDeclaration(node)) {
    return node.name ? [node.name.text] : []
  }

  return []
}

function usedNames(statement: ts.Statement): Set<string> {
  const names = new Set<string>()
  const locals = new Set<string>()

  function visit(node: ts.Node) {
    if (ts.isIdentifier(node)) {
      names.add(node.text)
    } else if (ts.isParameter(node) || ts.isVariableDeclaration(node)) {
      // A parameter or a variable inside the statement is not a use of a page level name
      bindingNames(node.name).forEach(name => locals.add(name))
    }

    node.forEachChild(visit)
  }

  visit(statement)

  return new Set([...names].filter(name => !locals.has(name)))
}

function templateNames(template: string): Set<string> {
  const expressions = [...template.matchAll(BOUND_ATTRIBUTE), ...template.matchAll(INTERPOLATION)].map(match => match[1]!)

  return new Set(expressions.flatMap(expression => expression.replace(QUOTED, '').match(IDENTIFIER) ?? []))
}

function importText(node: ts.ImportDeclaration, needed: Set<string>, script: string, start: number): string {
  const bindings = node.importClause?.namedBindings

  if (!bindings || !ts.isNamedImports(bindings) || bindings.elements.every(element => needed.has(element.name.text))) {
    return script.slice(start, node.end)
  }

  const kept = bindings.elements.filter(element => needed.has(element.name.text)).map(element => element.getText())
  const type = node.importClause?.isTypeOnly ? ' type' : ''

  return `import${type} { ${kept.join(', ')} } from ${node.moduleSpecifier.getText()}`
}

function dedent(text: string): string {
  const lines = text.split('\n')
  const indent = Math.min(...lines.filter(line => line.trim()).map(line => line.search(/\S/)))

  return lines.map(line => line.slice(indent)).join('\n').trim()
}

function scriptFor(script: string, statements: Statement[], markup: string): string {
  const declared = new Set(statements.flatMap(statement => statement.declares))
  const needed = new Set([...templateNames(markup)].filter(name => declared.has(name)))
  const included = new Set<Statement>()

  for (let size = -1; size !== included.size + needed.size;) {
    size = included.size + needed.size

    for (const statement of statements) {
      const wanted = statement.declares.length
        ? statement.declares.some(name => needed.has(name))
        // A statement that declares nothing, such as a lifecycle hook, belongs to whatever it touches
        : [...statement.uses].some(name => needed.has(name) && !ts.isImportDeclaration(statement.node))

      if (wanted && !included.has(statement)) {
        included.add(statement)

        // An import names only itself, and taking those names as needed would keep every specifier
        if (!ts.isImportDeclaration(statement.node)) {
          statement.uses.forEach(name => declared.has(name) && needed.add(name))
        }
      }
    }
  }

  let text = ''
  let previous: Statement | undefined

  for (const statement of statements.filter(statement => included.has(statement))) {
    const body = ts.isImportDeclaration(statement.node)
      ? importText(statement.node, needed, script, statement.start)
      : script.slice(statement.start, statement.node.end)
    const adjacent = previous && !/\n\s*\n/.test(script.slice(previous.node.end, statement.start)) && statements.indexOf(statement) === statements.indexOf(previous) + 1

    text += (previous ? (adjacent ? '\n' : '\n\n') : '') + body
    previous = statement
  }

  return text
}

// `ExampleBlock` draws the Replay and Reset buttons, so the code of an example gets a plain button for each handler
// its block is given: copied code then has something that calls them
function controlsFor(tag: string): string[] {
  const bound = (name: string) => new RegExp(`${name}="([^"]*)"`).exec(tag)?.[1]
  const button = (label: string, click: string, disabled?: string) => `<UButton label="${label}" color="neutral" variant="outline" size="xs"${disabled ? ` :disabled="${disabled}"` : ''} @click="${click}" />`
  const replay = bound('@replay')
  const reset = bound('@reset')

  return [
    ...(replay ? [button('Replay', replay, bound(':replaying'))] : []),
    ...(reset ? [button('Reset', reset, bound(':reset-disabled'))] : [])
  ]
}

/**
 * The code of every example of a playground page, by the title of its `ExampleBlock`: the markup of the example and the part of the page's script it needs.
 */
export function pageExamples(source: string): Record<string, string> {
  const script = /<script setup[^>]*>\n([\s\S]*?)<\/script>/.exec(source)?.[1] ?? ''
  const file = ts.createSourceFile('page.ts', script, ts.ScriptTarget.Latest, true)
  const statements: Statement[] = file.statements.map((node) => {
    const comment = ts.getLeadingCommentRanges(script, node.getFullStart())?.[0]

    return { node, start: comment?.pos ?? node.getStart(file), declares: declaredNames(node), uses: usedNames(node) }
  })
  const examples: Record<string, string> = {}

  for (const part of source.split('<ExampleBlock').slice(1)) {
    const title = /title="([^"]*)"/.exec(part.slice(0, part.indexOf('>')))?.[1]

    if (title === undefined) {
      continue
    }

    const tag = part.slice(0, part.indexOf('>') + 1)
    const template = [dedent(part.slice(part.indexOf('>') + 1, part.indexOf('</ExampleBlock>'))), ...controlsFor(tag)].join('\n')
    // What the block itself is bound to belongs to the example too: its replay handler and what that touches
    const code = scriptFor(script, statements, `${tag}${template}`)
    const markup = `<template>\n${template.split('\n').map(line => line ? `  ${line}` : line).join('\n')}\n</template>`

    examples[title] = code ? `<script setup lang="ts">\n${code}\n</script>\n\n${markup}` : markup
  }

  return examples
}

/**
 * Serves the examples of every page as `virtual:playground-examples`, read from the page files so the code shown cannot drift from what is rendered.
 */
export function playgroundExamples(pages: string): Plugin {
  return {
    name: 'playground-examples',
    resolveId(id) {
      return id === VIRTUAL_ID ? `\0${VIRTUAL_ID}` : undefined
    },
    load(id) {
      if (id !== `\0${VIRTUAL_ID}`) {
        return
      }

      const examples: Record<string, Record<string, string>> = {}

      for (const name of readdirSync(pages).filter(name => name.endsWith('.vue'))) {
        const path = join(pages, name)

        this.addWatchFile(path)
        examples[basename(name, '.vue')] = pageExamples(readFileSync(path, 'utf8'))
      }

      return `export default ${JSON.stringify(examples)}`
    }
  }
}
