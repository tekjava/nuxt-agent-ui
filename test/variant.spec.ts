import { describe, it, expect } from 'vitest'
import chatTool from '#build/ui/chat-tool'
import line from '../src/theme/chat-trace-line'

describe('the variant of the line', () => {
  const theme = line({ theme: { transitions: true } } as Parameters<typeof line>[0])

  it('has the classes of the variant of ChatTool, key for key', () => {
    expect(theme.variants.variant).toEqual(chatTool.variants.variant)
  })

  it('is inline by default, as on ChatTool', () => {
    expect(theme.defaultVariants.variant).toBe('inline')
  })

  // In `ChatTool` the icon is an inline block in a box of 16px. Its line box has the line height of the text, 20px,
  // and sits on the baseline, so it ends about 3px under the row. Nothing shows until the row is the last thing
  // in a body that scrolls, which then scrolls by those 3px. As a flex item the icon makes no line box
  it('lays the leading box out as flex, so the icon does not spill under the row, and keeps the rest of ChatTool there', () => {
    expect(theme.slots.leading.split(' ').sort()).toEqual([...chatTool.slots.leading.split(' '), 'flex'].sort())
    expect(theme.slots.leadingIcon).toBe(chatTool.slots.leadingIcon)
  })

  it('shares the body and actions classes of ChatTool under both variants', () => {
    expect(theme.slots.body).toBe(chatTool.slots.body)
    expect(theme.slots.actions).toBe(chatTool.slots.actions)
  })
})
