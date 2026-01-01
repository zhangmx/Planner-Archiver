# Development Guide

This document provides detailed instructions for developing the Planner Archiver Obsidian plugin.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Code Architecture](#code-architecture)
- [Testing](#testing)
- [Debugging](#debugging)
- [Code Style](#code-style)
- [Contributing](#contributing)

---

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18.0.0 or higher)
- **npm** (v8.0.0 or higher) or **yarn**
- **Git**
- **Obsidian** (for testing)
- **Visual Studio Code** (recommended IDE)

### Recommended VS Code Extensions

- ESLint
- Prettier
- TypeScript and JavaScript Language Features

---

## Project Structure

```
Planner-Archiver/
├── src/                          # Source code
│   ├── main.ts                   # Plugin entry point
│   ├── types.ts                  # TypeScript type definitions
│   ├── constants.ts              # Constants and default values
│   ├── utils.ts                  # Utility functions
│   ├── archive-service.ts        # Core archiving logic
│   ├── history-service.ts        # Undo/history management
│   ├── settings-tab.ts           # Settings UI
│   ├── preview-modal.ts          # Preview dialog
│   └── history-modal.ts          # History dialog
├── tests/                        # Test files
│   ├── setup.ts                  # Test setup and mocks
│   ├── unit/                     # Unit tests
│   └── acceptance/               # Acceptance tests
├── docs/                         # Documentation
│   ├── BA.md                     # Business requirements
│   ├── DEVELOPMENT.md            # Development guide (this file)
│   └── DEPLOYMENT.md             # Deployment guide
├── .github/                      # GitHub workflows
│   └── workflows/
│       ├── ci.yml                # CI pipeline
│       └── release.yml           # Release automation
├── manifest.json                 # Obsidian plugin manifest
├── package.json                  # Node.js dependencies
├── tsconfig.json                 # TypeScript configuration
├── esbuild.config.mjs            # Build configuration
├── jest.config.js                # Unit test configuration
└── jest.acceptance.config.js     # Acceptance test configuration
```

---

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/planner-archiver.git
cd planner-archiver
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Build the Plugin

```bash
# Development build (with watch mode)
npm run dev

# Production build
npm run build
```

### 4. Link to Obsidian Vault

For development testing, link the built plugin to your Obsidian vault:

```bash
# Create a symbolic link (macOS/Linux)
ln -s /path/to/planner-archiver /path/to/vault/.obsidian/plugins/planner-archiver

# Or copy files manually (Windows)
# Copy main.js, manifest.json, and styles.css to vault/.obsidian/plugins/planner-archiver/
```

### 5. Enable the Plugin

1. Open Obsidian
2. Go to Settings → Community plugins
3. Enable "Planner Archiver"

---

## Development Workflow

### Hot Reload Development

1. Start the development server:
   ```bash
   npm run dev
   ```

2. This watches for file changes and rebuilds automatically

3. In Obsidian, use `Cmd/Ctrl + R` to reload after changes

### Running Tests

```bash
# Run all unit tests
npm test

# Run tests in watch mode
npm run test:watch

# Run with coverage report
npm run test:coverage

# Run acceptance tests
npm run test:acceptance
```

### Linting

```bash
# Check for lint errors
npm run lint

# Auto-fix lint errors
npm run lint:fix
```

### Type Checking

```bash
npm run typecheck
```

---

## Code Architecture

### Main Components

#### 1. Main Plugin (`main.ts`)

The entry point that:
- Initializes services
- Registers commands and ribbon icons
- Manages plugin lifecycle

#### 2. Archive Service (`archive-service.ts`)

Core business logic:
- File matching and filtering
- Retention policy evaluation
- Archive directory calculation
- File movement operations

#### 3. History Service (`history-service.ts`)

Manages operation history:
- Stores completed operations
- Enables undo functionality
- Persists to plugin storage

#### 4. Settings Tab (`settings-tab.ts`)

User interface for configuration:
- Archive rule management
- Retention policy settings
- General plugin settings

### Data Flow

```
User Action
    ↓
Command Handler (main.ts)
    ↓
Archive Service
    ├── Get matching files
    ├── Apply retention policy
    ├── Calculate target directories
    └── Move files
    ↓
History Service
    └── Record operation
    ↓
UI Feedback (Notice/Modal)
```

### Type Definitions

All types are defined in `types.ts`:

```typescript
// Main configuration interface
interface ArchiveConfig {
  id: string;
  name: string;
  enabled: boolean;
  sourceDir: string;
  archiveDir: string;
  filePattern: string;
  retentionPolicy: RetentionPolicy;
  archiveLevels: ArchiveLevel[];
  excludeDirs: string[];
  dryRun: boolean;
}
```

---

## Testing

### Test Categories

1. **Unit Tests** (`tests/unit/`)
   - Test individual functions and classes
   - Mock Obsidian APIs
   - Fast execution

2. **Acceptance Tests** (`tests/acceptance/`)
   - Test complete workflows
   - Use simulated file system
   - Verify business requirements

### Writing Tests

#### Unit Test Example

```typescript
import { extractDateFromFilename } from '../src/utils';

describe('extractDateFromFilename', () => {
  it('should extract date from valid filename', () => {
    const date = extractDateFromFilename(
      'DayPlanner-20251225.md',
      '^DayPlanner-(\\d{8}).*\\.md$'
    );
    expect(date?.getFullYear()).toBe(2025);
    expect(date?.getMonth()).toBe(11);
    expect(date?.getDate()).toBe(25);
  });
});
```

#### Acceptance Test Example

```typescript
describe('Basic Archiving', () => {
  it('should archive files older than 30 days', async () => {
    // Setup
    vault.addFile('Day Planners/DayPlanner-20251001.md');
    
    // Execute
    const result = await archiveService.executeArchive(config, referenceDate);
    
    // Verify
    expect(result.success).toBe(true);
    expect(vault.fileExists('original/path')).toBe(false);
    expect(vault.fileExists('archive/path')).toBe(true);
  });
});
```

### Coverage Requirements

Maintain minimum 70% code coverage:
- Branches: 70%
- Functions: 70%
- Lines: 70%
- Statements: 70%

---

## Debugging

### Console Logging

Use `console.log()` during development (remove before committing):

```typescript
console.log('Debug info:', variable);
```

### Obsidian Developer Console

1. Open Obsidian
2. Press `Cmd/Ctrl + Shift + I` to open DevTools
3. Check Console tab for errors

### Breakpoints

1. Build with source maps: `npm run dev`
2. Open DevTools in Obsidian
3. Navigate to Sources → webpack://
4. Set breakpoints in your TypeScript files

---

## Code Style

### TypeScript Guidelines

- Use TypeScript strict mode
- Define explicit types for function parameters and returns
- Avoid `any` type (use `unknown` if needed)

### Naming Conventions

- **Files**: `kebab-case.ts`
- **Classes**: `PascalCase`
- **Functions/Methods**: `camelCase`
- **Constants**: `UPPER_SNAKE_CASE`
- **Interfaces**: `PascalCase` (prefix with `I` not required)

### Documentation

- Add JSDoc comments for public functions:

```typescript
/**
 * Extract date from filename using regex pattern
 * @param filename - The filename to parse
 * @param pattern - Regex pattern with date capture group
 * @returns Extracted date or null if no match
 */
export function extractDateFromFilename(
  filename: string,
  pattern: string
): Date | null {
  // ...
}
```

---

## Contributing

### Branch Naming

- `feature/description` - New features
- `fix/description` - Bug fixes
- `docs/description` - Documentation
- `refactor/description` - Code refactoring

### Commit Messages

Follow conventional commits:

```
feat: add quarterly archiving support
fix: handle files with special characters
docs: update development guide
refactor: simplify date extraction logic
test: add acceptance tests for undo
```

### Pull Request Process

1. Create feature branch from `main`
2. Make changes with tests
3. Ensure all tests pass: `npm test`
4. Ensure lint passes: `npm run lint`
5. Create pull request
6. Request code review
7. Merge after approval

---

## Useful Resources

- [Obsidian Plugin API](https://github.com/obsidianmd/obsidian-api)
- [Obsidian Plugin Sample](https://github.com/obsidianmd/obsidian-sample-plugin)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/)
- [Jest Documentation](https://jestjs.io/docs/getting-started)
