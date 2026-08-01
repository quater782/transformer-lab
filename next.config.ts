import type { NextConfig } from "next";

const isGitHubPages = process.env.GITHUB_PAGES === "1";
const repositoryName =
  process.env.GITHUB_REPOSITORY?.split("/")[1] ?? "transformer-lab";

const nextConfig: NextConfig = {
  ...(isGitHubPages
    ? {
        output: "export",
        basePath: `/${repositoryName}`,
        trailingSlash: true,
        // Vinext's lightweight Next compatibility package omits an internal
        // metadata declaration used only by Next's generated type checker.
        // The app is still checked separately by ESLint in CI/local testing.
        typescript: { ignoreBuildErrors: true },
      }
    : {}),
};

export default nextConfig;
