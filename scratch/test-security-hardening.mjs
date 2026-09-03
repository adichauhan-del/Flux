async function runSecurityAuditTests() {
  console.log('=== STARTING PR•FLUX COMPREHENSIVE SECURITY AUDIT & HARDENING TEST ===\n');

  const baseUrl = 'http://localhost:5173';
  const defaultHeaders = {
    'Content-Type': 'application/json',
    'x-user-id': 'aarav-mehta',
  };

  let passedTests = 0;
  let totalTests = 0;

  function assert(condition, description) {
    totalTests++;
    if (condition) {
      passedTests++;
      console.log(`   ✅ PASS: ${description}`);
    } else {
      console.error(`   ❌ FAIL: ${description}`);
      throw new Error(`Assertion failed: ${description}`);
    }
  }

  // 1. Rate Limit Headers Verification
  console.log('1. Verifying Standard Rate Limiting Headers on API...');
  const rlRes = await fetch(`${baseUrl}/api/user/stats`, { headers: defaultHeaders });
  const limit = rlRes.headers.get('ratelimit-limit');
  const remaining = rlRes.headers.get('ratelimit-remaining');
  const reset = rlRes.headers.get('ratelimit-reset');
  console.log(`   Headers received: RateLimit-Limit=${limit}, RateLimit-Remaining=${remaining}, RateLimit-Reset=${reset}`);
  assert(limit !== null && remaining !== null, 'RateLimit headers present on API response');

  // 2. User ID Sanitization & Traversal Prevention
  console.log('\n2. Testing User ID Sanitization & Traversal Prevention in authenticateUser...');
  const maliciousUserIds = [
    '../../etc/passwd',
    'admin/../secrets',
    '<script>alert(1)</script>',
    "user'; DROP TABLE users;--",
    'user$eval(cmd)',
    'user|rm -rf',
  ];

  for (const badId of maliciousUserIds) {
    const res = await fetch(`${baseUrl}/api/user/stats`, {
      headers: { ...defaultHeaders, 'x-user-id': badId },
    });
    console.log(`   Testing malformed userId "${badId.slice(0, 25)}" -> HTTP status: ${res.status}`);
    assert(res.status === 400, `Rejected malicious user ID "${badId.slice(0, 25)}" with 400`);
  }

  const goodRes = await fetch(`${baseUrl}/api/user/stats`, {
    headers: { ...defaultHeaders, 'x-user-id': 'aarav_mehta.student-01' },
  });
  assert(goodRes.status === 200, 'Accepted valid alphanumeric user ID format');

  // 3. Input Validation on /api/askflux
  console.log('\n3. Testing Input Validation on Ask Flux & AI Query Proxy...');
  // 3a. Empty query rejection
  const emptyQueryRes = await fetch(`${baseUrl}/api/askflux`, {
    method: 'POST',
    headers: defaultHeaders,
    body: JSON.stringify({ query: '   ' }),
  });
  assert(emptyQueryRes.status === 400, 'Rejected empty query string with 400');

  // 3b. Excessively long query rejection (> 4,000 chars)
  const hugeQuery = 'A'.repeat(4500);
  const hugeQueryRes = await fetch(`${baseUrl}/api/askflux`, {
    method: 'POST',
    headers: defaultHeaders,
    body: JSON.stringify({ query: hugeQuery }),
  });
  assert(hugeQueryRes.status === 400, 'Rejected oversized query (>4,000 chars) with 400');

  // 3c. SSRF URL rejection (cloud metadata / private IP)
  const ssrfUrls = [
    'http://169.254.169.254/latest/meta-data',
    'http://localhost:8080/admin',
    'http://127.0.0.1:3000/internal',
    'http://10.0.0.1/secrets',
    'ftp://evil.com/file',
  ];

  for (const badUrl of ssrfUrls) {
    const ssrfRes = await fetch(`${baseUrl}/api/askflux`, {
      method: 'POST',
      headers: defaultHeaders,
      body: JSON.stringify({
        query: 'Analyze this article',
        urls: [badUrl],
      }),
    });
    console.log(`   Testing SSRF URL "${badUrl}" -> HTTP status: ${ssrfRes.status}`);
    assert(ssrfRes.status === 400, `Rejected SSRF / private IP URL "${badUrl}" with 400`);
  }

  // 3d. Valid Ask Flux query
  const validAskRes = await fetch(`${baseUrl}/api/askflux`, {
    method: 'POST',
    headers: defaultHeaders,
    body: JSON.stringify({
      query: 'What is Belady anomaly in virtual memory in one sentence?',
      urls: ['https://en.wikipedia.org/wiki/B%C3%A9l%C3%A1dy%27s_anomaly'],
    }),
  });
  assert(validAskRes.status === 200, 'Accepted valid Ask Flux query with public URL');

  // 4. Input Validation on Note Generation
  console.log('\n4. Testing Input Validation on Smart Note Generation...');
  const emptyTopicRes = await fetch(`${baseUrl}/api/notes/generate`, {
    method: 'POST',
    headers: defaultHeaders,
    body: JSON.stringify({ topic: '' }),
  });
  assert(emptyTopicRes.status === 400, 'Rejected empty topic with 400');

  const oversizedTopicRes = await fetch(`${baseUrl}/api/notes/generate`, {
    method: 'POST',
    headers: defaultHeaders,
    body: JSON.stringify({ topic: 'X'.repeat(300) }),
  });
  assert(oversizedTopicRes.status === 400, 'Rejected oversized topic (>250 chars) with 400');

  // 5. Input Validation on AI Personality Selector
  console.log('\n5. Testing Input Validation on AI Personality Selector...');
  const invalidPersonaRes = await fetch(`${baseUrl}/api/settings/ai-personality`, {
    method: 'PATCH',
    headers: defaultHeaders,
    body: JSON.stringify({ aiPersonality: 'hacker_persona' }),
  });
  assert(invalidPersonaRes.status === 400, 'Rejected unauthorized AI personality with 400');

  const validPersonaRes = await fetch(`${baseUrl}/api/settings/ai-personality`, {
    method: 'PATCH',
    headers: defaultHeaders,
    body: JSON.stringify({ aiPersonality: 'genz' }),
  });
  assert(validPersonaRes.status === 200, 'Accepted valid AI personality ("genz") with 200');

  // 6. Input Validation on Study Buddy Chat
  console.log('\n6. Testing Input Validation on Study Buddy Chat...');
  const emptyBuddyRes = await fetch(`${baseUrl}/api/study-buddy/chat`, {
    method: 'POST',
    headers: defaultHeaders,
    body: JSON.stringify({ message: '' }),
  });
  assert(emptyBuddyRes.status === 400, 'Rejected empty study buddy message with 400');

  const oversizedBuddyRes = await fetch(`${baseUrl}/api/study-buddy/chat`, {
    method: 'POST',
    headers: defaultHeaders,
    body: JSON.stringify({ message: 'Y'.repeat(2500) }),
  });
  assert(oversizedBuddyRes.status === 400, 'Rejected oversized study buddy message with 400');

  // 7. Input Validation on Assessment Submissions
  console.log('\n7. Testing Input Validation on Assessment Submissions...');
  const badAnswersRes = await fetch(`${baseUrl}/api/quizzes/submit-adaptive`, {
    method: 'POST',
    headers: defaultHeaders,
    body: JSON.stringify({ answers: 'not-an-object' }),
  });
  assert(badAnswersRes.status === 400, 'Rejected invalid answers payload with 400');

  console.log(`\n======================================================`);
  console.log(`🎉 ALL ${passedTests}/${totalTests} SECURITY TESTS PASSED SUCCESSFULLY!`);
  console.log(`======================================================\n`);
}

runSecurityAuditTests().catch((err) => {
  console.error('Security audit test failed:', err);
  process.exit(1);
});
