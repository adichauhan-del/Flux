import { createContext, useContext } from 'react'

export type ThemePalette =
  | 'dreamy_mauve'
  | 'forest_sage'
  | 'royal_purple'
  | 'deep_ocean'
  | 'azure_sky'
  | 'midnight_dark'

export type AIPersonality = 'professional' | 'friendly' | 'genz'

export interface PaletteConfig {
  id: ThemePalette
  name: string
  description: string
  primary: string
  accent: string
  lightBg: string
  pageBg: string
  cardBg: string
  borderColor: string
  textPrimary: string
  textSecondary: string
  dark: string
  soft: string
  isDark: boolean
  swatches: string[]
  swatchColors: [string, string, string]
}

export function normalizeThemePalette(key: string | null | undefined): ThemePalette {
  if (!key) return 'dreamy_mauve'
  const clean = key.trim().toLowerCase().replace(/-/g, '_')

  if (clean === 'midnight' || clean === 'midnight_dark') return 'midnight_dark'
  if (clean === 'dreamy_mauve' || clean === 'dreamy' || clean === 'mauve') return 'dreamy_mauve'
  if (clean === 'forest_sage' || clean === 'sage') return 'forest_sage'
  if (clean === 'royal_purple' || clean === 'purple') return 'royal_purple'
  if (clean === 'deep_ocean') return 'deep_ocean'
  if (clean === 'azure_sky' || clean === 'azure') return 'azure_sky'

  // Graceful fallback for any old/other keys (indigo, ocean, sunset, forest, lavender)
  return 'dreamy_mauve'
}

export const PALETTES: Record<ThemePalette, PaletteConfig> = {
  // Image 1: Mauve Palette (#190019, #2B124C, #522B5B, #854F6C, #DFB6B2, #FBE4D8)
  dreamy_mauve: {
    id: 'dreamy_mauve',
    name: 'Dreamy Mauve',
    description: 'Aubergine and velvet mauve with warm dusty rose and cream tint',
    primary: '#522B5B',
    accent: '#854F6C',
    lightBg: '#FBE4D8',
    pageBg: '#FBE4D8',
    cardBg: '#ffffff',
    borderColor: '#DFB6B2',
    textPrimary: '#190019',
    textSecondary: '#522B5B',
    dark: '#190019',
    soft: '#DFB6B2',
    isDark: false,
    swatches: ['#190019', '#2B124C', '#522B5B', '#854F6C', '#DFB6B2', '#FBE4D8'],
    swatchColors: ['#522B5B', '#854F6C', '#FBE4D8'],
  },

  // Image 4: Forest Sage (#0F2A1D, #375534, #6B9071, #AEC3B0, #E3EED4)
  forest_sage: {
    id: 'forest_sage',
    name: 'Forest Sage',
    description: 'Deep woodland pine with calming eucalyptus sage and matcha tint',
    primary: '#375534',
    accent: '#6B9071',
    lightBg: '#E3EED4',
    pageBg: '#E3EED4',
    cardBg: '#ffffff',
    borderColor: '#AEC3B0',
    textPrimary: '#0F2A1D',
    textSecondary: '#375534',
    dark: '#0F2A1D',
    soft: '#AEC3B0',
    isDark: false,
    swatches: ['#0F2A1D', '#375534', '#6B9071', '#AEC3B0', '#E3EED4'],
    swatchColors: ['#375534', '#6B9071', '#E3EED4'],
  },

  // Image 2: Royal Purple (#49225B, #6E3482, #A56ABD, #E7DBEF, #F5EBFA)
  royal_purple: {
    id: 'royal_purple',
    name: 'Royal Purple',
    description: 'Regal amethyst violet with luminous orchid lilac and soft frost tint',
    primary: '#6E3482',
    accent: '#A56ABD',
    lightBg: '#F5EBFA',
    pageBg: '#F5EBFA',
    cardBg: '#ffffff',
    borderColor: '#E7DBEF',
    textPrimary: '#49225B',
    textSecondary: '#6E3482',
    dark: '#49225B',
    soft: '#E7DBEF',
    isDark: false,
    swatches: ['#49225B', '#6E3482', '#A56ABD', '#E7DBEF', '#F5EBFA'],
    swatchColors: ['#6E3482', '#A56ABD', '#F5EBFA'],
  },

  // Image 3: Deep Ocean (#021024, #052659, #5483B3, #7DA0CA, #C1E8FF)
  deep_ocean: {
    id: 'deep_ocean',
    name: 'Deep Ocean',
    description: 'Abyss navy depths with oceanic mist, steel blue, and ice tint',
    primary: '#052659',
    accent: '#5483B3',
    lightBg: '#C1E8FF',
    pageBg: '#C1E8FF',
    cardBg: '#ffffff',
    borderColor: '#7DA0CA',
    textPrimary: '#021024',
    textSecondary: '#052659',
    dark: '#021024',
    soft: '#7DA0CA',
    isDark: false,
    swatches: ['#021024', '#052659', '#5483B3', '#7DA0CA', '#C1E8FF'],
    swatchColors: ['#052659', '#5483B3', '#C1E8FF'],
  },

  // Image 5: Azure Sky (#AED5F5, #367ADF, #4FACE5, #394988, #353A4C)
  azure_sky: {
    id: 'azure_sky',
    name: 'Azure Sky',
    description: 'Vibrant azure daylight with fresh sky cerulean and icy blue tint',
    primary: '#367ADF',
    accent: '#4FACE5',
    lightBg: '#AED5F5',
    pageBg: '#AED5F5',
    cardBg: '#ffffff',
    borderColor: '#7EBDF0',
    textPrimary: '#353A4C',
    textSecondary: '#367ADF',
    dark: '#353A4C',
    soft: '#AED5F5',
    isDark: false,
    swatches: ['#353A4C', '#394988', '#367ADF', '#4FACE5', '#AED5F5'],
    swatchColors: ['#367ADF', '#4FACE5', '#AED5F5'],
  },

  // Midnight Dark (App-wide Dark Mode)
  midnight_dark: {
    id: 'midnight_dark',
    name: 'Midnight Dark',
    description: 'Near-black full dark mode with luminous purple accents',
    primary: '#7F77DD',
    accent: '#7F77DD',
    lightBg: '#242238',
    pageBg: '#121212',
    cardBg: '#1a1a1a',
    borderColor: '#333333',
    textPrimary: '#f0f0f0',
    textSecondary: '#a0a0a0',
    dark: '#0d0d0d',
    soft: '#333333',
    isDark: true,
    swatches: ['#0d0d0d', '#121212', '#1a1a1a', '#242238', '#7F77DD'],
    swatchColors: ['#7F77DD', '#1a1a1a', '#0d0d0d'],
  },
}

export interface ThemeContextType {
  theme: ThemePalette
  personality: AIPersonality
  bio: string
  avatarUrl: string | null
  paletteConfig: PaletteConfig
  setTheme: (theme: ThemePalette) => void
  setPersonality: (personality: AIPersonality) => Promise<void> | void
  setBio: (bio: string) => void
  setAvatarUrl: (url: string | null) => void
  resetToDefaults: () => Promise<void>
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}
