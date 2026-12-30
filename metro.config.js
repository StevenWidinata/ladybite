const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// The QR decoder for browsers without one ships with the app instead of coming from a CDN.
config.resolver.assetExts.push('wasm');
// The download page is a separate project.
const landing = require('path').join(__dirname, 'landing').replace(/[\\/.]/g, '\\$&');
config.resolver.blockList = [config.resolver.blockList ?? []].flat().concat(new RegExp(`^${landing}[\\\\/]`));

module.exports = config;
