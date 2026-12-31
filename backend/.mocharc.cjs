module.exports = {
  require: ["tsx/cjs", "./mocha-tests/setup.ts"],
  spec: ["mocha-tests/**/*.test.ts"],
  extension: ["ts"],
  timeout: 10000,
};
