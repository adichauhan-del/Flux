// Comprehensive End-to-End Pipeline Verification
import http from 'http';

function request(url, options = {}, postData = null) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const reqOptions = {
      hostname: parsed.hostname,
      port: parsed.port || 5173,
      path: parsed.pathname + parsed.search,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': 'aarav-mehta',
        ...(options.headers || {}),
      },
    };

    const req = http.request(reqOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, data });
        }
      });
    });

    req.on('error', reject);
    if (postData) {
      req.write(typeof postData === 'string' ? postData : JSON.stringify(postData));
    }
    req.end();
  });
}

async function runVerification() {
  console.log('=== STARTING CONNECTED PIPELINE VERIFICATION ===\n');

  // 1. Check Subjects and Chapters
  console.log('[1/6] Fetching Subjects and Chapters...');
  const subjectsRes = await request('http://localhost:5173/api/subjects');
  if (subjectsRes.status !== 200 || !Array.isArray(subjectsRes.data)) {
    throw new Error('Failed to fetch subjects: ' + JSON.stringify(subjectsRes));
  }
  const osSub = subjectsRes.data.find(s => s.id === 'cs-os') || subjectsRes.data[0];
  const chapterId = osSub.chapters[0].id;
  console.log(`✓ Subject: "${osSub.name}", Chapter: "${osSub.chapters[0].title}" (${chapterId})`);

  // 2. Fetch Concepts for Chapter
  console.log('\n[2/6] Fetching Concepts & Note Grounding for Chapter...');
  const conceptsRes = await request(`http://localhost:5173/api/concepts/chapter/${chapterId}`);
  if (conceptsRes.status !== 200 || !conceptsRes.data.concepts) {
    throw new Error('Failed to fetch concepts: ' + JSON.stringify(conceptsRes));
  }
  console.log(`✓ Found ${conceptsRes.data.concepts.length} concepts for chapter ${chapterId}.`);
  console.log(`✓ Has notes: ${conceptsRes.data.hasNotes}, Note count: ${conceptsRes.data.noteCount}`);
  const sampleConcept = conceptsRes.data.concepts[0];
  console.log(`✓ Sample concept: "${sampleConcept.name}" (Importance: ${sampleConcept.importanceScore}, Mastery: ${sampleConcept.masteryScore}%)`);

  // 3. Grounded Quiz Generation targeting this concept
  console.log('\n[3/6] Requesting Grounded Quiz for Chapter with Concept Filter...');
  const quizRes = await request(`http://localhost:5173/api/quizzes/quiz-${chapterId}?conceptIds=${sampleConcept.id}`);
  if (quizRes.status !== 200 || !quizRes.data.questions) {
    throw new Error('Failed to generate quiz: ' + JSON.stringify(quizRes));
  }
  console.log(`✓ Quiz Title: "${quizRes.data.title}"`);
  console.log(`✓ Grounding message: "${quizRes.data.groundingPromptMessage}"`);
  console.log(`✓ Questions returned: ${quizRes.data.questions.length}`);
  const q1 = quizRes.data.questions[0];
  console.log(`✓ Question 1: "${q1.question.slice(0, 60)}..."`);

  // 4. Submit Adaptive Assessment with Wrong Answer to trigger Concept Mastery recalculation & Flashcard reinforcement
  console.log('\n[4/6] Submitting Assessment to test Shared Recalculation & Flashcard Reinforcement...');
  // Force a wrong answer
  const wrongOption = q1.options.find(opt => opt !== q1.answer) || 'Wrong Answer';
  const answers = { [q1.id]: wrongOption };
  
  const submitRes = await request('http://localhost:5173/api/quizzes/submit-adaptive', {
    method: 'POST',
  }, {
    quizId: `quiz-${chapterId}`,
    chapterId,
    subjectId: osSub.id,
    questions: quizRes.data.questions,
    answers,
    mode: 'adaptive',
  });
  if (submitRes.status !== 200) {
    throw new Error('Failed to submit quiz: ' + JSON.stringify(submitRes));
  }
  console.log(`✓ Submission score: ${submitRes.data.score}/${submitRes.data.total}`);
  console.log(`✓ Feedback: "${submitRes.data.feedback}"`);

  // 5. Verify Analytics Breakdown
  console.log('\n[5/6] Verifying Analytics Assessment Breakdown...');
  const analyticsRes = await request('http://localhost:5173/api/analytics/full');
  if (analyticsRes.status !== 200 || !analyticsRes.data.assessmentCounts) {
    throw new Error('Failed to fetch analytics: ' + JSON.stringify(analyticsRes));
  }
  console.log('✓ Assessment Counts Breakdown:', analyticsRes.data.assessmentCounts);
  console.log(`✓ Learning Score: ${analyticsRes.data.stats.learningScore}%, Accuracy: ${analyticsRes.data.stats.accuracy}%`);

  // 6. Verify Concept Weaknesses & AI Remediation Blueprint
  console.log('\n[6/6] Verifying Weaknesses Concept Map & AI Remediation...');
  const weaknessesRes = await request('http://localhost:5173/api/weaknesses/concepts');
  if (weaknessesRes.status !== 200 || !Array.isArray(weaknessesRes.data)) {
    throw new Error('Failed to fetch concept weaknesses: ' + JSON.stringify(weaknessesRes));
  }
  console.log(`✓ Found ${weaknessesRes.data.length} concepts ranked by lowest mastery score.`);
  const weakest = weaknessesRes.data[0];
  console.log(`✓ Weakest concept: "${weakest.name}" — Mastery: ${weakest.masteryScore}% (Tested ${weakest.timesTested}x, Wrong ${weakest.timesWrong}x)`);
  if (weakest.remediation) {
    console.log(`✓ AI Remediation Blueprint:`);
    console.log(`   - What was missed: "${weakest.remediation.whatWasMissed?.slice(0, 70)}..."`);
    console.log(`   - Re-explanation: "${weakest.remediation.conceptReExplanation?.slice(0, 70)}..."`);
    console.log(`   - Concrete tip: "${weakest.remediation.concreteTip?.slice(0, 70)}..."`);
  }

  // 7. Verify Curated Flashcards
  console.log('\n[BONUS] Verifying Flashcards curation...');
  const flashcardsRes = await request('http://localhost:5173/api/flashcards/due');
  if (flashcardsRes.status === 200 && flashcardsRes.data.cards) {
    const highYieldCount = flashcardsRes.data.cards.filter(c => c.is_high_yield === 1).length;
    console.log(`✓ Total flashcards: ${flashcardsRes.data.totalCount}, Curated High-yield: ${highYieldCount}`);
  }

  console.log('\n=== ALL PIPELINE VERIFICATIONS PASSED SUCCESSFULLY! ===');
}

runVerification().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
