import fs from 'node:fs'
import path from 'node:path'

/**
 * Environment & Configuration Validator for PR-FLUX
 * Ensures all required environment keys from .env.example are properly set.
 */

export function validateEnvironment(options = { autoCreate: true, silent: false }) {
  const rootDir = process.cwd()
  const envExamplePath = path.join(rootDir, '.env.example')
  const envPath = path.join(rootDir, '.env')

  const results = {
    valid: true,
    createdEnv: false,
    missingKeys: [],
    emptyKeys: [],
    configuredKeys: [],
    optionalKeys: [],
  }

  // 1. Check if .env.example exists
  if (!fs.existsSync(envExamplePath)) {
    if (!options.silent) {
      console.warn('⚠️  Warning: .env.example file not found in workspace root.')
    }
    return results
  }

  // 2. If .env does not exist, optionally auto-create from .env.example
  if (!fs.existsSync(envPath)) {
    if (options.autoCreate) {
      try {
        fs.copyFileSync(envExamplePath, envPath)
        results.createdEnv = true
        if (!options.silent) {
          console.log('\n📄 [DevOps] Created missing .env from .env.example with default template.')
        }
      } catch (err) {
        if (!options.silent) {
          console.error('❌ Failed to create .env from .env.example:', err.message)
        }
      }
    } else {
      results.valid = false
      results.missingKeys.push('.env file itself is missing')
      return results
    }
  }

  // 3. Parse .env.example to discover all tracked keys
  const exampleContent = fs.readFileSync(envExamplePath, 'utf8')
  const exampleKeys = []
  for (const line of exampleContent.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const match = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=/)
    if (match) {
      exampleKeys.push(match[1])
    }
  }

  // 4. Parse active .env file
  const activeEnvKeys = new Map()
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8')
    for (const line of envContent.split('\n')) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const match = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/)
      if (match) {
        const key = match[1]
        let val = match[2].trim()
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1)
        }
        activeEnvKeys.set(key, val)
      }
    }
  }

  // Keys with built-in fallbacks that are non-breaking in development
  const OPTIONAL_IN_DEV = new Set([
    'MONGODB_URI',
    'VITE_FIREBASE_API_KEY',
    'VITE_FIREBASE_AUTH_DOMAIN',
    'VITE_FIREBASE_PROJECT_ID',
    'VITE_FIREBASE_STORAGE_BUCKET',
    'VITE_FIREBASE_MESSAGING_SENDER_ID',
    'VITE_FIREBASE_APP_ID',
    'PORT',
    'ALLOWED_ORIGINS',
    'FRONTEND_URL',
    'STANDALONE',
  ])

  for (const key of exampleKeys) {
    const valInFile = activeEnvKeys.get(key)
    const valInProcess = process.env[key]
    const effectiveVal = valInProcess !== undefined ? valInProcess : valInFile

    if (effectiveVal === undefined) {
      results.missingKeys.push(key)
    } else if (effectiveVal === '') {
      if (OPTIONAL_IN_DEV.has(key)) {
        results.optionalKeys.push(key)
      } else {
        results.emptyKeys.push(key)
      }
    } else {
      results.configuredKeys.push(key)
    }
  }

  // In production, empty keys are fatal; in development, Gemini has a built-in mock fallback
  if (process.env.NODE_ENV === 'production' && results.emptyKeys.includes('GEMINI_API_KEY')) {
    results.valid = false
  }

  if (!options.silent) {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    console.log('🔧 PR•FLUX ENVIRONMENT CONFIGURATION REPORT')
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')

    if (results.configuredKeys.length > 0) {
      console.log(`✅ Configured (${results.configuredKeys.length}):`)
      results.configuredKeys.forEach((k) => console.log(`   • ${k} = [SET]`))
    }

    if (results.optionalKeys.length > 0) {
      console.log(`ℹ️  Optional / Default Fallbacks (${results.optionalKeys.length}):`)
      results.optionalKeys.forEach((k) => {
        if (k.startsWith('VITE_FIREBASE')) {
          console.log(`   • ${k} (Using local simulated auth fallback)`)
        } else if (k === 'MONGODB_URI') {
          console.log(`   • ${k} (Using default local SQLite database: data/study_assistant.db)`)
        } else {
          console.log(`   • ${k} (Using system default)`)
        }
      })
    }

    if (results.emptyKeys.length > 0) {
      console.log(`⚠️  Advisory Keys without Values (${results.emptyKeys.length}):`)
      results.emptyKeys.forEach((k) => {
        if (k === 'GEMINI_API_KEY') {
          console.log(`   • ${k}: Running in offline guest demo mode.`)
          console.log(`     👉 To enable live Gemini AI, get a free key at: https://aistudio.google.com/app/apikey`)
        } else {
          console.log(`   • ${k}: Empty in .env`)
        }
      })
    }

    if (results.missingKeys.length > 0) {
      console.log(`❌ Keys Missing from .env (${results.missingKeys.length}):`)
      results.missingKeys.forEach((k) => console.log(`   • ${k} (Defined in .env.example but missing from .env)`))
    }

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')
  }

  return results
}

// Standalone CLI execution
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename || '')) {
  validateEnvironment({ autoCreate: true, silent: false })
}
