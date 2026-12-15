import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output bundles only the production deps/files actually
  // needed to run `node server.js` — much smaller than copying the full
  // node_modules into the Docker image, matching the 2GB-VM RAM budget.
  output: "standalone",
};

export default nextConfig;
