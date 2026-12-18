import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.toml" },
      miniflare: {
        // Dummy test secrets only.
        bindings: { SLACK_BOT_TOKEN: "xoxb-test", AUTH_PASSWORD: "test-password", BEARER_TOKEN: "test-bearer" },
      },
    }),
  ],
});
