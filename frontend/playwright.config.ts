import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
	testDir: "./e2e",
	workers: 1,
	fullyParallel: false,
	use: {
		baseURL: process.env.BASE_URL ?? "http://localhost:8080",
		trace: "retain-on-failure",
		screenshot: "only-on-failure",
		video: "retain-on-failure",
	},
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
