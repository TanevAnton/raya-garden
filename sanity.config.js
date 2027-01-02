import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { schemaTypes } from "./studio/schemas/index.js";
import { single, structure } from "./studio/structure.js";

// projectId is public (visible in API URLs); safe to hardcode.
// The dataset is also public.
export default defineConfig({
  name: "raya-garden",
  title: "RAYA Garden",
  projectId: "q2yxl7gs",
  dataset: "production",
  plugins: [structureTool({ title: "Съдържание", structure }), visionTool()],
  schema: { types: schemaTypes },
  // Parts of Sanity we do not use, so the team sees only what it needs.
  releases: { enabled: false },
  scheduledDrafts: { enabled: false },
  tasks: { enabled: false },
  document: {
    actions: (actions, { schemaType }) =>
      single.includes(schemaType) ? actions.filter(({ action }) => !["delete", "duplicate", "unpublish"].includes(action)) : actions,
    newDocumentOptions: (options) => options.filter(({ templateId }) => !single.includes(templateId) && templateId !== "room"),
  },
});
