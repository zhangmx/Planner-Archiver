# Contributing to Planner Archiver

Thank you for your interest in contributing to Planner Archiver! This document provides guidelines and instructions for contributing.

## Code of Conduct

Please be respectful and considerate in all interactions. We aim to maintain a welcoming environment for everyone.

## How to Contribute

### Reporting Bugs

1. Check [existing issues](https://github.com/your-username/planner-archiver/issues) to avoid duplicates
2. Use the [bug report template](.github/ISSUE_TEMPLATE/bug_report.md)
3. Include:
   - Clear description of the bug
   - Steps to reproduce
   - Expected vs actual behavior
   - Obsidian and plugin versions
   - Screenshots if applicable

### Suggesting Features

1. Check [existing issues](https://github.com/your-username/planner-archiver/issues) for similar requests
2. Use the [feature request template](.github/ISSUE_TEMPLATE/feature_request.md)
3. Describe:
   - The problem you're trying to solve
   - Your proposed solution
   - Alternative approaches you've considered

### Pull Requests

1. **Fork** the repository
2. **Clone** your fork locally
3. **Create a branch** from `main`:
   ```bash
   git checkout -b feature/your-feature-name
   ```
4. **Make changes** with appropriate tests
5. **Test** your changes:
   ```bash
   npm test
   npm run test:acceptance
   npm run lint
   ```
6. **Commit** with clear messages:
   ```bash
   git commit -m "feat: add new archive pattern support"
   ```
7. **Push** to your fork:
   ```bash
   git push origin feature/your-feature-name
   ```
8. **Open a Pull Request** against `main`

## Development Setup

### Prerequisites

- Node.js 18+
- npm 8+
- Git

### Getting Started

```bash
# Clone your fork
git clone https://github.com/your-username/planner-archiver.git
cd planner-archiver

# Install dependencies
npm install

# Start development
npm run dev
```

### Project Structure

```
src/
├── main.ts           # Plugin entry point
├── types.ts          # Type definitions
├── constants.ts      # Constants and defaults
├── utils.ts          # Utility functions
├── archive-service.ts    # Core archiving logic
├── history-service.ts    # Undo functionality
├── settings-tab.ts       # Settings UI
├── preview-modal.ts      # Preview dialog
└── history-modal.ts      # History dialog
```

## Coding Standards

### TypeScript

- Use TypeScript strict mode
- Define explicit types for parameters and returns
- Avoid `any` type

### Style Guide

- Use ESLint configuration provided
- Run `npm run lint:fix` before committing
- Follow existing code patterns

### Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` New features
- `fix:` Bug fixes
- `docs:` Documentation changes
- `refactor:` Code refactoring
- `test:` Test additions/changes
- `chore:` Maintenance tasks

Examples:
```
feat: add quarterly retention policy
fix: handle files with special characters in names
docs: update installation instructions
refactor: simplify date extraction logic
test: add acceptance tests for undo functionality
```

### Testing

- Write tests for new features
- Maintain 70%+ code coverage
- Run all tests before submitting:
  ```bash
  npm test
  npm run test:acceptance
  ```

## Review Process

1. All PRs require at least one review
2. CI must pass (lint, tests, build)
3. Address review feedback promptly
4. Squash commits when merging

## Questions?

- Open a [Discussion](https://github.com/your-username/planner-archiver/discussions)
- Check existing documentation

Thank you for contributing! 🎉
