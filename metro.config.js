const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// the offline dictionary ships as a bundled SQLite file
config.resolver.assetExts.push('db');

module.exports = config;
