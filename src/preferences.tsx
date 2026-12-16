import { useState, useEffect, useLayoutEffect } from 'react'
import { Languages, Sun, Moon, Monitor } from 'lucide-react'
import { translator, type Language, useTranslation } from './i18n'
import { Choice } from './choice'

const languages = ['system', 'en', 'es'] as const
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
  return { language, setLanguage, theme, setTheme, locale, t: translator(locale) }
}

export function Preferences({
  language,
  setLanguage,
  theme,
  setTheme,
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
    </div>
  )
}
