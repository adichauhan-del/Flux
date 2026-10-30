import React, { useEffect, useState } from 'react'
import { api, type UserSettings } from '../lib/apiClient'
import {
  type ThemePalette,
  type AIPersonality,
  normalizeThemePalette,
  PALETTES,
  ThemeContext,
} from './useTheme'

const THEME_STORAGE_KEY = 'prflux_theme_palette'
const PERSONALITY_STORAGE_KEY = 'prflux_ai_personality'
const BIO_STORAGE_KEY = 'prflux_user_bio'
const AVATAR_STORAGE_KEY = 'prflux_user_avatar'

function applyThemeToDom(theme: ThemePalette) {
  if (typeof document === 'undefined') return
  const normalized = normalizeThemePalette(theme)
  const config = PALETTES[normalized] || PALETTES.midnight_dark
  const root = document.documentElement

  root.setAttribute('data-theme', normalized)
  root.style.setProperty('--theme-primary', config.primary)
  root.style.setProperty('--theme-accent', config.accent)
  root.style.setProperty('--theme-bg-tint', config.lightBg)
  root.style.setProperty('--theme-page-bg', config.pageBg)
  root.style.setProperty('--theme-card-bg', config.cardBg)
  root.style.setProperty('--theme-border', config.borderColor)
  root.style.setProperty('--theme-text-primary', config.textPrimary)
  root.style.setProperty('--theme-text-secondary', config.textSecondary)
  root.style.setProperty('--theme-dark', config.dark)
  root.style.setProperty('--theme-soft', config.soft)
  root.style.setProperty('--theme-ring', config.accent)

  if (config.isDark) {
    root.classList.add('dark-theme-mode')
    root.classList.add('dark')
  } else {
    root.classList.remove('dark-theme-mode')
    root.classList.remove('dark')
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemePalette>(() => {
    if (typeof window === 'undefined') return 'midnight_dark'
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    return normalizeThemePalette(stored)
  })

  const [personality, setPersonalityState] = useState<AIPersonality>(() => {
    if (typeof window === 'undefined') return 'professional'
    const stored = localStorage.getItem(PERSONALITY_STORAGE_KEY) as AIPersonality
    return stored && ['professional', 'friendly', 'genz'].includes(stored) ? stored : 'professional'
  })

  const [bio, setBioState] = useState<string>(() => {
    if (typeof window === 'undefined') return 'Aiming for a top rank in Semester 5 finals'
    return localStorage.getItem(BIO_STORAGE_KEY) || 'Aiming for a top rank in Semester 5 finals'
  })

  const [avatarUrl, setAvatarUrlState] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null
    return localStorage.getItem(AVATAR_STORAGE_KEY) || null
  })

  // Apply CSS custom properties and dark mode class instantly
  useEffect(() => {
    applyThemeToDom(theme)
  }, [theme])

  // Load saved settings from backend on mount
  useEffect(() => {
    api.getUserSettings()
      .then((settings: UserSettings) => {
        if (settings.theme_palette) {
          const normalized = normalizeThemePalette(settings.theme_palette)
          setThemeState(normalized)
          localStorage.setItem(THEME_STORAGE_KEY, normalized)
          applyThemeToDom(normalized)
        }
        if (settings.ai_personality && ['professional', 'friendly', 'genz'].includes(settings.ai_personality)) {
          setPersonalityState(settings.ai_personality as AIPersonality)
          localStorage.setItem(PERSONALITY_STORAGE_KEY, settings.ai_personality)
        }
        if (settings.bio) {
          setBioState(settings.bio)
          localStorage.setItem(BIO_STORAGE_KEY, settings.bio)
        }
        if (settings.avatar_url) {
          setAvatarUrlState(settings.avatar_url)
          localStorage.setItem(AVATAR_STORAGE_KEY, settings.avatar_url)
        }
      })
      .catch(() => {})
  }, [])

  const setTheme = (newTheme: ThemePalette) => {
    const normalized = normalizeThemePalette(newTheme)
    setThemeState(normalized)
    localStorage.setItem(THEME_STORAGE_KEY, normalized)
    applyThemeToDom(normalized)
    api.updateUserSettings({ theme_palette: normalized }).catch(() => {})
  }

  const setPersonality = async (newPersonality: AIPersonality) => {
    setPersonalityState(newPersonality)
    localStorage.setItem(PERSONALITY_STORAGE_KEY, newPersonality)
    try {
      await api.updateAiPersonality(newPersonality)
    } catch (err) {
      console.error('Failed to sync personality to backend:', err)
      throw err
    }
  }

  const setBio = (newBio: string) => {
    setBioState(newBio)
    localStorage.setItem(BIO_STORAGE_KEY, newBio)
    api.updateUserSettings({ bio: newBio }).catch(() => {})
  }

  const setAvatarUrl = (newUrl: string | null) => {
    setAvatarUrlState(newUrl)
    if (newUrl) {
      localStorage.setItem(AVATAR_STORAGE_KEY, newUrl)
    } else {
      localStorage.removeItem(AVATAR_STORAGE_KEY)
    }
    api.updateUserSettings({ avatar_url: newUrl }).catch(() => {})
  }

  const resetToDefaults = async () => {
    const defaultTheme: ThemePalette = 'dreamy_mauve'
    const defaultTone: AIPersonality = 'professional'
    const defaultBio = 'Aiming for a top rank in Semester 5 finals'
    setThemeState(defaultTheme)
    setPersonalityState(defaultTone)
    setBioState(defaultBio)
    setAvatarUrlState(null)
    localStorage.setItem(THEME_STORAGE_KEY, defaultTheme)
    localStorage.setItem(PERSONALITY_STORAGE_KEY, defaultTone)
    localStorage.setItem(BIO_STORAGE_KEY, defaultBio)
    localStorage.removeItem(AVATAR_STORAGE_KEY)
    applyThemeToDom(defaultTheme)
    await api.updateUserSettings({
      theme_palette: defaultTheme,
      ai_personality: defaultTone,
      bio: defaultBio,
      avatar_url: null,
    }).catch(() => {})
  }

  return (
    <ThemeContext.Provider
      value={{
        theme,
        personality,
        bio,
        avatarUrl,
        paletteConfig: PALETTES[theme] || PALETTES.dreamy_mauve,
        setTheme,
        setPersonality,
        setBio,
        setAvatarUrl,
        resetToDefaults,
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}
