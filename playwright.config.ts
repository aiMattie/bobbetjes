import { defineConfig } from '@playwright/test';

// Render via the NVIDIA GPU (GTX 1070) instead of software SwiftShader.
// Needs real Chrome — the bundled chrome-headless-shell has no GPU path.
const GPU_LAUNCH = {
  channel: 'chrome',
  launchOptions: {
    args: [
      '--use-angle=gl-egl',
      '--use-gl=angle',
      '--enable-gpu',
      '--ignore-gpu-blocklist',
    ],
  },
};

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  expect: { timeout: 10000 },
  fullyParallel: false,
  retries: 1,
  use: {
    ...GPU_LAUNCH,
    baseURL: 'http://localhost:3037',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
  ],
});
