const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// The QR decoder for browsers without one ships with the app instead of coming from a CDN.
config.resolver.assetExts.push('wasm');

module.exports = config;
