import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const DEMO_EMAIL    = 'workwithstellarforge@gmail.com';
const DEMO_PASSWORD = 'DemoPassword123!';
const APP_URL       = 'http://localhost:5173';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Visual teal cursor overlay ──────────────────────────────────────────────
async function addMouseHelper(page) {
  await page.evaluate(() => {
    let box = document.getElementById('playwright-mouse-pointer');
    if (!box) {
      box = document.createElement('div');
      box.id = 'playwright-mouse-pointer';
      Object.assign(box.style, {
        width: '24px', height: '24px',
        background: 'rgba(0, 201, 167, 0.45)',
        border: '2px solid #00c9a7',
        borderRadius: '50%',
        position: 'fixed', top: '0', left: '0',
        pointerEvents: 'none',
        zIndex: '999999',
        transition: 'transform 0.15s ease, background 0.15s ease',
        transform: 'translate(-50%, -50%)',
        boxShadow: '0 0 12px rgba(0, 201, 167, 0.6)',
      });
      document.body.appendChild(box);
      window.addEventListener('mousemove', (e) => {
        box.style.left = e.clientX + 'px';
        box.style.top  = e.clientY + 'px';
      });
      window.addEventListener('mousedown', () => {
        box.style.transform  = 'translate(-50%, -50%) scale(0.7)';
        box.style.background = 'rgba(239, 68, 68, 0.7)';
        box.style.borderColor = '#ef4444';
      });
      window.addEventListener('mouseup', () => {
        box.style.transform  = 'translate(-50%, -50%) scale(1)';
        box.style.background = 'rgba(0, 201, 167, 0.45)';
        box.style.borderColor = '#00c9a7';
      });
    }
  });
}

// ── Chapter caption banner (bottom-right, never blocks clicks) ───────────────
async function showCaption(page, title, subtitle, duration = 3000) {
  await page.evaluate(({ title, subtitle }) => {
    let cap = document.getElementById('demo-caption-banner');
    if (!cap) {
      cap = document.createElement('div');
      cap.id = 'demo-caption-banner';
      Object.assign(cap.style, {
        position: 'fixed', bottom: '24px', right: '24px',
        zIndex: '999998',
        pointerEvents: 'none',
        background: 'rgba(15, 23, 42, 0.94)',
        color: '#fff',
        padding: '12px 18px',
        borderRadius: '10px',
        border: '1px solid rgba(0, 201, 167, 0.4)',
        boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
        fontFamily: 'Inter, -apple-system, sans-serif',
        maxWidth: '380px',
        transition: 'opacity 0.3s ease, transform 0.3s ease',
      });
      document.body.appendChild(cap);
    }
    cap.style.opacity   = '1';
    cap.style.transform = 'translateY(0)';
    cap.innerHTML = `
      <div style="font-size:14px;font-weight:700;color:#00c9a7;margin-bottom:3px;">${title}</div>
      <div style="font-size:12px;color:#e2e8f0;line-height:1.5;">${subtitle}</div>
    `;
  }, { title, subtitle });

  await sleep(duration);

  await page.evaluate(() => {
    const cap = document.getElementById('demo-caption-banner');
    if (cap) { cap.style.opacity = '0'; cap.style.transform = 'translateY(10px)'; }
  });
}

// ── Dismiss any open modal (Notify/WhatsApp modal) safely ───────────────────
async function dismissModal(page) {
  const modalOverlay = page.locator('.modal-overlay');
  if (await modalOverlay.count() && await modalOverlay.isVisible()) {
    const skipBtn = page.locator('.modal button:has-text("Skip"), .modal button:has-text("Close"), .modal button:has-text("Cancel")').first();
    if (await skipBtn.count() && await skipBtn.isVisible()) {
      await skipBtn.click();
      await sleep(600);
    } else {
      await modalOverlay.click({ position: { x: 10, y: 10 } });
      await sleep(600);
    }
  }
}

