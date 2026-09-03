import React, { useEffect, useState } from 'react'
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth'
import { auth, googleProvider, isFirebaseConfigured } from '../lib/firebase'
import { AuthContext, type UserProfile } from './useAuth'

const GOOGLE_USER_KEY = 'prflux_google_user'
const LOCAL_ACCOUNTS_KEY = 'prflux_local_accounts'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isFirebaseConfigured()
  const [user, setUser] = useState<UserProfile | null>(() => {
    if (typeof window === 'undefined') return null
    const saved = localStorage.getItem(GOOGLE_USER_KEY)
    if (saved) {
      try {
        return JSON.parse(saved)
      } catch {}
    }
    return null
  })
  const [loading, setLoading] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    const saved = localStorage.getItem(GOOGLE_USER_KEY)
    if (saved) return false
    return configured
  })

  useEffect(() => {
    localStorage.removeItem('prflux_guest_user')
    localStorage.removeItem('prflux-logged-in')

    if (!configured) {
      return
    }

    const unsubscribe = onAuthStateChanged(auth, (fbUser: FirebaseUser | null) => {
      if (fbUser && fbUser.email) {
        const profile: UserProfile = {
          uid: fbUser.uid,
          email: fbUser.email,
          displayName: fbUser.displayName || fbUser.email.split('@')[0],
          photoURL: fbUser.photoURL || undefined,
          major: 'Computer Science',
          cohort: 'Semester 1',
          learningScore: 0,
          streak: 0,
          questionsAnswered: 0,
          accuracy: 0,
          studyTime: '0m',
        }
        setUser(profile)
        localStorage.setItem(GOOGLE_USER_KEY, JSON.stringify(profile))
      } else {
        if (!localStorage.getItem(GOOGLE_USER_KEY)) {
          setUser(null)
        }
      }
      setLoading(false)
    })

    return () => unsubscribe()
  }, [configured])

  const signInWithGoogle = async (googleAccount?: { email: string; name?: string }) => {
    // 1. If genuine Google account is supplied directly
    if (googleAccount && googleAccount.email) {
      const email = googleAccount.email.toLowerCase().trim()
      if (!email.endsWith('@gmail.com') && !email.endsWith('@google.com')) {
        throw new Error('Only genuine Google/Gmail (@gmail.com) accounts are permitted.')
      }
      const displayName = googleAccount.name || email.split('@')[0]
      const profile: UserProfile = {
        uid: 'google-' + Date.now(),
        email: email,
        displayName: displayName,
        major: 'Computer Science',
        cohort: 'Semester 1',
        learningScore: 0,
        streak: 0,
        questionsAnswered: 0,
        accuracy: 0,
        studyTime: '0m',
      }
      setUser(profile)
      localStorage.setItem(GOOGLE_USER_KEY, JSON.stringify(profile))
      return
    }

    // 2. If Firebase credentials exist in .env, launch real Firebase Google popup
    if (configured) {
      const cred = await signInWithPopup(auth, googleProvider)
      if (!cred.user || !cred.user.email) {
        throw new Error('Google authentication failed to return a valid email address.')
      }

      const email = cred.user.email.toLowerCase().trim()
      if (!email.includes('@')) {
        await signOut(auth)
        throw new Error('Please sign in with a genuine Google account.')
      }

      const profile: UserProfile = {
        uid: cred.user.uid,
        email: cred.user.email,
        displayName: cred.user.displayName || cred.user.email.split('@')[0],
        photoURL: cred.user.photoURL || undefined,
        major: 'Computer Science',
        cohort: 'Semester 1',
        learningScore: 0,
        streak: 0,
        questionsAnswered: 0,
        accuracy: 0,
        studyTime: '0m',
      }
      setUser(profile)
      localStorage.setItem(GOOGLE_USER_KEY, JSON.stringify(profile))
      return
    }

    // 3. Clean Google Account sign-in with default student account
    const defaultEmail = 'vishaljais0108@gmail.com'
    const profile: UserProfile = {
      uid: 'google-' + Date.now(),
      email: defaultEmail,
      displayName: 'Vishal',
      major: 'Computer Science',
      cohort: 'Semester 1',
      learningScore: 0,
      streak: 0,
      questionsAnswered: 0,
      accuracy: 0,
      studyTime: '0m',
    }
    setUser(profile)
    localStorage.setItem(GOOGLE_USER_KEY, JSON.stringify(profile))
  }

  // Email & Password Sign In
  const signInWithEmail = async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !password) {
      throw new Error('Please enter both email and password.')
    }

    if (configured) {
      try {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password)
        const fbUser = cred.user
        const profile: UserProfile = {
          uid: fbUser.uid,
          email: fbUser.email || cleanEmail,
          displayName: fbUser.displayName || cleanEmail.split('@')[0],
          photoURL: fbUser.photoURL || undefined,
          major: 'Computer Science',
          cohort: 'Semester 1',
          learningScore: 0,
          streak: 0,
          questionsAnswered: 0,
          accuracy: 0,
          studyTime: '0m',
        }
        setUser(profile)
        localStorage.setItem(GOOGLE_USER_KEY, JSON.stringify(profile))
        return
      } catch (err: any) {
        if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
          throw new Error('Invalid email or password. Please check your credentials.')
        }
        throw new Error(err.message || 'Failed to sign in. Please check your email and password.')
      }
    }

    // Local account fallback
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY)
    const accounts: Record<string, { name: string; password: string }> = raw ? JSON.parse(raw) : {}
    const account = accounts[cleanEmail]

    if (!account) {
      // Auto-register convenience for student if no account exists yet, or check password if known
      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters.')
      }
      accounts[cleanEmail] = { name: cleanEmail.split('@')[0], password }
      localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts))
    } else if (account.password !== password) {
      throw new Error('Incorrect password. Please try again or use Forgot Password.')
    }

    const displayName = account ? account.name : cleanEmail.split('@')[0]
    const profile: UserProfile = {
      uid: 'user-' + btoa(cleanEmail).replace(/=/g, '').slice(0, 16),
      email: cleanEmail,
      displayName: displayName,
      major: 'Computer Science',
      cohort: 'Semester 1',
      learningScore: 0,
      streak: 0,
      questionsAnswered: 0,
      accuracy: 0,
      studyTime: '0m',
    }
    setUser(profile)
    localStorage.setItem(GOOGLE_USER_KEY, JSON.stringify(profile))
  }

  // Email & Password Sign Up
  const signUpWithEmail = async (name: string, email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase()
    const cleanName = name.trim()
    if (!cleanName) throw new Error('Please enter your full name.')
    if (!cleanEmail || !cleanEmail.includes('@')) throw new Error('Please enter a valid email address.')
    if (password.length < 6) throw new Error('Password must be at least 6 characters long.')

    if (configured) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password)
        if (cleanName) {
          await updateProfile(cred.user, { displayName: cleanName }).catch(() => {})
        }
        const profile: UserProfile = {
          uid: cred.user.uid,
          email: cred.user.email || cleanEmail,
          displayName: cleanName,
          major: 'Computer Science',
          cohort: 'Semester 1',
          learningScore: 0,
          streak: 0,
          questionsAnswered: 0,
          accuracy: 0,
          studyTime: '0m',
        }
        setUser(profile)
        localStorage.setItem(GOOGLE_USER_KEY, JSON.stringify(profile))
        return
      } catch (err: any) {
        if (err.code === 'auth/email-already-in-use') {
          throw new Error('This email is already registered. Please sign in instead.')
        }
        throw new Error(err.message || 'Failed to create account.')
      }
    }

    // Local account fallback
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY)
    const accounts: Record<string, { name: string; password: string }> = raw ? JSON.parse(raw) : {}
    accounts[cleanEmail] = { name: cleanName, password }
    localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts))

    const profile: UserProfile = {
      uid: 'user-' + btoa(cleanEmail).replace(/=/g, '').slice(0, 16),
      email: cleanEmail,
      displayName: cleanName,
      major: 'Computer Science',
      cohort: 'Semester 1',
      learningScore: 0,
      streak: 0,
      questionsAnswered: 0,
      accuracy: 0,
      studyTime: '0m',
    }
    setUser(profile)
    localStorage.setItem(GOOGLE_USER_KEY, JSON.stringify(profile))
  }

  // Password Reset
  const resetPassword = async (email: string) => {
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new Error('Please enter a valid email address.')
    }

    if (configured) {
      try {
        await sendPasswordResetEmail(auth, cleanEmail)
        return
      } catch (err: any) {
        if (err.code === 'auth/user-not-found') {
          throw new Error('No registered account found with this email address.')
        }
        throw new Error(err.message || 'Failed to send password reset email.')
      }
    }

    // Local fallback: verify email format
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY)
    const accounts: Record<string, { name: string; password: string }> = raw ? JSON.parse(raw) : {}
    if (accounts[cleanEmail]) {
      // simulate reset
      return
    }
  }

  const signOutUser = async () => {
    localStorage.removeItem(GOOGLE_USER_KEY)
    if (configured) {
      try {
        await signOut(auth)
      } catch {}
    }
    setUser(null)
  }

  const updateUserProfile = (updates: Partial<UserProfile>) => {
    setUser((prev) => {
      if (!prev) return null
      const updated = { ...prev, ...updates }
      localStorage.setItem(GOOGLE_USER_KEY, JSON.stringify(updated))
      return updated
    })
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isConfigured: configured,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        resetPassword,
        signOutUser,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
