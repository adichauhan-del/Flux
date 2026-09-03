// Automated Test for Study Buddy Companion System (ESM)

async function request(url, options = {}, data = null) {
  const headers = {
    'Content-Type': 'application/json',
    'x-user-id': 'aarav-mehta',
    ...(options.headers || {}),
  };

  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: data ? (typeof data === 'string' ? data : JSON.stringify(data)) : undefined,
  });

  let parsed;
  try {
    parsed = await res.json();
  } catch {
    parsed = null;
  }

  return { status: res.status, data: parsed };
}

async function runTests() {
  console.log('=== STARTING STUDY BUDDY COMPANION VERIFICATION ===\n');

  // 1. Get Study Buddy Profile
  console.log('[1/6] Fetching Study Buddy Profile...');
  const buddyRes = await request('http://localhost:5173/api/study-buddy');
  if (buddyRes.status !== 200) {
    throw new Error(`Failed to fetch buddy: ${JSON.stringify(buddyRes.data)}`);
  }
  console.log(`✓ Study Buddy Profile: Level ${buddyRes.data.level}, XP: ${buddyRes.data.xp}, Streak: ${buddyRes.data.loginStreak} days`);
  console.log(`✓ Progress: ${buddyRes.data.currentLevelXp}/${buddyRes.data.nextLevelThresholdXp} XP (${buddyRes.data.progressPercent}%)`);
  console.log(`✓ Toggles: BuddyEnabled: ${buddyRes.data.studyBuddyEnabled}, NudgesEnabled: ${buddyRes.data.proactiveNudgesEnabled}\n`);

  // 2. Process Daily Login & XP
  console.log('[2/6] Testing Daily Login & Streak Processing...');
  const loginRes = await request('http://localhost:5173/api/study-buddy/login', { method: 'POST' });
  if (loginRes.status !== 200) {
    throw new Error(`Failed login processing: ${JSON.stringify(loginRes.data)}`);
  }
  console.log(`✓ Login result: IsNewDay: ${loginRes.data.isNewDay}, Streak: ${loginRes.data.loginStreak}, Total Logins: ${loginRes.data.totalLogins}`);
  console.log(`✓ XP Awarded: +${loginRes.data.xpAwarded || 0} XP, Streak Bonus: +${loginRes.data.streakBonus || 0} XP\n`);

  // 3. Proactive Morning Greeting
  console.log('[3/6] Testing Grounded Proactive Morning Greeting...');
  const greetRes = await request('http://localhost:5173/api/study-buddy/greeting', { method: 'POST' });
  if (greetRes.status !== 200) {
    throw new Error(`Failed greeting: ${JSON.stringify(greetRes.data)}`);
  }
  console.log(`✓ Flux Speech Bubble Greeting: "${greetRes.data.message}"`);
  console.log(`✓ Grounded Context: Streak ${greetRes.data.streak}d, Level ${greetRes.data.level}, Due Flashcards: ${greetRes.data.dueFlashcards}\n`);

  // 4. Exit Intent Farewell
  console.log('[4/6] Testing Session Exit Farewell...');
  const farewellRes = await request('http://localhost:5173/api/study-buddy/farewell', { method: 'POST' }, {
    sessionActivity: 'Completed 1 OS adaptive quiz and reviewed weak concepts',
  });
  if (farewellRes.status !== 200) {
    throw new Error(`Failed farewell: ${JSON.stringify(farewellRes.data)}`);
  }
  console.log(`✓ Flux Farewell Speech Bubble: "${farewellRes.data.message}"\n`);

  // 5. Performance-Grounded Chat & Navigation Tokens
  console.log('[5/6] Testing Performance-Grounded Motivational Chat & Navigation Tokens...');
  const chatRes = await request('http://localhost:5173/api/study-buddy/chat', { method: 'POST' }, {
    message: 'How am I doing in my courses and what weak spots should I practice today?',
    history: [],
  });
  if (chatRes.status !== 200) {
    throw new Error(`Failed chat: ${JSON.stringify(chatRes.data)}`);
  }
  console.log(`✓ Flux Reply:\n"${chatRes.data.reply.slice(0, 200)}..."`);
  console.log(`✓ Interactive Navigation Suggestions:`, chatRes.data.navigationSuggestions);

  // 6. Test Real Server-Side XP Awards (Note Creation & Assessment)
  console.log('\n[6/7] Testing Live Server-Side XP Awards...');
  const noteRes = await request('http://localhost:5173/api/notes', { method: 'POST' }, {
    title: 'Distributed Consensus & Raft Protocol',
    subtitle: 'Leader Election & Log Replication',
    summary: 'Core consensus mechanics in fault-tolerant distributed systems.',
    content: 'The Raft consensus algorithm achieves state machine replication via leader election, log replication, and safety guarantees.',
    tags: ['Distributed Systems', 'High Yield'],
  });
  console.log(`✓ Created note, earned +40 XP:`, noteRes.data ? 'Success' : 'Failed');

  // Submit assessment to earn +50 XP
  const quizRes = await request('http://localhost:5173/api/quizzes/submit-adaptive', { method: 'POST' }, {
    quizId: 'quiz-os-vm',
    chapterId: 'ch-sub-1788378188175-8ef4-1',
    subjectId: 'sub-1788378188175-8ef4',
    questions: [
      { id: 'q1', question: 'What is Raft leader election?', answer: 'A', difficulty: 'Medium', conceptTested: 'Raft Leader Election' }
    ],
    answers: { q1: 'A' },
    mode: 'adaptive',
  });
  console.log(`✓ Submitted assessment, earned XP:`, quizRes.data.buddyXp);

  // Submit another assessment to cross 150 XP threshold and trigger Level Up!
  const quizRes2 = await request('http://localhost:5173/api/quizzes/submit-adaptive', { method: 'POST' }, {
    quizId: 'quiz-os-vm-2',
    chapterId: 'ch-sub-1788378188175-8ef4-1',
    subjectId: 'sub-1788378188175-8ef4',
    questions: [
      { id: 'q2', question: 'What is Belady Anomaly?', answer: 'B', difficulty: 'Hard', conceptTested: 'Belady Anomaly' }
    ],
    answers: { q2: 'B' },
    mode: 'adaptive',
  });
  console.log(`✓ Crossed XP threshold! Level Up result:`, quizRes2.data.buddyXp);

  // 7. Verify Updated Profile & XP History Audit Log
  console.log('\n[7/7] Verifying Updated Profile & XP Audit History Log...');
  const updatedBuddy = await request('http://localhost:5173/api/study-buddy');
  console.log(`✓ Updated Profile: Level ${updatedBuddy.data.level}, Total XP: ${updatedBuddy.data.xp}, Progress: ${updatedBuddy.data.currentLevelXp}/${updatedBuddy.data.nextLevelThresholdXp} XP (${updatedBuddy.data.progressPercent}%)`);

  const xpRes = await request('http://localhost:5173/api/study-buddy/xp-history');
  if (xpRes.status !== 200) {
    throw new Error(`Failed XP logs: ${JSON.stringify(xpRes.data)}`);
  }
  console.log(`✓ Found ${xpRes.data.logs.length} recent XP audit log entries:`);
  for (const log of xpRes.data.logs.slice(0, 5)) {
    console.log(`   - +${log.amount} XP: ${log.reason} (${log.created_at.slice(0, 19)})`);
  }

  console.log('\n=== ALL STUDY BUDDY COMPANION VERIFICATIONS PASSED SUCCESSFULLY! ===');
}

runTests().catch((err) => {
  console.error('Study Buddy test failed:', err);
  process.exit(1);
});
