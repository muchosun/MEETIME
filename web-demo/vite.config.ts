import { defineConfig } from "vite";

const repositoryName = process.env.GITHUB_REPOSITORY?.split("/")[1] ?? "MEETIME";
const isUserSite = repositoryName.endsWith(".github.io");
const pagesBase = process.env.GITHUB_ACTIONS ? (isUserSite ? "/" : `/${repositoryName}/`) : "/";

export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? pagesBase
});
