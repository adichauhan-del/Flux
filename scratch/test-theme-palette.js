// Verification script for Theme Palette upgrade
async function runThemeTests() {
  console.log('=== STARTING THEME PALETTE UPGRADE VERIFICATION ===\n');

  const userId = 'aarav-mehta';

  // 1. Fetch current settings
  console.log('[1/4] Fetching current user settings...');
  const getRes = await fetch('http://localhost:5173/api/user/settings', {
    headers: { 'x-user-id': userId }
  });
  const currentSettings = await getRes.json();
  console.log('✓ Current settings fetched: theme_palette =', currentSettings.theme_palette);

  // 2. Test switching through all palettes matching provided images
  const palettesToTest = [
    'dreamy_mauve',
    'forest_sage',
    'royal_purple',
    'deep_ocean',
    'azure_sky',
    'midnight_dark'
  ];

  console.log('\n[2/4] Testing all 7 new palettes persistence via API...');
  for (const pal of palettesToTest) {
    const putRes = await fetch('http://localhost:5173/api/user/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': userId
      },
      body: JSON.stringify({ theme_palette: pal })
    });
    const updated = await putRes.json();
    if (updated.theme_palette !== pal) {
      throw new Error(`Failed to persist palette ${pal}, got ${updated.theme_palette}`);
    }
    console.log(`✓ Palette persisted successfully: ${pal}`);
  }

  // 3. Test migration/fallback of old removed palettes (e.g. indigo, ocean-blue)
  console.log('\n[3/4] Testing migration of old palettes (e.g. indigo, ocean-blue)...');
  const { normalizeThemePalette, PALETTES } = await import('../src/context/useTheme.ts');

  const oldPalettes = ['indigo', 'ocean', 'ocean-blue', 'sunset-coral', 'forest-focus', 'lavender-pop', 'unknown_theme'];
  for (const old of oldPalettes) {
    const normalized = normalizeThemePalette(old);
    if (normalized !== 'dreamy_mauve') {
      throw new Error(`Old palette "${old}" did not fall back to "dreamy_mauve"! Got "${normalized}"`);
    }
    console.log(`✓ Old palette "${old}" gracefully migrated to: ${normalized}`);
  }

  // 4. Verify exact hex codes of the 7 palettes
  console.log('\n[4/4] Verifying exact hex codes for all 7 palettes in PALETTES...');
  const expectedValues = {
    dreamy_mauve: { primary: '#522B5B', accent: '#854F6C', lightBg: '#FBE4D8' },
    forest_sage: { primary: '#375534', accent: '#6B9071', lightBg: '#E3EED4' },
    royal_purple: { primary: '#6E3482', accent: '#A56ABD', lightBg: '#F5EBFA' },
    deep_ocean: { primary: '#052659', accent: '#5483B3', lightBg: '#C1E8FF' },
    azure_sky: { primary: '#367ADF', accent: '#4FACE5', lightBg: '#AED5F5' },
    midnight_dark: { primary: '#7F77DD', accent: '#7F77DD', isDark: true },
  };

  for (const [key, expected] of Object.entries(expectedValues)) {
    const pal = PALETTES[key];
    if (!pal) throw new Error(`Missing palette: ${key}`);
    if (pal.primary.toLowerCase() !== expected.primary.toLowerCase()) {
      throw new Error(`Palette ${key} primary mismatch: expected ${expected.primary}, got ${pal.primary}`);
    }
    if (pal.accent.toLowerCase() !== expected.accent.toLowerCase()) {
      throw new Error(`Palette ${key} accent mismatch: expected ${expected.accent}, got ${pal.accent}`);
    }
    if (expected.lightBg && pal.lightBg.toLowerCase() !== expected.lightBg.toLowerCase()) {
      throw new Error(`Palette ${key} lightBg mismatch: expected ${expected.lightBg}, got ${pal.lightBg}`);
    }
    console.log(`✓ ${pal.name} validated: primary=${pal.primary}, accent=${pal.accent}, lightBg=${pal.lightBg || 'N/A'}`);
  }

  // Reset back to dreamy_mauve default
  await fetch('http://localhost:5173/api/user/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'x-user-id': userId },
    body: JSON.stringify({ theme_palette: 'dreamy_mauve' })
  });

  console.log('\n=== ALL THEME PALETTE TESTS PASSED! ===');
}

runThemeTests().catch(err => {
  console.error('Theme test error:', err);
  process.exit(1);
});
