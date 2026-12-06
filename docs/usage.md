# Usage

## Installation

```bash
pnpm add vue-shiki-input vue shiki @vueuse/core
```

## Usage

The editor layers its input and highlighted code, so give it an explicit
height and import its stylesheet. No utility CSS framework is required.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { VueShikiInput } from 'vue-shiki-input'
import 'vue-shiki-input/style.css'

const text = ref('const a = 1;')
</script>

<template>
  <VueShikiInput
    v-model="text"
    style="width: 100%; max-width: 40rem; height: 16rem"
    :code-to-html-options="{ lang: 'javascript', theme: 'vitesse-dark' }"
    :offset="{ x: 12, y: 12 }"
    auto-background
    line-numbers
  />
</template>
```

## Props

```ts
interface VueShikiInputProps {
  /**
   * The code to be edited
   */
  modelValue: string
  /**
   * Disabled editor, will only render code
   */
  disabled?: boolean
  /**
   * Loading state, you should use v-model:loading to bind this prop
   */
  loading?: boolean
  /**
   * Automatically set background color based on the theme
   * @default false
   */
  autoBackground?: boolean
  /**
   * Preload languages, you can ignore this if you don't need to preload languages
   */
  langs?: (LanguageInput | string)[]
  /**
   * Preload themes, you can ignore this if you don't need to preload languages
   */
  themes?: (ThemeInput | string)[]
  /**
   * Same as codeToHTML props in shiki
   */
  codeToHtmlOptions?: CodeToHastOptions
  /**
   * Show line numbers
   */
  lineNumbers?: boolean
  /**
   * Line numbers color
   */
  lineNumbersColor?: string
  /**
   * CSS classes for the textarea and highlighted-code layer, respectively
   */
  styles?: {
    textareaClass?: string
    codeClass?: string
  }
  /**
   * Skip loading bundled themes and languages
   * Skip fetching the built-in Shiki language and theme registry.
   */
  skipLoadShikiBundled?: boolean
  /**
   * Editor padding in pixels: x is horizontal and y is vertical.
   */
  offset?: {
    x: number
    y: number
  }
  /**
   * Required when use customTheme, and cannot detect dark theme automatically (by type in theme)
   */
  darkTheme?: boolean
}
```
