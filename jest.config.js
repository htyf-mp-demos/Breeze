module.exports = {
  // tests/ 使用 Node test runner；Jest 仅运行 __tests__ 下的测试。
  setupFiles: ['<rootDir>/jest.setup.js'],
  testMatch: ['**/__tests__/**/*.test.[jt]s?(x)'],
  transformIgnorePatterns: ['/node_modules/(?!(@react-navigation|nanoid|use-latest-callback)/)'],
  transform: {'^.+\\.[jt]sx?$': ['babel-jest', {presets: ['module:@react-native/babel-preset']}]},
};
