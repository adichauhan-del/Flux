import { createContext, useContext } from 'react'

export interface UserProfile {
  uid: string
  email: string
  displayName: string
  photoURL?: string
  major: string
  cohort: string
  learningScore: number
  streak: number
  questionsAnswered: number
  accuracy: number
  studyTime: string
}

export interface AuthContextType {
  user: UserProfile | null
  loading: boolean
  isConfigured: boolean
  signInWithGoogle: (googleAccount?: { email: string; name?: string }) => Promise<void>
  signInWithEmail: (email: string, password: string) => Promise<void>
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>
  resetPassword: (email: string) => Promise<void>
  signOutUser: () => Promise<void>
  updateUserProfile: (updates: Partial<UserProfile>) => void
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
