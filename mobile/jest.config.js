module.exports = {
  preset: '@react-native/jest-preset',
  transform: { '\\.mjs$': 'babel-jest' },
  modulePaths: ['<rootDir>/node_modules'],
  setupFiles: ['react-native-gesture-handler/jestSetup', './jest.setup.js'],
  moduleNameMapper: {
    '^@react-native-async-storage/async-storage$': '@react-native-async-storage/async-storage/jest/async-storage-mock',
  },
  transformIgnorePatterns: ['node_modules/(?!((@)?react-native|@react-navigation|lucide-react-native)[^/]*/)'],
};
