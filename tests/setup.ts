/**
 * Test setup and mocks
 */

// Create mock classes
class MockPlugin {
  app = {
    vault: {},
    workspace: {
      onLayoutReady: jest.fn((cb: () => void) => cb()),
    },
  };
  manifest = { id: 'planner-archiver' };
  loadData = jest.fn().mockResolvedValue({});
  saveData = jest.fn().mockResolvedValue(undefined);
  addRibbonIcon = jest.fn();
  addCommand = jest.fn();
  addSettingTab = jest.fn();
}

class MockPluginSettingTab {
  app: unknown;
  plugin: unknown;
  containerEl = {
    empty: jest.fn(),
    createEl: jest.fn().mockReturnValue({
      createDiv: jest.fn(),
      createEl: jest.fn(),
    }),
    createDiv: jest.fn().mockReturnValue({
      createEl: jest.fn(),
    }),
  };
  constructor(app: unknown, plugin: unknown) {
    this.app = app;
    this.plugin = plugin;
  }
}

class MockModal {
  app: unknown;
  contentEl = {
    empty: jest.fn(),
    createEl: jest.fn().mockReturnValue({
      createDiv: jest.fn(),
      createEl: jest.fn(),
      style: {},
      addEventListener: jest.fn(),
    }),
    createDiv: jest.fn().mockReturnValue({
      createEl: jest.fn().mockReturnValue({
        style: {},
        addEventListener: jest.fn(),
      }),
      style: {},
    }),
  };
  constructor(app: unknown) {
    this.app = app;
  }
  open = jest.fn();
  close = jest.fn();
}

class MockSetting {
  setName = jest.fn().mockReturnThis();
  setDesc = jest.fn().mockReturnThis();
  addToggle = jest.fn().mockReturnThis();
  addText = jest.fn().mockReturnThis();
  addSlider = jest.fn().mockReturnThis();
  addDropdown = jest.fn().mockReturnThis();
  addButton = jest.fn().mockReturnThis();
}

class MockNotice {
  constructor(message: string) {
    // eslint-disable-next-line no-console
    console.log('Notice:', message);
  }
}

class MockTFile {
  path: string;
  name: string;
  constructor(path: string) {
    this.path = path;
    this.name = path.split('/').pop() || '';
  }
}

class MockTFolder {
  path: string;
  name: string;
  children: unknown[] = [];
  constructor(path: string) {
    this.path = path;
    this.name = path.split('/').pop() || '';
  }
}

// Mock Obsidian module
jest.mock('obsidian', () => ({
  Plugin: MockPlugin,
  PluginSettingTab: MockPluginSettingTab,
  Modal: MockModal,
  Setting: MockSetting,
  Notice: MockNotice,
  TFile: MockTFile,
  TFolder: MockTFolder,
}), { virtual: true });

// Extend Jest matchers if needed
expect.extend({});

// Global test timeout
jest.setTimeout(10000);
