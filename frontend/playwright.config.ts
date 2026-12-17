import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 45000,
  use: { baseURL: "http://127.0.0.1:3419", browserName: "chromium" },
  webServer: [
    {
      cwd: "../backend-go",
      command: "go test ./router -run ^TestBrowserServer$ -count=1 -timeout=10m",
      env: { TRACKER_BROWSER_TEST: "1" },
      url: "http://127.0.0.1:8419/health",
      timeout: 180000,
    },
    {
      command: "npm run start -- --hostname 127.0.0.1 --port 3419",
      url: "http://127.0.0.1:3419",
      timeout: 120000,
    },
  ],
});
