import type { NextConfig } from 'next';
import path from 'node:path';
const config: NextConfig = {
  output: 'export', trailingSlash: true, images: { unoptimized: true },
  poweredByHeader: false, reactStrictMode: true,
  env: { NEXT_PUBLIC_ANZEN_NATIVE:'true' },
  experimental: { cpus: 2 },
  webpack(config, { isServer, webpack }) {
    config.resolve.alias = { ...config.resolve.alias, '@/components/home/home-safety-updates$':path.resolve('src/components/shared-home-updates.tsx'), '@': path.resolve('../web/src'), canvas:false, 'next/headers$': path.resolve('src/shims/next-headers.ts') };
    // Shared web modules that are server-only on the website run on the device in the app.
    config.module.rules.unshift({ test: /[\\/]web[\\/]src[\\/]lib[\\/]seo[\\/]fatal-records\.ts$/, enforce: 'pre', use: [{ loader: path.resolve('scripts/strip-server-only-loader.cjs') }] });
    if (!isServer) config.plugins.push(new webpack.NormalModuleReplacementPlugin(/^node:crypto$/, path.resolve('src/shims/node-crypto.ts')));
    config.resolve.modules = [path.resolve('node_modules'), path.resolve('../web/node_modules'), 'node_modules'];
    return config;
  },
  turbopack: {},
};
export default config;
