import { defineConfig } from '@playwright/test';

export default defineConfig({
	testDir: './e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	workers: process.env.CI ? 1 : 2,
	reporter: 'list',
	use: {
		baseURL: 'http://127.0.0.1:4177',
		browserName: 'chromium',
		trace: 'on-first-retry'
	},
	webServer: {
		command: 'bun run dev --port 4177 --host 127.0.0.1',
		url: 'http://127.0.0.1:4177/skills',
		reuseExistingServer: !process.env.CI,
		timeout: 120_000
	}
});
