module.exports = {
  test: {
    environment: 'happy-dom',
    globals: true,
    setupFiles: './test/setup.js'
  },
  coverage: {
    provider: 'c8',
    reporter: ['text', 'lcov'],
    reportsDirectory: './coverage',
    statements: 80,
    branches: 70,
    functions: 80,
    lines: 80
  }
};