#!/usr/bin/env node

/**
 * Unified Project Setup & Pre-Start Script for PR-FLUX
 *
 * Automates cross-platform environment provisioning for all teammates:
 * 1. Node.js version check (>= 20.0.0 for node:sqlite DatabaseSync)
 * 2. Directory structure creation (data/, data/uploads/, uploads/, logs/)
 * 3. Automatic .env generation from .env.example
 * 4. Environment variable validation and sync
 * 5. Dependency verification
 * 6. SQLite database connectivity test
 */

import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { validateEnvironment } from './validate-env.mjs'

const rootDir = process.cwd()

console.log('\n🚀 [DevOps] Running PR•FLUX Project Setup & Pre-Flight Check...\n')

// 1. Verify Node.js Version
const nodeVersion = process.versions.node
const [major] = nodeVersion.split('.').map(Number)
if (major < 20) {
  console.error(`❌ [Node Version Error]: PR-FLUX requires Node.js v20.0.0 or higher for native SQLite support (node:sqlite DatabaseSync).`)
  console.error(`   Currently running: Node.js v${nodeVersion}`)
  console.error(`   👉 Please install Node.js v20 or v22 LTS: https://nodejs.org/\n`)
  process.exit(1)
} else {
  console.log(`✅ Node.js v${nodeVersion} detected (Compatible with native SQLite & React 19).`)
}

// 2. Ensure Required Local Directories Exist
const requiredDirs = [
  path.join(rootDir, 'data'),
  path.join(rootDir, 'data', 'uploads'),
  path.join(rootDir, 'data', 'uploads', 'subjects'),
  path.join(rootDir, 'uploads'),
  path.join(rootDir, 'logs'),
]

for (const dir of requiredDirs) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
    console.log(`📁 Created missing directory: ${path.relative(rootDir, dir)}/`)
  }
}

// Ensure .gitkeep files exist to preserve directory structure in git
const gitkeeps = [
  path.join(rootDir, 'data', '.gitkeep'),
  path.join(rootDir, 'data', 'uploads', '.gitkeep'),
  path.join(rootDir, 'uploads', '.gitkeep'),
]

for (const gk of gitkeeps) {
  if (!fs.existsSync(gk)) {
    fs.writeFileSync(gk, '# Keep directory tracked in git\n')
  }
}
console.log(`✅ Verified local data and upload directories.`)

// 3. Automatic .env Provisioning & Synchronization
const envPath = path.join(rootDir, '.env')
const envExamplePath = path.join(rootDir, '.env.example')

if (fs.existsSync(envExamplePath)) {
  if (!fs.existsSync(envPath)) {
    fs.copyFileSync(envExamplePath, envPath)
    console.log(`📄 Created .env from .env.example with baseline configuration.`)
  } else {
    // Append any keys in .env.example that are completely missing from .env
    const exampleContent = fs.readFileSync(envExamplePath, 'utf8')
    const activeContent = fs.readFileSync(envPath, 'utf8')
    const missingLines = []

    for (const line of exampleContent.split('\n')) {
      const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=/)
      if (match) {
        const key = match[1]
        const regex = new RegExp(`^\\s*${key}\\s*=`, 'm')
        if (!regex.test(activeContent)) {
          missingLines.push(line)
        }
      }
    }

    if (missingLines.length > 0) {
      fs.appendFileSync(envPath, '\n# Added automatically by setup\n' + missingLines.join('\n') + '\n')
      console.log(`🔄 Synced ${missingLines.length} missing key(s) from .env.example into your .env file.`)
    }
  }
}

// 4. Run Environment Validation
validateEnvironment({ autoCreate: true, silent: false })

// 5. Verify Critical Dependencies
const requiredPackages = [
  '@google/genai',
  'express',
  'cors',
  'react',
  'react-dom',
  'vite',
  '@tailwindcss/vite',
  'recharts',
]

const missingPackages = []
for (const pkg of requiredPackages) {
  try {
    const pkgPath = path.join(rootDir, 'node_modules', pkg, 'package.json')
    if (!fs.existsSync(pkgPath)) {
      missingPackages.push(pkg)
    }
  } catch {
    missingPackages.push(pkg)
  }
}

if (missingPackages.length > 0) {
  console.warn(`⚠️  Missing required packages: ${missingPackages.join(', ')}`)
  console.log(`📦 Running 'npm install' to ensure all dependencies are resolved...`)
  try {
    execSync('npm install', { stdio: 'inherit', cwd: rootDir })
    console.log(`✅ Dependencies installed successfully.`)
  } catch (err) {
    console.error(`❌ Failed to run npm install:`, err.message)
    process.exit(1)
  }
} else {
  console.log(`✅ All core dependencies verified in node_modules.`)
}

// 6. Test SQLite Pre-flight Initialization
try {
  const { DatabaseSync } = await import('node:sqlite')
  const dbTestPath = path.join(rootDir, 'data', 'study_assistant.db')
  const testDb = new DatabaseSync(dbTestPath)
  testDb.exec('CREATE TABLE IF NOT EXISTS _devops_healthcheck (id INTEGER PRIMARY KEY);')
  testDb.close()
  console.log(`✅ SQLite storage engine initialized at data/study_assistant.db.`)
} catch (err) {
  console.error(`❌ SQLite initialization test failed:`, err.message)
  process.exit(1)
}

console.log(`\n🎉 [PR•FLUX] Environment setup complete and ready to launch!`)
console.log(`   Run 'npm run dev' to start the application.\n`)
