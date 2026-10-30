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
  if (!key) return 'midnight_dark'
  const clean = key.trim().toLowerCase().replace(/-/g, '_')

  if (clean === 'midnight' || clean === 'midnight_dark') return 'midnight_dark'
  if (clean === 'dreamy_mauve' || clean === 'dreamy' || clean === 'mauve') return 'dreamy_mauve'
  if (clean === 'forest_sage' || clean === 'sage') return 'forest_sage'
  if (clean === 'royal_purple' || clean === 'purple') return 'royal_purple'
  if (clean === 'deep_ocean') return 'deep_ocean'
  if (clean === 'azure_sky' || clean === 'azure') return 'azure_sky'

  return 'midnight_dark'
}

export const PALETTES: Record<ThemePalette, PaletteConfig> = {
  // 1. Midnight Dark (Developer Obsidian Pro — Signature Dark Mode)
  midnight_dark: {
    id: 'midnight_dark',
    name: 'Obsidian Midnight (Dark Pro)',
    description: 'Deep space obsidian canvas with luminous indigo and violet accents',
    primary: '#6366F1',
    accent: '#8B5CF6',
    lightBg: '#1E293B',
    pageBg: '#090D16',
    cardBg: '#111827',
    borderColor: 'rgba(255, 255, 255, 0.09)',
    textPrimary: '#F8FAFC',
    textSecondary: '#94A3B8',
    dark: '#05070C',
    soft: '#1E293B',
    isDark: true,
    swatches: ['#090D16', '#111827', '#1E293B', '#6366F1', '#8B5CF6', '#F8FAFC'],
    swatchColors: ['#6366F1', '#111827', '#090D16'],
  },

  // 2. Dreamy Mauve (Clean Studio with Deep Aubergine & Velvet Violet)
  dreamy_mauve: {
    id: 'dreamy_mauve',
    name: 'Velvet Mauve (Studio)',
    description: 'Crisp studio canvas with deep aubergine headers and luminous orchid accents',
    primary: '#7E22CE',
    accent: '#A855F7',
    lightBg: '#FAF5FF',
    pageBg: '#F8FAFC',
    cardBg: '#ffffff',
    borderColor: '#E2E8F0',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    dark: '#1E1B4B',
    soft: '#F3E8FF',
    isDark: false,
    swatches: ['#1E1B4B', '#7E22CE', '#A855F7', '#F3E8FF', '#F8FAFC', '#0F172A'],
    swatchColors: ['#7E22CE', '#A855F7', '#F8FAFC'],
  },

  // 3. Forest Sage (Clean Studio with Deep Emerald & Cyber Mint)
  forest_sage: {
    id: 'forest_sage',
    name: 'Emerald Sage (Studio)',
    description: 'Crisp studio canvas with deep forest pine and vibrant emerald accents',
    primary: '#059669',
    accent: '#10B981',
    lightBg: '#ECFDF5',
    pageBg: '#F8FAFC',
    cardBg: '#ffffff',
    borderColor: '#E2E8F0',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    dark: '#064E3B',
    soft: '#D1FAE5',
    isDark: false,
    swatches: ['#064E3B', '#059669', '#10B981', '#D1FAE5', '#F8FAFC', '#0F172A'],
    swatchColors: ['#059669', '#10B981', '#F8FAFC'],
  },

  // 4. Royal Purple (Clean Studio with Deep Amethyst)
  royal_purple: {
    id: 'royal_purple',
    name: 'Royal Purple (Studio)',
    description: 'Crisp studio canvas with regal amethyst violet and vibrant lilac',
    primary: '#6D28D9',
    accent: '#8B5CF6',
    lightBg: '#F5F3FF',
    pageBg: '#F8FAFC',
    cardBg: '#ffffff',
    borderColor: '#E2E8F0',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    dark: '#2E1065',
    soft: '#EDE9FE',
    isDark: false,
    swatches: ['#2E1065', '#6D28D9', '#8B5CF6', '#EDE9FE', '#F8FAFC', '#0F172A'],
    swatchColors: ['#6D28D9', '#8B5CF6', '#F8FAFC'],
  },

  // 5. Deep Ocean (Clean Studio with Abyss Navy & Sky Blue)
  deep_ocean: {
    id: 'deep_ocean',
    name: 'Oceanic Blue (Studio)',
    description: 'Crisp studio canvas with deep navy headers and vivid electric cyan',
    primary: '#0284C7',
    accent: '#0EA5E9',
    lightBg: '#F0F9FF',
    pageBg: '#F8FAFC',
    cardBg: '#ffffff',
    borderColor: '#E2E8F0',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    dark: '#0C4A6E',
    soft: '#E0F2FE',
    isDark: false,
    swatches: ['#0C4A6E', '#0284C7', '#0EA5E9', '#E0F2FE', '#F8FAFC', '#0F172A'],
    swatchColors: ['#0284C7', '#0EA5E9', '#F8FAFC'],
  },

  // 6. Azure Sky (Clean Studio with Electric Sapphire)
  azure_sky: {
    id: 'azure_sky',
    name: 'Sapphire Azure (Studio)',
    description: 'Crisp studio canvas with deep royal sapphire and electric blue accents',
    primary: '#2563EB',
    accent: '#3B82F6',
    lightBg: '#EFF6FF',
    pageBg: '#F8FAFC',
    cardBg: '#ffffff',
    borderColor: '#E2E8F0',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    dark: '#1E3A8A',
    soft: '#DBEAFE',
    isDark: false,
    swatches: ['#1E3A8A', '#2563EB', '#3B82F6', '#DBEAFE', '#F8FAFC', '#0F172A'],
    swatchColors: ['#2563EB', '#3B82F6', '#F8FAFC'],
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
