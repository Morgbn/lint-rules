## Why

The SonarJS rule needs `languageOptions.parser`, which Oxlint doesn't provide to plugins: it silently reports nothing. This plugin provides it. With ESLint, use `eslint-plugin-sonarjs` directly.
