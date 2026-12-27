import { useState, useEffect, useLayoutEffect } from 'react'
import { MousePointerClick, MoveLeft, Languages, Sun, Moon, Monitor, Repeat2, Sparkle, Sword, CircleDot } from 'lucide-react'
import { translator, type Language, useTranslation } from './i18n'
import { Choice } from './choice'
import type { ClickEffect } from './dial'

const languages = ['system', 'en', 'es'] as const
const backModes = ['auto', 'swipe', 'button'] as const
export type BackMode = (typeof backModes)[number]
const themes = ['system', 'light', 'dark'] as const
function usePreference<T extends string>(key: string, options: readonly T[]) {
  const [value, set] = useState<T>(() => {
    try {
      return options.find((v) => v === localStorage.getItem(key)) ?? options[0]
    } catch {
      return options[0]
    }
  })
  function change(next: T) {
    set(next)
    try {
      localStorage.setItem(key, next)
    } catch {
      /* Still apply the setting for this session. */
    }
  }
  return [value, change] as const
}

export function usePreferences() {
  const [language, setLanguage] = usePreference('shadowclick.language', languages)
  const [theme, setTheme] = usePreference('shadowclick.theme', themes)
  const [backMode, setBackMode] = usePreference('shadowclick.backMode', backModes)
  const [effect, setEffect] = usePreference<ClickEffect>('shadowclick.effect', [
    'alternate',
    'shuriken',
    'kunai',
    'pulse',
  ])
  const [media] = useState(() => matchMedia('(prefers-color-scheme: dark)'))
  const [dark, setDark] = useState(media.matches)
  useEffect(() => {
    const refresh = () => setDark(media.matches)
    media.addEventListener('change', refresh)
    return () => media.removeEventListener('change', refresh)
  }, [media])
  const system = window.desktop?.locale ?? navigator.language
  const locale: Language =
    language === 'system' ? (/^es(-|$)/i.test(system) ? 'es' : 'en') : language
  const appearance = theme === 'system' ? (dark ? 'dark' : 'light') : theme
  useLayoutEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dataset.theme = appearance
    void window.desktop?.appearance?.(locale, appearance)
  }, [locale, appearance])
  return {
    language,
    setLanguage,
    theme,
    setTheme,
    effect,
    setEffect,
    backMode,
    setBackMode,
    locale,
    appearance,
    t: translator(locale),
  }
}

export function Preferences({
  language,
  setLanguage,
  theme,
  setTheme,
  effect,
  setEffect,
  backMode,
  setBackMode,
}: ReturnType<typeof usePreferences>) {
  const t = useTranslation()
  const names = {
    system: t('Sistema'),
    es: 'Español',
    en: 'English',
    light: t('Claro'),
    dark: t('Oscuro'),
  }
  const icons = { system: Monitor, light: Sun, dark: Moon, es: Languages, en: Languages }
  return (
    <div className="preferences">
      <Choice
        label={t('Idioma')}
        options={languages.map((value) => ({
          value,
          text: names[value],
          icon: icons[value],
          lang: value === 'system' ? undefined : value,
        }))}
        value={language}
        onChange={setLanguage}
      />
      <Choice
        label={t('Tema')}
        options={themes.map((value) => ({ value, text: names[value], icon: icons[value] }))}
        value={theme}
        onChange={setTheme}
      />
      <Choice<BackMode>
        label={t('Retroceder')}
        options={[
          { value: 'auto', text: t('Automático'), icon: Monitor },
          { value: 'swipe', text: t('Deslizar'), icon: MoveLeft },
          { value: 'button', text: t('Botón'), icon: MousePointerClick },
        ]}
        value={backMode}
        onChange={setBackMode}
      />
      <Choice<ClickEffect>
        label={t('Efecto de clic')}
        options={[
          { value: 'alternate', text: t('Alternar armas'), icon: Repeat2 },
          { value: 'shuriken', text: 'Shurikens', icon: Sparkle },
          { value: 'kunai', text: t('Kunáis'), icon: Sword },
          { value: 'pulse', text: t('Solo pulso'), icon: CircleDot },
        ]}
        value={effect}
        onChange={setEffect}
      />
    </div>
  )
}
