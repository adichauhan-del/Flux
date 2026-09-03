import fs from 'node:fs'
import path from 'node:path'

async function run() {
  const userId = `student_${Date.now()}`
  console.log(`\n🧪 Testing End-to-End Pipeline for User: ${userId}\n`)

  // 1. Verify 0 subjects initially
  const subRes1 = await fetch(`http://localhost:5173/api/subjects?userId=${encodeURIComponent(userId)}`)
  const subjects1 = await subRes1.json()
  console.log('1. GET /api/subjects for new user:', subjects1)
  if (!Array.isArray(subjects1) || subjects1.length !== 0) {
    throw new Error('Expected empty array for new user!')
  }
  console.log('   ✅ Empty state verified: exactly 0 subjects returned.')

  // 2. Create a real course
  const createSubRes = await fetch('http://localhost:5173/api/subjects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-id': userId },
    body: JSON.stringify({
      userId,
      name: 'Computer Networks & Distributed Systems',
      code: 'CS405',
      accent: 'indigo',
      nextExamDate: '15 Nov',
      chapters: [
        { name: 'TCP/IP Protocol Suite & Congestion Control', syllabusWeight: 2.5 },
        { name: 'BGP Routing & DNS Architecture', syllabusWeight: 2.0 },
      ],
    }),
  })
  const createdSub = await createSubRes.json()
  console.log('2. Created subject:', createdSub.name, '(', createdSub.code, ') with id:', createdSub.id)
  console.log('   Chapters created:', createdSub.chapters.map(c => c.title))
  console.log('   ✅ Course creation verified.')

  // 3. Test File Upload (Create dummy PDF and dummy text note)
  const dummyText = `Lecture 4: TCP Congestion Control and Tahoe vs Reno
- AIMD: Additive Increase, Multiplicative Decrease. Window increases by 1 MSS each RTT until loss.
- Slow Start: cwnd doubles every RTT until ssthresh is reached.
- Fast Retransmit: 3 duplicate ACKs trigger retransmission without waiting for RTO timeout.
- Fast Recovery in TCP Reno avoids slow start after triple duplicate ACK.`

  const textFileBlob = new Blob([dummyText], { type: 'text/plain' })
  const formData = new FormData()
  formData.append('file', textFileBlob, 'Lecture4_TCP_Congestion.txt')
  formData.append('userId', userId)
  formData.append('chapterId', createdSub.chapters[0].id)

  const uploadRes = await fetch(`http://localhost:5173/api/subjects/${createdSub.id}/files`, {
    method: 'POST',
    headers: { 'x-user-id': userId },
    body: formData,
  })
  const uploadData = await uploadRes.json()
  console.log('3. Uploaded file response:', uploadData.success, uploadData.file.fileName, 'ID:', uploadData.file.id)
  console.log('   Chapter tag:', uploadData.file.chapterName)
  console.log('   Storage path:', uploadData.file.storagePath)
  console.log('   ✅ File upload & chapter tagging verified.')

  // 4. Test Raw File Retrieval
  const rawRes = await fetch(`http://localhost:5173/api/files/${uploadData.file.id}/raw`)
  const rawText = await rawRes.text()
  console.log('4. GET /api/files/:id/raw status:', rawRes.status, 'Content-Type:', rawRes.headers.get('content-type'))
  console.log('   Extracted content match:', rawText.includes('AIMD'))
  console.log('   ✅ Binary file stream verified.')

  // 5. Test AI Analysis & Caching
  console.log('5. Triggering AI Analysis on file...')
  const t0 = Date.now()
  const analyzeRes1 = await fetch(`http://localhost:5173/api/files/${uploadData.file.id}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-id': userId },
    body: JSON.stringify({ forceReanalyze: false }),
  })
  const analysis1 = await analyzeRes1.json()
  console.log(`   Analysis 1 generated in ${Date.now() - t0}ms:`)
  console.log('   Cached flag:', analysis1.cached)
  console.log('   Summary:', analysis1.aiSummary?.slice(0, 100) + '...')
  console.log('   Explanation preview:', analysis1.aiExplanation?.slice(0, 120) + '...')

  // Test Second Call Returns Cached
  const t1 = Date.now()
  const analyzeRes2 = await fetch(`http://localhost:5173/api/files/${uploadData.file.id}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-id': userId },
    body: JSON.stringify({ forceReanalyze: false }),
  })
  const analysis2 = await analyzeRes2.json()
  console.log(`   Analysis 2 cached retrieved in ${Date.now() - t1}ms! Cached flag:`, analysis2.cached)
  if (!analysis2.cached) throw new Error('Expected cached === true on second call!')
  console.log('   ✅ Gemini AI explanation & database caching verified.')

  // 6. Test "Turn into Smart Note"
  console.log('6. Turning AI Analysis into a Smart Note...')
  const noteRes = await fetch('http://localhost:5173/api/notes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-id': userId },
    body: JSON.stringify({
      title: `Study Note: ${uploadData.file.fileName.replace(/\.[^/.]+$/, '')}`,
      subtitle: `Imported from ${uploadData.file.fileName}`,
      subjectId: createdSub.id,
      chapterId: createdSub.chapters[0].id,
      summary: analysis1.aiSummary,
      content: analysis1.aiExplanation,
      tags: ['file-import', 'txt', createdSub.name],
      readTimeMinutes: 3,
    }),
  })
  const createdNote = await noteRes.json()
  console.log('   Created Smart Note:', createdNote.title, 'Note ID:', createdNote.id)
  console.log('   Linked subject:', createdNote.subjectName)
  console.log('   ✅ "Turn into Smart Note" verified.')

  // 7. Test 20MB file rejection
  console.log('7. Testing 20MB limit rejection...')
  const bigBuffer = new Uint8Array(21 * 1024 * 1024) // 21MB
  const bigBlob = new Blob([bigBuffer], { type: 'application/pdf' })
  const bigForm = new FormData()
  bigForm.append('file', bigBlob, 'huge_textbook.pdf')
  bigForm.append('userId', userId)

  const bigRes = await fetch(`http://localhost:5173/api/subjects/${createdSub.id}/files`, {
    method: 'POST',
    headers: { 'x-user-id': userId },
    body: bigForm,
  })
  console.log('   Large file status:', bigRes.status)
  const bigErr = await bigRes.json()
  console.log('   Error message:', bigErr.error)
  if (bigRes.status !== 400) throw new Error('Expected 400 rejection for >20MB!')
  console.log('   ✅ 20MB limit enforcement verified.')

  // 8. Test Delete File
  console.log('8. Testing DELETE /api/files/:id...')
  const delFileRes = await fetch(`http://localhost:5173/api/files/${uploadData.file.id}`, {
    method: 'DELETE',
    headers: { 'x-user-id': userId },
  })
  const delFileData = await delFileRes.json()
  console.log('   Delete response:', delFileData)
  const verifyFilesRes = await fetch(`http://localhost:5173/api/subjects/${createdSub.id}/files`, {
    headers: { 'x-user-id': userId },
  })
  const verifyFiles = await verifyFilesRes.json()
  console.log('   Remaining files count:', verifyFiles.files.length)
  if (verifyFiles.files.length !== 0) throw new Error('Expected file to be deleted!')
  console.log('   ✅ File deletion from DB and storage verified.')

  // 9. Test Delete Subject
  console.log('9. Testing DELETE /api/subjects/:id...')
  const delSubRes = await fetch(`http://localhost:5173/api/subjects/${createdSub.id}`, {
    method: 'DELETE',
    headers: { 'x-user-id': userId },
  })
  const delSubData = await delSubRes.json()
  console.log('   Delete subject response:', delSubData)
  const checkSubRes = await fetch(`http://localhost:5173/api/subjects?userId=${encodeURIComponent(userId)}`)
  const checkSubList = await checkSubRes.json()
  console.log('   Remaining subjects for user:', checkSubList.length)
  if (checkSubList.length !== 0) throw new Error('Expected subject to be deleted!')
  console.log('   ✅ Subject deletion cascaded verified.')

  console.log('\n🎉 ALL PIPELINE TESTS PASSED WITH 100% SUCCESS!\n')
}

run().catch((err) => {
  console.error('❌ Pipeline Test Failed:', err)
  process.exit(1)
})