// ── Main recording function ─────────────────────────────────────────────────
async function run() {
  const recordingsDir = path.join(process.cwd(), 'demo-recordings');
  if (!fs.existsSync(recordingsDir)) fs.mkdirSync(recordingsDir, { recursive: true });

  console.log('🎥 Launching Chrome headless recorder (1366×768)…');
  const browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    recordVideo: { dir: recordingsDir, size: { width: 1366, height: 768 } },
  });

  const page = await context.newPage();

  // ════════════════════════════════════════════════════
  // CHAPTER 1 — Login
  // ════════════════════════════════════════════════════
  console.log('\n📌 Chapter 1: Login');
  await page.goto(`${APP_URL}/login`, { waitUntil: 'networkidle' });
  await addMouseHelper(page);
  await sleep(1000);

  await showCaption(page, '🔐 Secure Shop Login', 'Role-based access for owners and staff members.', 2500);

  await page.locator('input[type="email"]').click();
  await page.keyboard.type(DEMO_EMAIL, { delay: 45 });
  await sleep(300);

  await page.locator('input[type="password"]').click();
  await page.keyboard.type(DEMO_PASSWORD, { delay: 45 });
  await sleep(500);

  const signInBtn = page.locator('button:has-text("Sign in")');
  await signInBtn.hover(); await sleep(300);
  await signInBtn.click();

  await page.waitForURL(`${APP_URL}/`, { timeout: 20000 });
  await addMouseHelper(page);
  await sleep(1800);

  // ════════════════════════════════════════════════════
  // CHAPTER 2 — Dashboard
  // ════════════════════════════════════════════════════
  console.log('📌 Chapter 2: Dashboard');
  await showCaption(
    page,
    '📊 Operations Dashboard',
    'Live revenue, collections and order-stage breakdown at a glance.',
    3200
  );

  // Hover period chips (Today / This month / All time)
  for (const label of ['Today', 'This month', 'All time']) {
    const chip = page.locator(`.chip:has-text("${label}")`).first();
    if (await chip.count()) { await chip.hover(); await sleep(600); await chip.click(); await sleep(800); }
  }

  // Show the stage grid
  await showCaption(
    page,
    '📦 Orders by Status',
    'Click any stage card to instantly filter and view those orders.',
    2800
  );

  // Hover each stage card briefly
  const stageCards = page.locator('.stage-card');
  const stageCount = await stageCards.count();
  for (let i = 0; i < stageCount; i++) {
    await stageCards.nth(i).hover(); await sleep(350);
  }
  await sleep(600);

  // ════════════════════════════════════════════════════
  // CHAPTER 3 — New Order + Speed Dial
  // ════════════════════════════════════════════════════
  console.log('📌 Chapter 3: New Order & Speed Dial');
  const newOrderBtn = page.locator('a:has-text("New Order"), a:has-text("New order")').first();
  await newOrderBtn.hover(); await sleep(300);
  await newOrderBtn.click();

  await page.waitForURL('**/orders/new', { timeout: 10000 });
  await addMouseHelper(page);
  await sleep(1200);

  await showCaption(
    page,
    '➕ New Order — Counter Intake',
    'Create a new laundry order in under 30 seconds.',
    2800
  );

  // Customer Phone & Name
  const waInput = page.locator('input[placeholder*="10-digit" i]').first();
  if (await waInput.count()) {
    await waInput.click();
    await page.keyboard.type('9823412345', { delay: 55 });
    await sleep(400);
  }

  const nameInput = page.locator('input[placeholder*="Ravi Kumar" i], input[placeholder*="Customer name" i]').first();
  if (await nameInput.count()) {
    await nameInput.click();
    await page.keyboard.type('Aakash Sharma', { delay: 65 });
    await sleep(400);
  }

  // Scroll Speed Dial into view
  const speedDialBox = page.locator('.speed-dial-box');
  if (await speedDialBox.count()) {
    await speedDialBox.scrollIntoViewIfNeeded();
    await sleep(700);

    await showCaption(
      page,
      '⚡ Speed Dial — One-Tap Counter Billing',
      'Numbered tiles let staff add items instantly — no typing product names.',
      3500
    );

    // ── Speed Dial Item 1 (Tile 1: Wash & Fold KG)
    const btn1 = speedDialBox.locator('button').filter({ hasText: /^1$/ }).first();
    if (await btn1.count()) {
      await btn1.hover(); await sleep(400);
      await btn1.click(); await sleep(700);

      await showCaption(
        page,
        '⚡ Speed Dial #1 — Wash & Fold (KG)',
        'Enter weight in KG plus number of garment pieces for accurate tracking.',
        2800
      );

      const qtyInput = speedDialBox.locator('form input[type="number"]').first();
      await qtyInput.click({ clickCount: 3 });
      await page.keyboard.type('4.5', { delay: 60 });
      await sleep(300);

      const pcsInput = speedDialBox.locator('form input[placeholder*="e.g. 6" i]').first();
      if (await pcsInput.count()) {
        await pcsInput.click({ clickCount: 3 });
        await page.keyboard.type('12', { delay: 60 });
        await sleep(300);
      }

      const addBtn = speedDialBox.locator('form button[type="submit"]').first();
      await addBtn.hover(); await sleep(300);
      await addBtn.click(); await sleep(900);
    }

    // ── Speed Dial Item 2 (Tile 3: Bedsheet / Blanket)
    const btn2 = speedDialBox.locator('button').filter({ hasText: /^3$/ }).first();
    if (await btn2.count()) {
      await showCaption(page, '⚡ Speed Dial #3 — Bedding & Heavy Linens', 'Quick-add bulky items with individual piece counts.', 2600);
      await btn2.hover(); await sleep(400);
      await btn2.click(); await sleep(600);

      const qtyInput2 = speedDialBox.locator('form input[type="number"]').first();
      await qtyInput2.click({ clickCount: 3 });
      await page.keyboard.type('2', { delay: 60 });
      await sleep(300);

      const pcsInput2 = speedDialBox.locator('form input[placeholder*="e.g. 6" i]').first();
      if (await pcsInput2.count()) {
        await pcsInput2.click({ clickCount: 3 });
        await page.keyboard.type('2', { delay: 60 });
        await sleep(300);
      }

      const addBtn2 = speedDialBox.locator('form button[type="submit"]').first();
      await addBtn2.hover(); await sleep(300);
      await addBtn2.click(); await sleep(900);
    }

    // ── Speed Dial Item 3 (Tile 4: Iron Hand Press)
    const btn3 = speedDialBox.locator('button').filter({ hasText: /^4$/ }).first();
    if (await btn3.count()) {
      await showCaption(page, '⚡ Speed Dial #4 — Iron Hand Press', 'Per-piece pricing auto-calculated on add.', 2400);
      await btn3.hover(); await sleep(400);
      await btn3.click(); await sleep(600);

      const qtyInput3 = speedDialBox.locator('form input[type="number"]').first();
      await qtyInput3.click({ clickCount: 3 });
      await page.keyboard.type('5', { delay: 60 });
      await sleep(300);

      const addBtn3 = speedDialBox.locator('form button[type="submit"]').first();
      await addBtn3.hover(); await sleep(300);
      await addBtn3.click(); await sleep(1000);
    }
  }

  // ── Advance Payment
  const paymentGroup = page.locator('.form-group:has-text("Payment")');
  await paymentGroup.scrollIntoViewIfNeeded();
  await sleep(800);

  await showCaption(
    page,
    '💳 Advance / Partial Payment',
    'Record a token advance at counter — balance tracked automatically.',
    3000
  );

  const paySelect = page.locator('.form-group:has-text("Payment") select').first();
  if (await paySelect.count()) {
    await paySelect.hover();
    await sleep(300);
    await paySelect.selectOption('partial');
    await sleep(800);

    const paidInput = page.locator('.form-group:has-text("Amount received") input').first();
    if (await paidInput.count()) {
      await paidInput.hover();
      await sleep(300);
      await paidInput.click();
      await page.keyboard.type('200', { delay: 60 });
      await sleep(600);
    }
  }

  // Also select Auto-generate bill
  const autoGenBillBtn = page.locator('button:has-text("Auto-generate")').first();
  if (await autoGenBillBtn.count()) {
    await autoGenBillBtn.hover();
    await sleep(300);
    await autoGenBillBtn.click();
    await sleep(600);
  }

  // Scroll to grand total & button
  await page.locator('button:has-text("Create order")').first().scrollIntoViewIfNeeded();
  await sleep(800);

  // ── Create Order
  console.log('💾 Creating order…');
  const createBtn = page.locator('button:has-text("Create order")').first();
  await createBtn.hover();
  await sleep(400);
  await createBtn.click();

  // Wait specifically for navigating away from /orders/new to /orders/:id
  await page.waitForURL(url => url.pathname.startsWith('/orders/') && !url.pathname.includes('/new'), { timeout: 20000 });
  await addMouseHelper(page);
  await sleep(1500);

  // Check if initial notify modal popped up (triggered by ?notify=1 on order creation)
  const initialModal = page.locator('.modal-overlay');
  if (await initialModal.count() && await initialModal.isVisible()) {
    await showCaption(
      page,
      '💬 Instant Customer Notification',
      'Option to immediately WhatsApp customer the bill & tracking link.',
      2800
    );
    await sleep(1000);
    await dismissModal(page);
  }

  // ════════════════════════════════════════════════════
  // CHAPTER 4 — Order Detail
  // ════════════════════════════════════════════════════
  console.log('📌 Chapter 4: Order Detail');
  await showCaption(
    page,
    '📋 Order Detail — Full Audit Trail',
    'Every change, stage move and payment is logged with timestamp.',
    3200
  );

  // Show stepper
  const stepper = page.locator('.stepper');
  if (await stepper.count()) { await stepper.scrollIntoViewIfNeeded(); await sleep(1200); }

  // Show items table
  const itemsSection = page.locator('text=Items').first();
  if (await itemsSection.count()) { await itemsSection.scrollIntoViewIfNeeded(); await sleep(1000); }

  await sleep(600);

  // ════════════════════════════════════════════════════
  // CHAPTER 5 — Bill & Tracking Link
  // ════════════════════════════════════════════════════
  console.log('📌 Chapter 5: Bill & Tracking');

  // Scroll down to right sidebar (Bill card)
  const billCard = page.locator('.card:has-text("Bill")').first();
  if (await billCard.count()) {
    await billCard.scrollIntoViewIfNeeded(); await sleep(700);

    await showCaption(
      page,
      '🧾 Invoice — Thermal or PDF',
      'Auto-generate a PDF invoice or print directly on a Bluetooth thermal printer.',
      3200
    );

    const viewBillBtn = page.locator('a:has-text("View invoice"), a:has-text("View / Download bill")').first();
    if (await viewBillBtn.count()) { await viewBillBtn.hover(); await sleep(1200); }

    const thermalBtn = page.locator('button:has-text("Thermal printer")').first();
    if (await thermalBtn.count()) { await thermalBtn.hover(); await sleep(1000); }
  }

  // Customer tracking link
  const trackCard = page.locator('.card:has-text("tracking")').first();
  if (await trackCard.count()) {
    await trackCard.scrollIntoViewIfNeeded(); await sleep(700);

    await showCaption(
      page,
      '🔗 Customer Self-Tracking Link',
      'Share a unique QR / link so customers track their order status without calling.',
      3000
    );

    const copyBtn = page.locator('button:has-text("Copy link")').first();
    if (await copyBtn.count()) { await copyBtn.hover(); await sleep(1000); }

    const openBtn = page.locator('a:has-text("Open")').first();
    if (await openBtn.count()) { await openBtn.hover(); await sleep(800); }
  }
  await sleep(600);

  // ════════════════════════════════════════════════════
  // CHAPTER 6 — Stage Progression + WhatsApp Notification
  // ════════════════════════════════════════════════════
  console.log('📌 Chapter 6: Stage progression');

  // Scroll back to stage stepper / action buttons
  if (await stepper.count()) { await stepper.scrollIntoViewIfNeeded(); await sleep(500); }

  await showCaption(
    page,
    '🔄 Stage Pipeline — Clothes Received → Processing',
    'One click moves the order and notifies the customer automatically.',
    3200
  );

  // Move: Received → Processing
  let moveBtn = page.locator('button:has-text("Move to"), button:has-text("Mark as")').first();
  if (await moveBtn.count()) {
    await moveBtn.hover(); await sleep(400);
    await moveBtn.click(); await sleep(1400);

    // WhatsApp Notify Modal
    const notifyModal = page.locator('.modal:has-text("WhatsApp"), .modal:has-text("Notify"), .modal').first();
    if (await notifyModal.count() && await notifyModal.isVisible()) {
      await showCaption(
        page,
        '💬 WhatsApp Customer Notification',
        'Instantly message the customer when their order stage changes.',
        2800
      );
      await sleep(1000);
      await dismissModal(page);
    }
  }

  await sleep(500);

  // Move: Processing → Ready for Collection
  await showCaption(page, '🔄 Processing → Ready for Collection', 'Real-time status update for the customer tracking link.', 2800);
  moveBtn = page.locator('button:has-text("Move to"), button:has-text("Mark as")').first();
  if (await moveBtn.count()) {
    await moveBtn.hover(); await sleep(400);
    await moveBtn.click(); await sleep(1400);
    await dismissModal(page);
  }

  await sleep(600);

  // ════════════════════════════════════════════════════
  // CHAPTER 7 — Delivery & Payment Settlement
  // ════════════════════════════════════════════════════
  console.log('📌 Chapter 7: Deliver & payment settlement');

  await showCaption(
    page,
    '🚚 Ready → Delivered — Collect Balance',
    'Moving to Delivered opens a payment confirmation modal to close the order.',
    3200
  );

  const deliverBtn = page.locator('button:has-text("Delivered"), button:has-text("Move to Delivered")').first();
  if (await deliverBtn.count()) {
    await deliverBtn.hover(); await sleep(500);
    await deliverBtn.click(); await sleep(1400);

    // PaymentStatusModal
    const payModal = page.locator('.modal-overlay').first();
    if (await payModal.count() && await payModal.isVisible()) {
      await showCaption(
        page,
        '💳 Payment Settlement at Delivery',
        'Mark as Paid in full or partial — auto-calculates outstanding balance.',
        3000
      );
      await sleep(800);

      // Select "Paid in full"
      const paidRadio = page.locator('input[type="radio"][value="paid"]').first();
      if (await paidRadio.count()) { await paidRadio.click(); await sleep(600); }

      const confirmBtn = page.locator('.modal button:has-text("Confirm")').first();
      if (await confirmBtn.count()) {
        await confirmBtn.hover(); await sleep(400);
        await confirmBtn.click(); await sleep(1600);
      }
    }

    // Dismiss post-deliver notify modal if it appears
    await dismissModal(page);
  }

  await sleep(1000);

  // ════════════════════════════════════════════════════
  // CHAPTER 8 — Orders List
  // ════════════════════════════════════════════════════
  console.log('📌 Chapter 8: Orders list');
  const ordersNavLink = page.locator('.nav-link:has-text("Orders"), nav a:has-text("Orders")').first();
  await ordersNavLink.hover(); await sleep(300);
  await ordersNavLink.click();

  await page.waitForURL('**/orders', { timeout: 10000 });
  await addMouseHelper(page); await sleep(1200);

  await showCaption(
    page,
    '📋 Orders Pipeline — All Orders',
    'Filter by stage, payment status, date range or search by customer name.',
    3200
  );

  // Click stage filter chips
  for (const stageLabel of ['Delivered', 'Processing']) {
    const stageChip = page.locator(`.chip:has-text("${stageLabel}")`).first();
    if (await stageChip.count()) {
      await stageChip.hover(); await sleep(400);
      await stageChip.click(); await sleep(900);
    }
  }

  // Date filter
  const monthChip = page.locator('.chip:has-text("This month")').first();
  if (await monthChip.count()) { await monthChip.hover(); await sleep(300); await monthChip.click(); await sleep(700); }

  // Search bar
  const searchInput = page.locator('input[placeholder*="Search" i], input[placeholder*="customer" i]').first();
  if (await searchInput.count()) {
    await searchInput.click(); await page.keyboard.type('Rahul', { delay: 60 }); await sleep(900);
    await searchInput.triple_click?.() || await searchInput.click({ clickCount: 3 });
    await page.keyboard.press('Backspace'); await sleep(400);
  }

  await showCaption(
    page,
    '📤 Export to Excel',
    'Export filtered orders to Excel for accounting and reporting.',
    2400
  );
  const exportBtn = page.locator('button:has-text("Export"), button:has-text("Excel")').first();
  if (await exportBtn.count()) { await exportBtn.hover(); await sleep(1200); }

  await sleep(600);

  // ════════════════════════════════════════════════════
  // CHAPTER 9 — Products Catalog
  // ════════════════════════════════════════════════════
  console.log('📌 Chapter 9: Products');
  const productsLink = page.locator('.nav-link:has-text("Products"), nav a:has-text("Products")').first();
  await productsLink.hover(); await sleep(300);
  await productsLink.click();

  await page.waitForURL('**/products', { timeout: 10000 });
  await addMouseHelper(page); await sleep(1200);

  await showCaption(
    page,
    '📦 Product Catalog — Pricing & Units',
    'All services with per-unit prices and GST settings. Changes reflect immediately in Speed Dial.',
    3200
  );

  // Hover first few product rows
  const productRows = page.locator('.item-row');
  const pCount = Math.min(await productRows.count(), 4);
  for (let i = 0; i < pCount; i++) { await productRows.nth(i).hover(); await sleep(400); }

  await sleep(700);

  // ════════════════════════════════════════════════════
  // CHAPTER 10 — Customers Directory
  // ════════════════════════════════════════════════════
  console.log('📌 Chapter 10: Customers');
  const customersLink = page.locator('.nav-link:has-text("Customers"), nav a:has-text("Customers")').first();
  await customersLink.hover(); await sleep(300);
  await customersLink.click();

  await page.waitForURL('**/customers', { timeout: 10000 });
  await addMouseHelper(page); await sleep(1200);

  await showCaption(
    page,
    '👤 Customer Directory',
    'Auto-populated from orders. Search, edit and view order history per customer.',
    3200
  );

  const custRows = page.locator('.item-row');
  const cCount = Math.min(await custRows.count(), 3);
  for (let i = 0; i < cCount; i++) { await custRows.nth(i).hover(); await sleep(500); }

  await sleep(600);

  // ════════════════════════════════════════════════════
  // CHAPTER 11 — Settings
  // ════════════════════════════════════════════════════
  console.log('📌 Chapter 11: Settings');
  const settingsLink = page.locator('.nav-link:has-text("Settings"), nav a:has-text("Settings")').first();
  await settingsLink.hover(); await sleep(300);
  await settingsLink.click();

  await page.waitForURL('**/settings', { timeout: 10000 });
  await addMouseHelper(page); await sleep(1200);

  await showCaption(
    page,
    '⚙️ Shop Settings',
    'Configure order stages, branding, staff logins, GST, and notification channels.',
    3200
  );

  // Scroll to highlight key settings
  const speedDialToggle = page.locator('text=Speed dial').first();
  if (await speedDialToggle.count()) { await speedDialToggle.scrollIntoViewIfNeeded(); await sleep(800); }

  const stagesSection = page.locator('text=Order statuses').first();
  if (await stagesSection.count()) { await stagesSection.scrollIntoViewIfNeeded(); await sleep(900); }

  const brandingSection = page.locator('text=Branding').first();
  if (await brandingSection.count()) { await brandingSection.scrollIntoViewIfNeeded(); await sleep(900); }

  const staffSection = page.locator('text=Staff').first();
  if (await staffSection.count()) { await staffSection.scrollIntoViewIfNeeded(); await sleep(800); }

  await sleep(600);

  // ════════════════════════════════════════════════════
  // CHAPTER 12 — Finale: Back to Dashboard
  // ════════════════════════════════════════════════════
  console.log('📌 Chapter 12: Finale');
  const homeLink = page.locator('.nav-logo, .nav-link:has-text("Home"), nav a[href="/"]').first();
  await homeLink.hover(); await sleep(300);
  await homeLink.click();

  await page.waitForURL(`${APP_URL}/`, { timeout: 10000 });
  await addMouseHelper(page); await sleep(1200);

  await showCaption(
    page,
    '✅ Complete Laundry Management System',
    'From counter check-in to delivery — fast, paperless and always online.',
    4000
  );

  await sleep(2500);

  // ── Close & Convert ──────────────────────────────────────────────────────
  console.log('\n🎬 Recording complete — closing browser…');
  await context.close();
  await browser.close();

  // Find the newest .webm file and convert to MP4
  const webmFiles = fs.readdirSync(recordingsDir).filter(f => f.endsWith('.webm'));
  if (webmFiles.length === 0) { console.error('❌ No .webm file found!'); process.exit(1); }
  webmFiles.sort((a, b) => fs.statSync(path.join(recordingsDir, b)).mtimeMs - fs.statSync(path.join(recordingsDir, a)).mtimeMs);
  const latestWebm = path.join(recordingsDir, webmFiles[0]);
  const outputMp4   = path.join(recordingsDir, 'laundry_oms_full_demo.mp4');

  console.log(`🎥 Converting ${webmFiles[0]} → laundry_oms_full_demo.mp4 …`);
  execSync(`/opt/homebrew/bin/ffmpeg -y -i "${latestWebm}" -c:v libx264 -preset fast -crf 19 -pix_fmt yuv420p "${outputMp4}"`);

  const size = (fs.statSync(outputMp4).size / 1024 / 1024).toFixed(1);
  console.log(`\n🎉 Demo ready: demo-recordings/laundry_oms_full_demo.mp4  (${size} MB)`);
}

run().catch(err => {
  console.error('❌ Script failed:', err);
  process.exit(1);
});
