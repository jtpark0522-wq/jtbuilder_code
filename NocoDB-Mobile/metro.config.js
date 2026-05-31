const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Allow .wasm files to be treated as assets on web
config.resolver.assetExts.push('wasm');

// On web, resolve expo-sqlite to a stub that returns null
config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Skip wa-sqlite .wasm files on web — we use localStorage instead
  if (platform === 'web' && moduleName.endsWith('.wasm')) {
    return { type: 'empty' };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
