const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * The app imports the website's pure logic (progress maths, validation, fit stats) from ../src/lib,
 * so both always agree, and the exercise photos. Nothing else outside this folder is bundled.
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  watchFolders: [path.resolve(__dirname, '../src/lib'), path.resolve(__dirname, '../public/fit/exercises')],
  resolver: {
    nodeModulesPaths: [path.resolve(__dirname, 'node_modules')],
    // SAMPLE_DATA=1 swaps the real backend for made-up data, for store screenshots. Never upload that build.
    ...(process.env.SAMPLE_DATA === '1' && {
      resolveRequest: (context, name, platform) =>
        /^\.\.?\/(src\/)?supabase$/.test(name)
          ? { type: 'sourceFile', filePath: path.resolve(__dirname, 'store/sample-supabase.ts') }
          : context.resolveRequest(context, name, platform),
    }),
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
