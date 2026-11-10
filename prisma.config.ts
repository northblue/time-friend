import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Used by schema tooling only. Runtime queries use the D1 binding.
  datasource: { url: "file:./prisma/tooling.sqlite" },
});
