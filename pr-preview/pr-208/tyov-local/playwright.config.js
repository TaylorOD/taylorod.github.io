// Browser tests: start the app with start.py and drive it in Microsoft Edge, which every
// Windows machine has, so no browser download is needed. Run with: npm run test:browser
import { defineConfig } from "@playwright/test";

const PORT = 8799;
const python = process.platform === "win32" ? "python" : "python3";

export default defineConfig({
  testDir: "tests",
  testMatch: /.*\.spec\.js/,
  timeout: 60_000,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    channel: process.env.PW_CHANNEL || (process.platform === "win32" ? "msedge" : "chrome"),
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: `${python} start.py --no-browser --port ${PORT}`,
    url: `http://127.0.0.1:${PORT}/app/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
