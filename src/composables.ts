import type {
  HighlighterCore,
  LanguageRegistration,
  ThemeRegistration,
  ThemeRegistrationResolved,
} from 'shiki'
import type { Ref } from 'vue'
import type { ResolvedVueShikiInputProps } from './types'
import { watchDebounced } from '@vueuse/core'
import { computed, ref, shallowRef, watchEffect } from 'vue'
import {
  currentLangLoaded,
  currentThemeLoaded,
  getCurrentTheme,
  loadHighlighter,
  loadLanguages,
  loadThemes,
} from './utils'

export function useHighlight(input: Ref<string | undefined>, props: Ref<ResolvedVueShikiInputProps>) {
  const preloading = ref(false)
  const loadingOnDemand = ref(false)
  const loadingToHTML = ref(false)
  const highlightedHtml = ref<string | null>(null)
  const highlighter = shallowRef<HighlighterCore>()

  loadHighlighter({
    skipLoadShikiBundled: props.value.skipLoadShikiBundled,
  })
    .then(h => highlighter.value = h)
    .catch(console.error)

  const propsThemes = computed(() => props.value.themes ?? [])
  const propsLangs = computed(() => props.value.langs ?? [])
  const propsCodeToHtmlOptions = computed(() => props.value.codeToHtmlOptions ?? {})

  // Preload logic
  watchEffect(async (onCleanup) => {
    const engine = highlighter.value
    if (props.value.skipLoadShikiBundled || !engine || !propsThemes.value.length || !propsLangs.value.length) {
      preloading.value = false
      return
    }

    let active = true
    onCleanup(() => {
      active = false
    })
    preloading.value = true

    const [builtinThemes, customThemes] = propsThemes.value.reduce<[string[], ThemeRegistration[]]>((acc, t) => {
      if (!t)
        return acc
      if (typeof t === 'string')
        acc[0].push(t)
      else
        acc[1].push(t as ThemeRegistration)
      return acc
    }, [[], []])

    const [builtinLanguages, customLanguages] = propsLangs.value.reduce<[string[], LanguageRegistration[]]>((acc, t) => {
      if (!t)
        return acc
      if (typeof t === 'string')
        acc[0].push(t)
      else
        acc[1].push(t as LanguageRegistration)
      return acc
    }, [[], []])

    try {
      const [themes, langs] = await Promise.all([
        loadThemes(builtinThemes),
        loadLanguages(builtinLanguages),
      ])

      if (active) {
        await Promise.all([
          engine.loadTheme(...customThemes, ...themes),
          engine.loadLanguage(...customLanguages, ...langs),
        ])
      }
    }
    catch (error) {
      if (active)
        console.error(error)
    }
    finally {
      if (active)
        preloading.value = false
    }
  })

  watchDebounced(() => [input.value, propsCodeToHtmlOptions.value, highlighter.value, preloading.value] as const, async (
    [code, options, engine, preloading],
    _oldValue,
    onCleanup,
  ) => {
    let active = true
    onCleanup(() => {
      active = false
    })

    // Null is a separate render state; only Shiki's output may become markup.
    highlightedHtml.value = null
    loadingOnDemand.value = false
    if (!engine || preloading)
      return

    try {
      const { loaded: themeLoaded, id: themeId } = currentThemeLoaded(engine, options)
      const { loaded: langLoaded, id: langId } = currentLangLoaded(engine, options)
      if (!themeId)
        return

      // A downloaded grammar or theme still needs to be registered with this highlighter.
      const tasks: Promise<unknown>[] = []
      if (!themeLoaded)
        tasks.push(loadThemes([themeId]).then(themes => engine.loadTheme(...themes)))
      if (langId && !langLoaded)
        tasks.push(loadLanguages([langId]).then(langs => engine.loadLanguage(...langs)))

      if (tasks.length) {
        loadingOnDemand.value = true
        await Promise.all(tasks)
      }

      if (active) {
        loadingToHTML.value = true
        highlightedHtml.value = engine.codeToHtml(code ?? '', options)
      }
    }
    catch (error) {
      if (active)
        console.error(error)
    }
    finally {
      if (active) {
        loadingOnDemand.value = false
        loadingToHTML.value = false
      }
    }
  }, { immediate: true })

  const background = ref<{ color: string, type: ThemeRegistrationResolved['type'] } | null>(null)

  watchEffect(() => {
    if (!highlighter.value || !props.value || !props.value.autoBackground || preloading.value || loadingOnDemand.value)
      return
    const { loaded } = currentLangLoaded(highlighter.value, props.value.codeToHtmlOptions)
    if (!loaded || !currentThemeLoaded(highlighter.value, props.value.codeToHtmlOptions).loaded)
      return
    const theme = getCurrentTheme(props.value.codeToHtmlOptions, highlighter.value)
    if (!theme)
      return
    const color = theme.bg
    const type = theme.type
    if (!color || !color.trim().length) {
      background.value = null
      return
    }
    background.value = { color, type }
  })

  return {
    loading: computed(() => preloading.value || loadingOnDemand.value || loadingToHTML.value),
    highlightedHtml,
    background,
  }
}
