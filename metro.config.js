// Metro config. Native builds need nothing special; the web build needs two
// things for expo-sqlite: the SQLite wasm file treated as an asset, and the
// dev server sending the cross-origin-isolation headers that SharedArrayBuffer
// requires (the production nginx config sets the same headers).
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

if (!config.resolver.assetExts.includes('wasm')) config.resolver.assetExts.push('wasm');
// The PDF text extractor page (assets/pdf/extractor.html) ships as an asset and runs in a WebView.
if (!config.resolver.assetExts.includes('html')) config.resolver.assetExts.push('html');

// A feature switched off in src/lib/features.ts does not ship its library. Smart parsing is the one network
// feature the app has; while it is held back, the model SDK it would call resolves to an empty module, so the
// bundle holds no network client at all (the code path that would use it is never reached with the switch off).
const fs = require('fs');
const path = require('path');
const smartAssist = /export const SMART_ASSIST\s*=\s*true\b/.test(fs.readFileSync(path.join(__dirname, 'src/lib/features.ts'), 'utf8'));
const resolveUpstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (!smartAssist && (moduleName === '@anthropic-ai/sdk' || moduleName.startsWith('@anthropic-ai/sdk/'))) return { type: 'empty' };
  return (resolveUpstream ?? context.resolveRequest)(context, moduleName, platform);
};

config.server = {
  ...config.server,
  enhanceMiddleware: (middleware) => (req, res, next) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    return middleware(req, res, next);
  },
};

module.exports = config;
