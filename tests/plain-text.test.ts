import { describe, expect, it, vi } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { VueShikiInput } from '../src/component'

vi.mock(import('../src/utils'), async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    loadHighlighter: () => new Promise<never>(() => {}),
  }
})

describe('plain editor text before highlighting is ready', () => {
  it.each([false, true])('renders literal code with disabled=%s', async (disabled) => {
    const modelValue = 'const values: Array<number> = []\nconst label = "A & B"'
    const html = await renderToString(createSSRApp({
      render: () => h(VueShikiInput, { disabled, modelValue }),
    }))

    expect(html).toContain('Array&lt;number&gt;')
    expect(html).toContain('A &amp; B')
    expect(html).not.toContain('Array<number>')
    expect(html.includes('<textarea')).toBe(!disabled)
  })
})
