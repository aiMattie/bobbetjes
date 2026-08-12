import type { Browser, BrowserContext, Page } from 'playwright';
import { mkdirSync, existsSync } from 'fs';
import path from 'path';

export interface ScreenshotOptions {
  url: string;
  selector?: string;
  waitFor?: string;
  viewport?: { width: number; height: number };
  fullPage?: boolean;
  filename?: string;
}

export interface AuthConfig {
  loginUrl: string;
  username: string;
  password: string;
  usernameSelector?: string;
  passwordSelector?: string;
  submitSelector?: string;
}

export interface ScreenshotResult {
  path: string;
  filename: string;
  alt: string;
}

export interface ScreenshotSession {
  browser: Browser;
  context: BrowserContext;
  page: Page;
  outputDir: string;
  counter: number;
}

export async function createScreenshotSession(
  sessionId: string,
  auth?: AuthConfig,
): Promise<ScreenshotSession> {
  const { chromium } = await import('playwright');

  const outputDir = path.join('/tmp/bobbetjes-screenshots', sessionId);
  if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
  });
  const page = await context.newPage();

  const session: ScreenshotSession = { browser, context, page, outputDir, counter: 0 };

  if (auth) {
    try {
      await page.goto(auth.loginUrl, { waitUntil: 'networkidle', timeout: 15000 });

      const usernameSelector = auth.usernameSelector
        ?? 'input[name="email"], input[type="email"], input[name="username"], #email, #username';
      const passwordSelector = auth.passwordSelector
        ?? 'input[name="password"], input[type="password"], #password';
      const submitSelector = auth.submitSelector
        ?? 'button[type="submit"]';

      await page.fill(usernameSelector, auth.username);
      await page.fill(passwordSelector, auth.password);
      await page.click(submitSelector);
      await page.waitForLoadState('networkidle', { timeout: 10000 });
    } catch (error) {
      console.warn('Screenshot auth login failed (non-fatal):', error);
    }
  }

  return session;
}

export async function takeScreenshot(
  session: ScreenshotSession,
  options: ScreenshotOptions,
): Promise<ScreenshotResult> {
  session.counter += 1;
  const num = String(session.counter).padStart(2, '0');
  const filename = options.filename
    ?? `${num}-${slugify(options.url)}.png`;

  try {
    await session.page.goto(options.url, { waitUntil: 'networkidle', timeout: 15000 });

    if (options.waitFor) {
      await session.page.waitForSelector(options.waitFor, { timeout: 5000 });
    }

    if (options.viewport) {
      await session.page.setViewportSize(options.viewport);
    }

    const screenshotPath = path.join(session.outputDir, filename);

    if (options.selector) {
      const element = session.page.locator(options.selector).first();
      await element.screenshot({ path: screenshotPath });
    } else {
      await session.page.screenshot({
        path: screenshotPath,
        fullPage: options.fullPage ?? true,
      });
    }

    return {
      path: screenshotPath,
      filename,
      alt: `Screenshot van ${options.url}`,
    };
  } catch (error) {
    console.warn(`Screenshot failed for ${options.url} (non-fatal):`, error);
    return {
      path: '',
      filename,
      alt: `Screenshot niet beschikbaar: ${options.url}`,
    };
  }
}

export async function closeSession(session: ScreenshotSession): Promise<void> {
  try {
    await session.browser.close();
  } catch {
    // Best-effort cleanup
  }
}

function slugify(url: string): string {
  try {
    const parsed = new URL(url);
    return (parsed.pathname + parsed.hash)
      .replace(/[^a-zA-Z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'page';
  } catch {
    return 'page';
  }
}
