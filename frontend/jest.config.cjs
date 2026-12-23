module.exports = {
  testEnvironment: "jsdom",
  testMatch: ["<rootDir>/tests/**/*.test.[jt]s?(x)"],
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  transform: {
    "^.+\\.(ts|tsx)$": [
      "@swc/jest",
      {
        jsc: {
          target: "es2022",
          parser: {
            syntax: "typescript",
            tsx: true,
          },
          transform: {
            react: {
              runtime: "automatic",
            },
            optimizer: {
              globals: {
                vars: {
                  "import.meta.env.VITE_API_BASE_URL":
                    '"http://localhost:5000/api"',
                },
              },
            },
          },
        },
        module: {
          type: "commonjs",
        },
      },
    ],
  },
};
