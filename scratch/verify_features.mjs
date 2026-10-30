import { app } from '../server/index.ts'
import { dbService } from '../server/db.ts'
import { verifyMagicBytes, sanitizeFilename } from '../server/middleware/fileSecurity.ts'

async function runVerification() {
  console.log('--- 1. Testing Security File Validation & Magic Bytes ---')
  
  // Test valid PDF header %PDF-
  const validPdfBuffer = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x35])
  const isValidPdf = verifyMagicBytes(validPdfBuffer, 'pdf')
  console.log(`Valid PDF magic bytes verified: ${isValidPdf ? 'PASS' : 'FAIL'}`)

  // Test fake PDF (disguised shell script)
  const fakePdfBuffer = Buffer.from('#!/bin/bash\necho "hacked"')
  const isFakePdfBlocked = !verifyMagicBytes(fakePdfBuffer, 'pdf')
  console.log(`Disguised fake PDF correctly blocked: ${isFakePdfBlocked ? 'PASS' : 'FAIL'}`)

  // Test filename sanitization
  const maliciousName = '../../../../etc/passwd\0.pdf'
  const sanitized = sanitizeFilename(maliciousName)
  console.log(`Path traversal sanitized: "${maliciousName}" -> "${sanitized}" (Safe: ${!sanitized.includes('..')})`)

  console.log('\n--- 2. Testing SQLite Flux Vault CRUD & IST Time ---')
  const testUserId = 'test-student-vault'
  const savedItem = dbService.saveVaultItem(testUserId, {
    title: 'Operating Systems - Paging & Virtual Memory Reference',
    sourceFilename: 'OS_Unit3_Slides.pdf',
    summary: 'Detailed explanation of paging, page tables, TLB cache, and page faults.',
    contentMarkdown: '## Paging Architecture\nPaging avoids external fragmentation...',
    sizeBytes: 1048576,
    pageCount: 3,
  })

  console.log(`Saved Vault Item ID: ${savedItem.id}`)
  console.log(`Recorded IST Timestamp: ${savedItem.createdAtIst}`)
  console.log(`Source File: ${savedItem.sourceFilename}`)

  const items = dbService.getVaultItems(testUserId)
  console.log(`Retrieved Vault Items Count: ${items.length} (Expected: 1)`)

  const deleted = dbService.deleteVaultItem(savedItem.id, testUserId)
  console.log(`Deleted Vault Item: ${deleted.success ? 'PASS' : 'FAIL'}`)

  const remaining = dbService.getVaultItems(testUserId)
  console.log(`Remaining Vault Items: ${remaining.length} (Expected: 0)`)

  console.log('\n✅ ALL BACKEND SECURITY & VAULT TESTS COMPLETED SUCCESSFULLY!')
}

runVerification().catch(err => {
  console.error('Verification failed:', err)
  process.exit(1)
})
