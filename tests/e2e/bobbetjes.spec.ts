import { test, expect } from '@playwright/test';

// Helper to generate unique test emails
const testEmail = () => `test-${Date.now()}-${Math.random().toString(36).slice(2)}@bobbetjes.nl`;
const testPassword = 'TestWelkom123!';

test.describe('Landing Page', () => {
  test('shows Bobbetjes branding and guest play option', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(/Bobbetjes/);
    await expect(page.locator('h1')).toContainText('BOBBETJES');
    await expect(page.locator('text=Jouw AI-bedrijf in 8-bit stijl')).toBeVisible();
    await expect(page.locator('text=Speel als Gast')).toBeVisible();
    await expect(page.locator('text=Inloggen')).toBeVisible();
  });

  test('has light theme background', async ({ page }) => {
    await page.goto('/');
    const bgColor = await page.evaluate(() => {
      return getComputedStyle(document.body).backgroundColor;
    });
    expect(bgColor).not.toBe('rgb(0, 0, 0)');
  });

  test('has star decorations', async ({ page }) => {
    await page.goto('/');
    const stars = await page.locator('text=★').count();
    expect(stars).toBeGreaterThan(0);
  });
});

test.describe('Registration', () => {
  test('can navigate to register page', async ({ page }) => {
    await page.goto('/login');
    await page.click('text=Registreren');
    await expect(page).toHaveURL(/register/);
  });

  test('register page shows Dutch form fields', async ({ page }) => {
    await page.goto('/register');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]').first()).toBeVisible();
    const content = await page.textContent('body');
    expect(content).toMatch(/Registreren|Account|naam/i);
  });

  test('can register a new account and redirect to kantoor', async ({ page }) => {
    const email = testEmail();
    await page.goto('/register');

    // Fill name
    await page.locator('input[placeholder*="Directeur"], input[placeholder*="directeur"], input[placeholder*="Jan"]').first().fill('Test Directeur');

    // Fill company name if present
    const companyInput = page.locator('input[placeholder*="BV"], input[placeholder*="Bedrijf"], input[placeholder*="Mijn"]').first();
    if (await companyInput.isVisible()) {
      await companyInput.fill('Test BV');
    }

    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').first().fill(testPassword);

    // Confirm password
    const confirmPassword = page.locator('input[type="password"]').nth(1);
    if (await confirmPassword.isVisible()) {
      await confirmPassword.fill(testPassword);
    }

    await page.locator('button[type="submit"]').click();

    // Should redirect to kantoor
    await expect(page).toHaveURL(/kantoor/, { timeout: 15000 });
  });
});

test.describe('Login', () => {
  let email: string;

  test.beforeAll(async ({ request }) => {
    email = testEmail();
    await request.post('/api/auth/register', {
      data: { email, password: testPassword, displayName: 'Login Test Directeur' },
    });
  });

  test('can login with valid credentials', async ({ page }) => {
    await page.goto('/login');
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').fill(testPassword);
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/kantoor/, { timeout: 10000 });
  });

  test('shows error with invalid credentials', async ({ page }) => {
    await page.goto('/login');
    await page.locator('input[type="email"]').fill('nonexistent@bobbetjes.nl');
    await page.locator('input[type="password"]').fill('wrongpassword');
    await page.locator('button[type="submit"]').click();

    // Wait for error message - the API returns Dutch error text
    const errorEl = page.locator('[class*="rood"], [class*="error"], [role="alert"]').first();
    await expect(errorEl).toBeVisible({ timeout: 5000 });
  });
});

test.describe('Kantoor (Main Game View)', () => {
  let email: string;

  test.beforeAll(async ({ request }) => {
    email = testEmail();
    await request.post('/api/auth/register', {
      data: { email, password: testPassword, displayName: 'Kantoor Test' },
    });
  });

  test('kantoor page loads with game UI after login', async ({ page }) => {
    await page.goto('/login');
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').fill(testPassword);
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/kantoor/, { timeout: 10000 });

    // Wait for page to render
    await page.waitForTimeout(2000);

    // Should have game UI elements (nav buttons, etc)
    const content = await page.content();
    // The kantoor page should have navigation buttons
    expect(content).toMatch(/Kanban|Finance|Dashboard|Instellingen|Chat|Kantoor/i);
  });

  test('kantoor page has no critical JS errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/login');
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').fill(testPassword);
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/kantoor/, { timeout: 10000 });
    await page.waitForTimeout(3000);

    // Filter non-critical errors
    const criticalErrors = errors.filter(
      (e) =>
        !e.includes('WebGL') &&
        !e.includes('canvas') &&
        !e.includes('Phaser') &&
        !e.includes('ResizeObserver') &&
        !e.includes('hydration'),
    );
    expect(criticalErrors).toEqual([]);
  });
});

test.describe('API Endpoints', () => {
  let token: string;

  test.beforeAll(async ({ request }) => {
    const email = testEmail();
    await request.post('/api/auth/register', {
      data: { email, password: testPassword, displayName: 'API Test Directeur' },
    });
    const loginRes = await request.post('/api/auth/login', {
      data: { email, password: testPassword },
    });
    const body = await loginRes.json();
    token = body.token;
  });

  test('GET /api/game/state returns full game state', async ({ request }) => {
    const res = await request.get('/api/game/state', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.status()).toBe(200);

    const data = await res.json();
    expect(data.company).toBeDefined();
    expect(data.company.name).toBeTruthy();
    expect(data.departments).toBeDefined();
    expect(Array.isArray(data.departments)).toBe(true);

    // Should have at least a sales department
    const sales = data.departments.find((d: { type: string }) => d.type === 'sales');
    expect(sales).toBeDefined();
    expect(sales.status).toBe('active');
    expect(sales.bobbetjes.length).toBeGreaterThan(0);
  });

  test('GET /api/departments returns departments', async ({ request }) => {
    const res = await request.get('/api/departments', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.status()).toBe(200);

    const data = await res.json();
    // API returns { departments: [...] }
    const departments = data.departments || data;
    expect(Array.isArray(departments)).toBe(true);
    expect(departments.length).toBeGreaterThan(0);
  });

  test('POST /api/projects creates a project', async ({ request }) => {
    const res = await request.post('/api/projects', {
      headers: { Authorization: `Bearer ${token}` },
      data: { name: 'Test Webshop', description: 'Een test webshop voor kazen' },
    });
    expect(res.status()).toBe(201);

    const data = await res.json();
    // API returns { project: {...} }
    const project = data.project || data.data || data;
    expect(project.name).toBe('Test Webshop');
    expect(project.status).toBe('intake');
  });

  test('GET /api/finance/overview returns finance data', async ({ request }) => {
    const res = await request.get('/api/finance/overview', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.status()).toBe(200);
    const data = await res.json();
    expect(data).toBeDefined();
  });

  test('unauthenticated requests return 401', async ({ request }) => {
    const res = await request.get('/api/game/state');
    expect(res.status()).toBe(401);
  });
});

test.describe('Visual Design Compliance', () => {
  test('landing page uses Dutch language and Bobbetjes branding', async ({ page }) => {
    await page.goto('/');
    const h1 = page.locator('h1');
    await expect(h1).toBeVisible();

    const pageContent = await page.textContent('body');
    expect(pageContent).toContain('★');
    expect(pageContent).toMatch(/Inloggen|Registreren|Welkom|directeur/i);
  });

  test('register page is in Dutch', async ({ page }) => {
    await page.goto('/register');
    const pageContent = await page.textContent('body');
    expect(pageContent).toMatch(/Registreren|Account|Aanmaken/i);
  });
});
