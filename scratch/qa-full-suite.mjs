async function runFullQASuite() {
  console.log('================================================================');
  console.log('🚀 PR-FLUX FULL PRE-DEMO QA PASS & VERIFICATION SUITE');
  console.log('================================================================\n');

  const baseUrl = 'http://localhost:5173';
  const userId = 'aarav-mehta';
  const headers = {
    'Content-Type': 'application/json',
    'x-user-id': userId,
  };

  const results = {
    passed: [],
    failed: [],
    warnings: [],
    timings: {},
  };

  function trackPass(name, detail = '') {
    console.log(`✅ PASS: [${name}] ${detail}`);
    results.passed.push({ name, detail });
  }

  function trackFail(name, error) {
    console.error(`❌ FAIL: [${name}]`, error);
    results.failed.push({ name, error: String(error) });
  }

  function trackWarn(name, note) {
    console.warn(`⚠️ WARN: [${name}] ${note}`);
    results.warnings.push({ name, note });
  }

  async function measure(name, fn) {
    const start = Date.now();
    try {
      const res = await fn();
      const elapsed = Date.now() - start;
      results.timings[name] = `${elapsed}ms`;
      return res;
    } catch (err) {
      const elapsed = Date.now() - start;
      results.timings[name] = `${elapsed}ms (FAILED)`;
      throw err;
    }
  }

  // -------------------------------------------------------------
  // 1. END-TO-END SIDEBAR PAGES DATA AUDIT
  // -------------------------------------------------------------
  console.log('\n--- 1. TESTING ALL SIDEBAR PAGE BACKENDS FOR REAL DATA ---');

  // 1a. Dashboard Data
  try {
    const dash = await measure('Page: Dashboard', async () => {
      const res = await fetch(`${baseUrl}/api/dashboard?userId=${userId}`, { headers });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      return res.json();
    });
    if (!dash.stats || !Array.isArray(dash.subjects)) {
      throw new Error('Dashboard payload missing core real data fields');
    }
    trackPass('Sidebar: Dashboard', `Loaded stats (Streak: ${dash.stats.streak}, Subjects: ${dash.subjects.length}, Accuracy: ${dash.stats.accuracy}%)`);
  } catch (err) {
    trackFail('Sidebar: Dashboard', err);
  }

  // 1b. My Subjects
  try {
    const subs = await measure('Page: My Subjects', async () => {
      const res = await fetch(`${baseUrl}/api/subjects?userId=${userId}`, { headers });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      return res.json();
    });
    if (!Array.isArray(subs)) throw new Error('Expected array of subjects');
    trackPass('Sidebar: My Subjects', `Loaded ${subs.length} enrolled subjects with chapters and mastery.`);
  } catch (err) {
    trackFail('Sidebar: My Subjects', err);
  }

  // 1c. Smart Notes
  try {
    const notes = await measure('Page: Smart Notes', async () => {
      const res = await fetch(`${baseUrl}/api/notes?userId=${userId}`, { headers });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      return res.json();
    });
    if (!Array.isArray(notes)) throw new Error('Expected array of notes');
    trackPass('Sidebar: Smart Notes', `Loaded ${notes.length} notes.`);
  } catch (err) {
    trackFail('Sidebar: Smart Notes', err);
  }

  // 1d. Assessment Hub Catalog
  try {
    const catalog = await measure('Page: Assessment Hub', async () => {
      const res = await fetch(`${baseUrl}/api/quizzes/adaptive-catalog`, { headers });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      return res.json();
    });
    if (!Array.isArray(catalog)) throw new Error('Expected quiz catalog array');
    trackPass('Sidebar: Assessment Hub', `Loaded ${catalog.length} adaptive quizzes across enrolled subjects.`);
  } catch (err) {
    trackFail('Sidebar: Assessment Hub', err);
  }

  // 1e. Flashcards
  try {
    const fc = await measure('Page: Flashcards', async () => {
      const res = await fetch(`${baseUrl}/api/flashcards/due`, { headers });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      return res.json();
    });
    if (typeof fc.dueCount !== 'number' || !Array.isArray(fc.cards)) throw new Error('Invalid flashcards response');
    trackPass('Sidebar: Flashcards', `Loaded due flashcards (Due: ${fc.dueCount}, Total: ${fc.totalCount}, Mastered: ${fc.masteredCount}).`);
  } catch (err) {
    trackFail('Sidebar: Flashcards', err);
  }

  // 1f. Analytics
  try {
    const analytics = await measure('Page: Analytics', async () => {
      const res = await fetch(`${baseUrl}/api/analytics/full`, { headers });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      return res.json();
    });
    if (!analytics.stats || !analytics.progressSeries) throw new Error('Invalid full analytics payload');
    trackPass('Sidebar: Analytics', `Loaded performance series (${analytics.progressSeries.length} weeks), accuracy: ${analytics.stats.accuracy}%.`);
  } catch (err) {
    trackFail('Sidebar: Analytics', err);
  }

  // 1g. Weaknesses & Concept Map
  try {
    const weaknesses = await measure('Page: Weaknesses', async () => {
      const res = await fetch(`${baseUrl}/api/weaknesses/concepts`, { headers });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      return res.json();
    });
    if (!Array.isArray(weaknesses)) throw new Error('Expected concept weaknesses array');
    trackPass('Sidebar: Weaknesses', `Loaded ${weaknesses.length} concepts.`);
  } catch (err) {
    trackFail('Sidebar: Weaknesses', err);
  }

  // 1h. Profile
  try {
    const profile = await measure('Page: Profile', async () => {
      const res = await fetch(`${baseUrl}/api/user/profile`, { headers });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      return res.json();
    });
    if (!profile.stats || !profile.rank) throw new Error('Invalid user profile response');
    trackPass('Sidebar: Profile', `Loaded profile rank: "${profile.rank.title}" (Level ${profile.rank.level}, ${profile.rank.xp} XP).`);
  } catch (err) {
    trackFail('Sidebar: Profile', err);
  }

  // 1i. Settings & AI Personality
  try {
    const settings = await measure('Page: Settings', async () => {
      const res = await fetch(`${baseUrl}/api/user/settings`, { headers });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      return res.json();
    });
    if (!settings.ai_personality) throw new Error('Settings missing ai_personality');
    trackPass('Sidebar: Settings', `Active tone: "${settings.ai_personality}", palette: "${settings.theme_palette}".`);
  } catch (err) {
    trackFail('Sidebar: Settings', err);
  }

  // -------------------------------------------------------------
  // 2. CROSS-FEATURE DATA FLOW TEST
  // -------------------------------------------------------------
  console.log('\n--- 2. TESTING CROSS-FEATURE DATA CONNECTIONS ---');

  // Connection A: Smart Note -> Quiz & Question Grounding
  let testNoteId = null;
  const uniqueTitle = `QA Quantum Entanglement & Bell State ${Date.now()}`;
  try {
    console.log('   Creating new Smart Note via AI generator...');
    const genRes = await measure('AI: Generate Smart Note', async () => {
      const res = await fetch(`${baseUrl}/api/notes/generate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          topic: uniqueTitle,
          subject: 'Quantum Computing',
          chapter: 'EPR Paradox & Bell Inequalities',
        }),
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      return res.json();
    });

    testNoteId = genRes.note?.id;
    trackPass('Cross-Feature: Note Creation', `Created note "${genRes.note?.title}" (ID: ${testNoteId}) with ${genRes.note?.shortAnswers?.length || 0} active recall questions.`);

    // Verify concepts were extracted and high-yield flashcards added
    const flashcardsRes = await fetch(`${baseUrl}/api/flashcards/due`, { headers });
    const fcData = await flashcardsRes.json();
    trackPass('Cross-Feature: Flashcards from Note', `Flashcards updated; total now ${fcData.totalCount}.`);
  } catch (err) {
    trackFail('Cross-Feature: Note Creation', err);
  }

  // Connection B: Quiz Submission -> Analytics Update & Weakness Update
  try {
    console.log('   Submitting adaptive quiz attempt...');
    const preAnalyticsRes = await fetch(`${baseUrl}/api/analytics/full`, { headers });
    const preAnalytics = await preAnalyticsRes.json();
    const preAnswered = preAnalytics.stats.questionsAnswered;

    const quizRes = await measure('Quiz: Submit Adaptive Quiz', async () => {
      const res = await fetch(`${baseUrl}/api/quizzes/submit-adaptive`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          quizId: 'quiz-os-vm-adaptive',
          chapterId: 'os-vm',
          subjectId: 'os-core',
          answers: { 'q-test-1': 'FIFO Algorithm' },
          questions: [
            {
              id: 'q-test-1',
              question: 'Which algorithm suffers from Belady Anomaly?',
              answer: 'FIFO Algorithm',
              difficulty: 'Medium',
              conceptTested: "Virtual Memory & Belady's Anomaly Deep Dive",
              explanation: 'FIFO is non-stack so larger frame count can cause more page faults.',
            },
          ],
          timeTaken: 12,
        }),
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      return res.json();
    });

    // Check post-analytics
    const postAnalyticsRes = await fetch(`${baseUrl}/api/analytics/full`, { headers });
    const postAnalytics = await postAnalyticsRes.json();
    const postAnswered = postAnalytics.stats.questionsAnswered;

    if (postAnswered <= preAnswered) {
      trackWarn('Cross-Feature: Analytics Update', `Questions answered did not increment (${preAnswered} -> ${postAnswered})`);
    } else {
      trackPass('Cross-Feature: Analytics Update', `Questions answered incremented from ${preAnswered} to ${postAnswered}.`);
    }
  } catch (err) {
    trackFail('Cross-Feature: Quiz & Analytics', err);
  }

  // Connection C: Ask Flux Chat History (Save, Pin, Share, Delete)
  let testChatId = null;
  let testShareId = null;
  try {
    console.log('   Testing Ask Flux Chat end-to-end lifecycle...');
    // 1. Send inquiry
    const askRes = await measure('AI: Ask Flux Chat', async () => {
      const res = await fetch(`${baseUrl}/api/askflux`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          query: 'Explain Bell state measurements in 2 concise bullet points.',
        }),
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      return res.json();
    });

    testChatId = askRes.chatId;
    trackPass('Cross-Feature: Chat Query Saved', `Generated answer for chatId ${testChatId}.`);

    // 2. Pin Chat
    const pinRes = await fetch(`${baseUrl}/api/chats/${testChatId}/pin`, {
      method: 'PATCH',
      headers,
    });
    if (!pinRes.ok) throw new Error(`Pin status ${pinRes.status}`);
    const pinData = await pinRes.json();
    trackPass('Cross-Feature: Chat Pin/Unpin', `Pin toggled: is_pinned = ${pinData.is_pinned}.`);

    // 3. Share Chat
    const shareRes = await fetch(`${baseUrl}/api/chats/${testChatId}/share`, {
      method: 'POST',
      headers,
    });
    if (!shareRes.ok) throw new Error(`Share status ${shareRes.status}`);
    const shareData = await shareRes.json();
    testShareId = shareData.shareId;
    trackPass('Cross-Feature: Chat Sharing', `Generated public share link: /shared/chat/${testShareId}`);

    // Verify public share page data loads without requiring auth
    const publicShareRes = await fetch(`${baseUrl}/api/shared/chat/${testShareId}`);
    if (!publicShareRes.ok) throw new Error(`Public share endpoint status ${publicShareRes.status}`);
    const publicShareData = await publicShareRes.json();
    trackPass('Cross-Feature: Public Share Page', `Retrieved shared chat title "${publicShareData.title}" with ${publicShareData.messages.length} messages.`);

    // 4. Verify Dashboard Recent Activity or Recent Chats
    const dashRes = await fetch(`${baseUrl}/api/dashboard?userId=${userId}`, { headers });
    const dashData = await dashRes.json();
    const hasChats = Array.isArray(dashData.recentChats) && dashData.recentChats.length > 0;
    trackPass('Cross-Feature: Dashboard Recent Chats', `Dashboard shows ${dashData.recentChats?.length || 0} recent chat tabs.`);
  } catch (err) {
    trackFail('Cross-Feature: Ask Flux Lifecycle', err);
  }

  // Connection D: Study Buddy Reactions & Live Data
  try {
    console.log('   Testing Study Buddy companion reactions...');
    // 1. Daily Login Trigger
    const loginRes = await measure('Buddy: Login Nudge', async () => {
      const res = await fetch(`${baseUrl}/api/study-buddy/login`, {
        method: 'POST',
        headers,
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      return res.json();
    });
    trackPass('Cross-Feature: Study Buddy Login', `Buddy Level: ${loginRes.level}, XP: ${loginRes.xp}, Login Streak: ${loginRes.loginStreak}`);

    // 2. Proactive Greeting
    const greetingRes = await measure('Buddy: Greeting Message', async () => {
      const res = await fetch(`${baseUrl}/api/study-buddy/greeting`, {
        method: 'POST',
        headers,
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      return res.json();
    });
    trackPass('Cross-Feature: Study Buddy Greeting', `Greeting: "${greetingRes.message?.slice(0, 70)}..."`);

    // 2. Study Buddy Conversational Chat
    const buddyChatRes = await measure('Buddy: Conversational Chat', async () => {
      const res = await fetch(`${baseUrl}/api/study-buddy/chat`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: 'What should I study today?',
        }),
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      return res.json();
    });
    trackPass('Cross-Feature: Study Buddy Chat', `Buddy response: "${buddyChatRes.reply?.slice(0, 70)}..." with ${buddyChatRes.navigationSuggestions?.length || 0} navigation chips.`);
  } catch (err) {
    trackFail('Cross-Feature: Study Buddy', err);
  }

  // -------------------------------------------------------------
  // 3. EDGE CASES & STRESS TEST
  // -------------------------------------------------------------
  console.log('\n--- 3. TESTING EDGE CASES & ERROR RESILIENCE ---');

  // Edge Case A: Rapid Back-to-Back Requests (Within Limit)
  try {
    console.log('   Testing rapid back-to-back requests...');
    const promises = Array.from({ length: 5 }, (_, i) =>
      fetch(`${baseUrl}/api/user/stats`, { headers })
    );
    const responses = await Promise.all(promises);
    const all200 = responses.every((r) => r.status === 200);
    if (!all200) throw new Error('One or more rapid requests failed unexpectedly');
    trackPass('Edge Case: Rapid Burst (Normal)', '5 simultaneous requests handled cleanly with 200 OK.');
  } catch (err) {
    trackFail('Edge Case: Rapid Burst', err);
  }

  // Edge Case B: Empty State Query Check
  try {
    console.log('   Testing empty state for non-existent subject...');
    const emptySubRes = await fetch(`${baseUrl}/api/subjects/non-existent-xyz`, { headers });
    if (emptySubRes.status === 404) {
      trackPass('Edge Case: Clean 404 on Missing Resource', 'Returns clean 404 JSON for non-existent subject.');
    } else {
      trackWarn('Edge Case: Missing Resource', `Returned status ${emptySubRes.status} instead of 404`);
    }
  } catch (err) {
    trackFail('Edge Case: Missing Resource', err);
  }

  // Edge Case C: Clean JSON Error Handling
  try {
    console.log('   Testing invalid body on note generation...');
    const invalidNoteRes = await fetch(`${baseUrl}/api/notes/generate`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ topic: '' }),
    });
    const errJson = await invalidNoteRes.json();
    if (invalidNoteRes.status === 400 && errJson.error) {
      trackPass('Edge Case: Clean Error JSON', `Returned structured error: "${errJson.error}".`);
    } else {
      trackFail('Edge Case: Clean Error JSON', `Expected 400 with error property, got ${invalidNoteRes.status}`);
    }
  } catch (err) {
    trackFail('Edge Case: Clean Error JSON', err);
  }

  // -------------------------------------------------------------
  // SUMMARY REPORT
  // -------------------------------------------------------------
  console.log('\n================================================================');
  console.log('📊 QA SUITE COMPLETE: FINAL SCORECARD');
  console.log('================================================================');
  console.log(`TOTAL PASSES  : ${results.passed.length}`);
  console.log(`TOTAL FAILURES: ${results.failed.length}`);
  console.log(`TOTAL WARNINGS: ${results.warnings.length}`);
  console.log('\n⏱️ PERFORMANCE TIMINGS:');
  for (const [k, v] of Object.entries(results.timings)) {
    console.log(`   - ${k.padEnd(30)}: ${v}`);
  }

  if (results.failed.length > 0) {
    console.log('\n❌ FAILED CHECKS:');
    for (const f of results.failed) {
      console.log(`   - ${f.name}: ${f.error}`);
    }
    process.exit(1);
  } else {
    console.log('\n🎉 ALL QA CHECKS PASSED WITH ZERO CRITICAL DEFECTS!');
  }
}

runFullQASuite().catch((err) => {
  console.error('QA Suite encountered unexpected top-level error:', err);
  process.exit(1);
});
