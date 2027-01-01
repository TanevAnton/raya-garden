import { defineCliConfig } from "sanity/cli";

export default defineCliConfig({
  api: {
    projectId: "q2yxl7gs",
    dataset: "production",
  },
  deployment: {
    appId: "dcl5p62bkd1fi116wacvtelf",
  },
  // The editor does not need the website's own files (public/).
  vite: { publicDir: false },
});
