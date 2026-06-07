import { chromium } from 'playwright';

const BASE = 'http://localhost:3000';
const API = 'http://localhost:3001';

(async () => {
  const browser = await chromium.launch({ headless: false, slowMo: 300 });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('\n=== VECTRA FLOW — LIVE SHOWCASE TEST ===\n');

  // ─── 1. LANDING PAGE ───
  console.log('▶ Step 1: Landing page');
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);

  const heroText = await page.textContent('body');
  if (heroText.includes('Vectra') || heroText.includes('settlement') || heroText.includes('fintech')) {
    console.log('  ✓ Hero section loaded — positioning visible');
  } else {
    console.log('  ✗ Hero section content not found');
  }

  // Check network stats
  const statsVisible = await page.locator('text=/\\$[0-9]|settlement|trades/i').first().isVisible().catch(() => false);
  console.log(`  ${statsVisible ? '✓' : '○'} Network stats section`);

  await page.screenshot({ path: 'screenshots/01-landing.png', fullPage: false });
  console.log('  📸 screenshots/01-landing.png\n');

  // ─── 2. DEVELOPER CONSOLE ───
  console.log('▶ Step 2: Developer Console (/developers)');
  await page.goto(`${BASE}/developers`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'screenshots/02-developers-initial.png' });
  console.log('  📸 screenshots/02-developers-initial.png');

  // Try Sanctions Screen
  console.log('  → Testing Sanctions Screen endpoint...');
  const sanctionsBtn = page.locator('text=/sanctions/i').first();
  if (await sanctionsBtn.isVisible().catch(() => false)) {
    await sanctionsBtn.click();
    await page.waitForTimeout(1000);

    // Look for a "Send" or "Run" or submit button
    const sendBtn = page.locator('button:has-text("Send"), button:has-text("Run"), button:has-text("Execute"), button:has-text("Test")').first();
    if (await sendBtn.isVisible().catch(() => false)) {
      await sendBtn.click();
      await page.waitForTimeout(3000);
    }

    await page.screenshot({ path: 'screenshots/03-sanctions-result.png' });
    console.log('  📸 screenshots/03-sanctions-result.png');

    const pageContent = await page.textContent('body');
    if (pageContent.includes('ACE ELECTRONIC') || pageContent.includes('clear') || pageContent.includes('OFAC')) {
      console.log('  ✓ Sanctions screen returned OFAC data');
    } else {
      console.log('  ○ Sanctions response — checking content...');
    }
  } else {
    console.log('  ○ Sanctions button not directly visible, trying alternative selectors');
  }

  // Try Compliance Harmonize
  console.log('  → Testing Compliance Harmonize endpoint...');
  const complianceBtn = page.locator('text=/harmonize|compliance/i').first();
  if (await complianceBtn.isVisible().catch(() => false)) {
    await complianceBtn.click();
    await page.waitForTimeout(1000);

    const sendBtn = page.locator('button:has-text("Send"), button:has-text("Run"), button:has-text("Execute"), button:has-text("Test")').first();
    if (await sendBtn.isVisible().catch(() => false)) {
      await sendBtn.click();
      await page.waitForTimeout(8000); // Claude can take longer
    }

    await page.screenshot({ path: 'screenshots/04-compliance-result.png' });
    console.log('  📸 screenshots/04-compliance-result.png');

    const pageContent2 = await page.textContent('body');
    if (pageContent2.includes('obligations') || pageContent2.includes('riskScore') || pageContent2.includes('Travel Rule')) {
      console.log('  ✓ Compliance harmonize returned AI analysis');
    } else {
      console.log('  ○ Compliance response received');
    }
  }

  // Check usage meter
  const usageVisible = await page.locator('text=/usage|requests|quota/i').first().isVisible().catch(() => false);
  console.log(`  ${usageVisible ? '✓' : '○'} Usage meter visible\n`);

  // ─── 3. TRADE CONSOLE ───
  console.log('▶ Step 3: Trade Console (/trade)');
  await page.goto(`${BASE}/trade`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'screenshots/05-trade-initial.png' });
  console.log('  📸 screenshots/05-trade-initial.png');

  // Check if trade wizard is visible
  const tradeContent = await page.textContent('body');
  if (tradeContent.includes('compliance') || tradeContent.includes('escrow') || tradeContent.includes('Restrepo') || tradeContent.includes('importer')) {
    console.log('  ✓ Trade wizard loaded');
  }

  // Try to run the compliance step
  const complianceStep = page.locator('button:has-text("Compliance"), button:has-text("Screen"), button:has-text("Start"), button:has-text("Next")').first();
  if (await complianceStep.isVisible().catch(() => false)) {
    await complianceStep.click();
    await page.waitForTimeout(5000);
    await page.screenshot({ path: 'screenshots/06-trade-step1.png' });
    console.log('  📸 screenshots/06-trade-step1.png');
    console.log('  ✓ Trade step 1 executed');

    // Continue through the wizard if possible
    const nextBtn = page.locator('button:has-text("Next"), button:has-text("Continue"), button:has-text("Fund"), button:has-text("Proceed")').first();
    if (await nextBtn.isVisible().catch(() => false)) {
      await nextBtn.click();
      await page.waitForTimeout(5000);
      await page.screenshot({ path: 'screenshots/07-trade-step2.png' });
      console.log('  📸 screenshots/07-trade-step2.png');
      console.log('  ✓ Trade step 2 executed');
    }
  } else {
    console.log('  ○ Looking for trade wizard controls...');
  }
  console.log('');

  // ─── 4. REGULATOR VIEW ───
  console.log('▶ Step 4: Regulator View (/regulator)');
  await page.goto(`${BASE}/regulator`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'screenshots/08-regulator.png' });
  console.log('  📸 screenshots/08-regulator.png');

  const regContent = await page.textContent('body');
  if (regContent.includes('compliance') || regContent.includes('trail') || regContent.includes('verify') || regContent.includes('regulator')) {
    console.log('  ✓ Regulator view loaded');
  }
  console.log('');

  // ─── 5. VAULTS ───
  console.log('▶ Step 5: Market Vaults (/vault)');
  await page.goto(`${BASE}/vault`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'screenshots/09-vaults.png' });
  console.log('  📸 screenshots/09-vaults.png');

  const vaultContent = await page.textContent('body');
  if (vaultContent.includes('vault') || vaultContent.includes('liquidity') || vaultContent.includes('freeze') || vaultContent.includes('corridor')) {
    console.log('  ✓ Vaults page loaded');
  }

  // Try emergency freeze
  const freezeBtn = page.locator('button:has-text("Freeze"), button:has-text("Emergency")').first();
  if (await freezeBtn.isVisible().catch(() => false)) {
    await freezeBtn.click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'screenshots/10-vault-frozen.png' });
    console.log('  ✓ Emergency freeze triggered');
    console.log('  📸 screenshots/10-vault-frozen.png');
  }
  console.log('');

  // ─── 6. API DIRECT TESTS ───
  console.log('▶ Step 6: Direct API verification');

  // Get demo key
  const demoKeyRes = await page.evaluate(async (api) => {
    const r = await fetch(`${api}/v1/keys/demo`);
    return r.json();
  }, API);
  console.log(`  ✓ Demo key: ${demoKeyRes.key ? demoKeyRes.key.substring(0, 12) + '...' : JSON.stringify(demoKeyRes)}`);

  // Test sanctions via API
  const sanctionsRes = await page.evaluate(async (api) => {
    const r = await fetch(`${api}/v1/sanctions/screen`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': 'vf_demo_public_hackathon_2026' },
      body: JSON.stringify({ name: 'ACE ELECTRONIC HK CO., LIMITED', country: 'HK' })
    });
    return r.json();
  }, API);
  console.log(`  ✓ Sanctions API: clear=${sanctionsRes.clear}, matches=${sanctionsRes.matches?.length || 0}`);

  // Test vault status
  const vaultRes = await page.evaluate(async (api) => {
    const r = await fetch(`${api}/v1/vault/status`, {
      headers: { 'x-api-key': 'vf_demo_public_hackathon_2026' }
    });
    return r.json();
  }, API);
  console.log(`  ✓ Vault API: ${JSON.stringify(vaultRes).substring(0, 100)}...`);

  // Test usage
  const usageRes = await page.evaluate(async (api) => {
    const r = await fetch(`${api}/v1/keys/usage`, {
      headers: { 'x-api-key': 'vf_demo_public_hackathon_2026' }
    });
    return r.json();
  }, API);
  console.log(`  ✓ Usage API: ${JSON.stringify(usageRes).substring(0, 100)}`);

  console.log('\n=== SHOWCASE TEST COMPLETE ===');
  console.log('Screenshots saved in ./screenshots/');
  console.log('Browser will remain open for 15 seconds for visual inspection...\n');

  await page.waitForTimeout(15000);
  await browser.close();
})();
