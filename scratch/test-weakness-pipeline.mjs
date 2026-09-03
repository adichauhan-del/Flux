async function runWeaknessPipelineTest() {
  console.log('=== STARTING WEAKNESS & CONCEPT MAP PIPELINE VERIFICATION ===\n');

  const userId = 'aarav-mehta';
  const baseUrl = 'http://localhost:5173';
  const headers = {
    'Content-Type': 'application/json',
    'x-user-id': userId,
  };

  // 1. Verify Deduplication & Clean Concepts
  console.log('1. Checking concepts deduplication via GET /api/weaknesses/concepts...');
  const conceptsRes = await fetch(`${baseUrl}/api/weaknesses/concepts`, { headers });
  const concepts = await conceptsRes.json();
  console.log(`   Total concepts returned: ${concepts.length}`);

  const names = concepts.map((c) => c.name);
  console.log('   Retrieved concept names:', names);

  // Check that no duplicate near-identical names exist
  const hasCorePrinciplesDup = names.some(n => n.includes('Core Principles') && names.some(other => other !== n && n.includes(other)));
  const hasEmptyRecording = names.some(n => n.toLowerCase().includes('empty') || n.toLowerCase().includes('silent'));

  if (hasCorePrinciplesDup) {
    throw new Error('Found redundant "Core Principles" duplicate concept!');
  }
  if (hasEmptyRecording) {
    throw new Error('Found empty recording test artifact in concepts!');
  }
  console.log('   ✅ All concepts are properly deduplicated and free of test artifacts.');

  // 2. Verify Data Consistency for Untested vs Tested Concepts
  console.log('\n2. Verifying data consistency on concept cards...');
  for (const c of concepts) {
    if (c.timesTested === 0) {
      if (!c.untested) {
        throw new Error(`Concept "${c.name}" has 0 timesTested but untested is not true!`);
      }
      console.log(`   ✓ Untested concept "${c.name}": correctly marked as untested: true`);
    } else {
      console.log(`   ✓ Tested concept "${c.name}": Tested ${c.timesTested}x (${c.timesWrong} wrong), Mastery: ${c.masteryScore}%`);
    }
  }
  console.log('   ✅ Concept cards have consistent fields and clear untested states.');

  // 3. Test Repeated Search / Ask Flux Signal
  console.log('\n3. Testing repeated search query signal (3+ searches in 7 days)...');
  const targetConcept = concepts.find((c) => c.untested || c.timesTested === 0) || concepts[0];
  console.log(`   Target concept for repeated queries: "${targetConcept.name}" (ID: ${targetConcept.id})`);

  for (let i = 1; i <= 3; i++) {
    const q = `Explain key mechanisms of ${targetConcept.name} and common exam questions`;
    await fetch(`${baseUrl}/api/search?q=${encodeURIComponent(q)}`, { headers });
    console.log(`   Logged search query #${i}`);
  }

  // Fetch concept weaknesses again and verify the repeated inquiry signal is reflected
  const updatedConceptsRes = await fetch(`${baseUrl}/api/weaknesses/concepts`, { headers });
  const updatedConcepts = await updatedConceptsRes.json();
  const updatedTarget = updatedConcepts.find((c) => c.id === targetConcept.id);

  console.log(`   Target concept frequentlyAskedText: "${updatedTarget?.frequentlyAskedText}"`);
  console.log(`   Target concept isFrequentlyAsked: ${updatedTarget?.isFrequentlyAsked}`);
  console.log(`   Target concept count: ${updatedTarget?.frequentlyAskedCount}`);

  if (!updatedTarget?.isFrequentlyAsked || !updatedTarget?.frequentlyAskedText) {
    throw new Error('Repeated search queries did not trigger isFrequentlyAsked signal!');
  }
  console.log('   ✅ Repeated search query signal verified with real count badge.');

  // 4. Test Assessment Trigger & Mastery Recalculation
  console.log('\n4. Testing assessment completion and recalculateConceptMastery trigger...');
  const adaptiveSubmitRes = await fetch(`${baseUrl}/api/quizzes/submit-adaptive`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      quizId: 'quiz-os-vm-adaptive',
      chapterId: targetConcept.chapterId || 'os-vm',
      subjectId: targetConcept.subjectId || 'os-core',
      answers: {
        'q-adaptive-1': 'Option A',
      },
      questions: [
        {
          id: 'q-adaptive-1',
          question: `Which algorithm addresses issues in ${targetConcept.name}?`,
          answer: 'Option A',
          difficulty: 'Medium',
          conceptTested: targetConcept.name,
          explanation: 'Option A correctly resolves this mechanism.',
        },
      ],
      timeTaken: 15,
    }),
  });

  const adaptiveResult = await adaptiveSubmitRes.json();
  console.log(`   Adaptive quiz submit status: ${adaptiveSubmitRes.status}, score: ${adaptiveResult.percentage}%`);

  // Verify concept's timesTested increased
  const afterQuizRes = await fetch(`${baseUrl}/api/weaknesses/concepts`, { headers });
  const afterQuizConcepts = await afterQuizRes.json();
  const afterQuizTarget = afterQuizConcepts.find((c) => c.id === targetConcept.id);

  console.log(`   Target concept timesTested: ${afterQuizTarget?.timesTested} (previous: ${targetConcept.timesTested})`);
  console.log(`   Target concept masteryScore: ${afterQuizTarget?.masteryScore}%`);

  if (!afterQuizTarget || afterQuizTarget.timesTested <= targetConcept.timesTested) {
    throw new Error('recalculateConceptMastery did not update timesTested after quiz submit!');
  }
  console.log('   ✅ Assessment completion successfully recalculated concept mastery.');

  // 5. Test "How to cover this" Remediation Endpoint
  console.log('\n5. Testing "How to cover this" remediation endpoint...');
  const remRes = await fetch(`${baseUrl}/api/weaknesses/concepts/${targetConcept.id}/remediation`, { headers });
  const remData = await remRes.json();
  console.log(`   Remediation status: ${remRes.status}`);
  console.log(`   What specifically was missed: "${remData.remediation?.whatWasMissed?.slice(0, 100)}..."`);
  console.log(`   Foundation: "${remData.remediation?.conceptReExplanation?.slice(0, 100)}..."`);
  console.log(`   Concrete Tip: "${remData.remediation?.concreteTip?.slice(0, 100)}..."`);

  if (!remData.remediation?.whatWasMissed || !remData.remediation?.conceptReExplanation) {
    throw new Error('Remediation block missing required structured fields!');
  }
  console.log('   ✅ "How to cover this" remediation verified with real attempt context.');

  console.log('\n=== ALL WEAKNESS & CONCEPT MAP TESTS PASSED! ===');
}

runWeaknessPipelineTest().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
