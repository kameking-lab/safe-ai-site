import { join } from "node:path";

const app = process.cwd();

export default {
  root: app,
  envDir: false,
  cacheDir: join(process.env.CHATBOT_EVAL_WORKDIR, "vite"),
  resolve: { alias: { "@": join(app, "src") } },
  test: {
    environment: "node",
    include: ["src/lib/chatbot-genquality-live.test.ts"],
    maxWorkers: 1,
  },
};
