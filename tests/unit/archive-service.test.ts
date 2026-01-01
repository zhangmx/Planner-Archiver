/**
 * Unit tests for Archive Service
 */

// Mock TFile and TFolder for instanceof checks - must be before imports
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

// Mock obsidian module before importing anything that uses it
jest.mock('obsidian', () => ({
  TFile: MockTFile,
  TFolder: MockTFolder,
}), { virtual: true });

import { ArchiveService } from '../../src/archive-service';
import { ArchiveConfig, RetentionPolicy } from '../../src/types';

// Create mock vault
const createMockVault = () => {
  const files: MockTFile[] = [];
  const folders: MockTFolder[] = [];

  return {
    getFiles: jest.fn(() => files),
    getAbstractFileByPath: jest.fn((path: string) => {
      const file = files.find(f => f.path === path);
      if (file) return file;
      const folder = folders.find(f => f.path === path);
      return folder || null;
    }),
    rename: jest.fn().mockResolvedValue(undefined),
    createFolder: jest.fn().mockResolvedValue(undefined),
    _addFile: (path: string) => {
      const file = new MockTFile(path);
      files.push(file);
      return file;
    },
    _addFolder: (path: string) => {
      const folder = new MockTFolder(path);
      folders.push(folder);
      return folder;
    },
    _clear: () => {
      files.length = 0;
      folders.length = 0;
    },
  };
};

describe('ArchiveService', () => {
  let mockVault: ReturnType<typeof createMockVault>;
  let service: ArchiveService;
  let testConfig: ArchiveConfig;

  beforeEach(() => {
    mockVault = createMockVault();
    service = new ArchiveService(mockVault as any);
    
    testConfig = {
      id: 'test-config',
      name: 'Test Config',
      enabled: true,
      sourceDir: 'Day Planners',
      archiveDir: 'Day Planners history/DayYears',
      filePattern: '^DayPlanner-(\\d{8}).*\\.md$',
      retentionPolicy: {
        type: 'days',
        value: 30,
      },
      archiveLevels: [
        {
          name: 'Current Archive',
          directoryPattern: '{YYYY}-{MM_RANGE}',
          triggerCondition: 'retention_exceeded',
        },
      ],
      excludeDirs: ['SubPlan', 'TODO'],
      dryRun: false,
    };
  });

  afterEach(() => {
    mockVault._clear();
    jest.clearAllMocks();
  });

  describe('getMatchingFiles', () => {
    it('should return files matching the pattern', async () => {
      mockVault._addFile('Day Planners/DayPlanner-20251001.md');
      mockVault._addFile('Day Planners/DayPlanner-20251002.md');
      mockVault._addFile('Day Planners/OtherFile.md');

      const files = await service.getMatchingFiles(testConfig);

      expect(files).toHaveLength(2);
      expect(files[0].name).toBe('DayPlanner-20251001.md');
      expect(files[1].name).toBe('DayPlanner-20251002.md');
    });

    it('should exclude files in excluded directories', async () => {
      mockVault._addFile('Day Planners/DayPlanner-20251001.md');
      mockVault._addFile('Day Planners/SubPlan/DayPlanner-20251002.md');
      mockVault._addFile('Day Planners/TODO/DayPlanner-20251003.md');

      const files = await service.getMatchingFiles(testConfig);

      expect(files).toHaveLength(1);
      expect(files[0].name).toBe('DayPlanner-20251001.md');
    });

    it('should not include files in subdirectories', async () => {
      mockVault._addFile('Day Planners/DayPlanner-20251001.md');
      mockVault._addFile('Day Planners/Archive/DayPlanner-20251002.md');

      const files = await service.getMatchingFiles(testConfig);

      expect(files).toHaveLength(1);
    });
  });

  describe('shouldArchiveFile', () => {
    describe('days retention policy', () => {
      it('should return true for files older than retention days', () => {
        const policy: RetentionPolicy = { type: 'days', value: 30 };
        const fileDate = new Date(2025, 10, 1); // Nov 1
        const referenceDate = new Date(2025, 11, 15); // Dec 15 (44 days later)

        const result = service.shouldArchiveFile(fileDate, policy, referenceDate);

        expect(result).toBe(true);
      });

      it('should return false for recent files', () => {
        const policy: RetentionPolicy = { type: 'days', value: 30 };
        const fileDate = new Date(2025, 11, 1);
        const referenceDate = new Date(2025, 11, 15); // 14 days later

        const result = service.shouldArchiveFile(fileDate, policy, referenceDate);

        expect(result).toBe(false);
      });
    });

    describe('months retention policy', () => {
      it('should return true for files older than retention months', () => {
        const policy: RetentionPolicy = { type: 'months', value: 1 };
        const fileDate = new Date(2025, 9, 15); // Oct 15
        const referenceDate = new Date(2025, 11, 15); // Dec 15

        const result = service.shouldArchiveFile(fileDate, policy, referenceDate);

        expect(result).toBe(true);
      });

      it('should return false for files within retention months', () => {
        const policy: RetentionPolicy = { type: 'months', value: 1 };
        const fileDate = new Date(2025, 11, 1); // Dec 1
        const referenceDate = new Date(2025, 11, 15); // Dec 15

        const result = service.shouldArchiveFile(fileDate, policy, referenceDate);

        expect(result).toBe(false);
      });
    });

    describe('quarter retention policy', () => {
      it('should return true for files from previous quarter', () => {
        const policy: RetentionPolicy = { type: 'quarter', value: 0 };
        const fileDate = new Date(2025, 5, 15); // June (Q2)
        const referenceDate = new Date(2025, 9, 15); // October (Q4)

        const result = service.shouldArchiveFile(fileDate, policy, referenceDate);

        expect(result).toBe(true);
      });

      it('should return false for files in current quarter', () => {
        const policy: RetentionPolicy = { type: 'quarter', value: 0 };
        const fileDate = new Date(2025, 10, 1); // November (Q4)
        const referenceDate = new Date(2025, 11, 15); // December (Q4)

        const result = service.shouldArchiveFile(fileDate, policy, referenceDate);

        expect(result).toBe(false);
      });
    });

    describe('date retention policy', () => {
      it('should return true for files before cutoff date', () => {
        const policy: RetentionPolicy = { type: 'date', value: '2025-12-01' };
        const fileDate = new Date(2025, 10, 15); // Nov 15

        const result = service.shouldArchiveFile(fileDate, policy, new Date());

        expect(result).toBe(true);
      });

      it('should return false for files after cutoff date', () => {
        const policy: RetentionPolicy = { type: 'date', value: '2025-12-01' };
        const fileDate = new Date(2025, 11, 15); // Dec 15

        const result = service.shouldArchiveFile(fileDate, policy, new Date());

        expect(result).toBe(false);
      });
    });
  });

  describe('calculateArchiveDir', () => {
    it('should return correct archive directory for retention exceeded', () => {
      const fileDate = new Date(2025, 9, 15); // October
      const referenceDate = new Date(2025, 9, 20); // Same quarter

      const result = service.calculateArchiveDir(fileDate, testConfig, referenceDate);

      expect(result).toBe('Day Planners history/DayYears/2025-10-12');
    });

    it('should use cross_quarter level when applicable', () => {
      testConfig.archiveLevels.push({
        name: 'Deep Archive',
        directoryPattern: 'history/{YYYY}-{MM_RANGE}',
        triggerCondition: 'cross_quarter',
      });

      const fileDate = new Date(2025, 5, 15); // June (Q2)
      const referenceDate = new Date(2025, 9, 15); // October (Q4)

      const result = service.calculateArchiveDir(fileDate, testConfig, referenceDate);

      expect(result).toBe('Day Planners history/DayYears/history/2025-04-06');
    });

    it('should use cross_year level when applicable', () => {
      testConfig.archiveLevels.push({
        name: 'Yearly Archive',
        directoryPattern: 'history/{YYYY}',
        triggerCondition: 'cross_year',
      });

      const fileDate = new Date(2024, 9, 15);
      const referenceDate = new Date(2025, 9, 15);

      const result = service.calculateArchiveDir(fileDate, testConfig, referenceDate);

      expect(result).toBe('Day Planners history/DayYears/history/2024');
    });
  });

  describe('getFilesToArchive', () => {
    it('should filter and sort files for archiving', () => {
      const files = [
        { path: 'Day Planners/DayPlanner-20251201.md', name: 'DayPlanner-20251201.md' } as TFile,
        { path: 'Day Planners/DayPlanner-20251001.md', name: 'DayPlanner-20251001.md' } as TFile,
        { path: 'Day Planners/DayPlanner-20251101.md', name: 'DayPlanner-20251101.md' } as TFile,
      ];
      const referenceDate = new Date(2025, 11, 15); // Dec 15

      const result = service.getFilesToArchive(files, testConfig, referenceDate);

      // Only Oct and Nov files should be archived (older than 30 days)
      expect(result).toHaveLength(2);
      expect(result[0].file.name).toBe('DayPlanner-20251001.md'); // Oldest first
      expect(result[1].file.name).toBe('DayPlanner-20251101.md');
    });
  });

  describe('generatePreview', () => {
    it('should generate correct preview', async () => {
      mockVault._addFile('Day Planners/DayPlanner-20251001.md');
      mockVault._addFile('Day Planners/DayPlanner-20251201.md');

      const referenceDate = new Date(2025, 11, 15);
      const preview = await service.generatePreview(testConfig, referenceDate);

      expect(preview.configId).toBe('test-config');
      expect(preview.configName).toBe('Test Config');
      expect(preview.totalFiles).toBe(1); // Only Oct file is old enough
      expect(preview.filesToMove).toHaveLength(1);
      expect(preview.directoriesToCreate).toContain('Day Planners history/DayYears/2025-10-12');
    });
  });

  describe('executeArchive', () => {
    it('should move files and create directories', async () => {
      mockVault._addFile('Day Planners/DayPlanner-20251001.md');
      const referenceDate = new Date(2025, 11, 15);

      const result = await service.executeArchive(testConfig, referenceDate);

      expect(result.success).toBe(true);
      expect(result.movedCount).toBe(1);
      expect(mockVault.createFolder).toHaveBeenCalled();
      expect(mockVault.rename).toHaveBeenCalled();
      expect(result.operation).toBeDefined();
    });

    it('should respect dryRun mode', async () => {
      mockVault._addFile('Day Planners/DayPlanner-20251001.md');
      testConfig.dryRun = true;
      const referenceDate = new Date(2025, 11, 15);

      const result = await service.executeArchive(testConfig, referenceDate);

      expect(result.success).toBe(true);
      expect(result.movedCount).toBe(1);
      expect(mockVault.createFolder).not.toHaveBeenCalled();
      expect(mockVault.rename).not.toHaveBeenCalled();
    });

    it('should return success with 0 files when nothing to archive', async () => {
      mockVault._addFile('Day Planners/DayPlanner-20251214.md');
      const referenceDate = new Date(2025, 11, 15);

      const result = await service.executeArchive(testConfig, referenceDate);

      expect(result.success).toBe(true);
      expect(result.movedCount).toBe(0);
    });
  });

  describe('undoOperation', () => {
    it('should restore files to original locations', async () => {
      const targetFile = mockVault._addFile('Day Planners history/DayYears/2025-10-12/DayPlanner-20251001.md');
      
      const operation = {
        id: 'test-op',
        timestamp: new Date().toISOString(),
        configId: 'test-config',
        configName: 'Test Config',
        operations: [
          {
            from: 'Day Planners/DayPlanner-20251001.md',
            to: 'Day Planners history/DayYears/2025-10-12/DayPlanner-20251001.md',
          },
        ],
      };

      const result = await service.undoOperation(operation);

      expect(result.success).toBe(true);
      expect(result.movedCount).toBe(1);
      expect(mockVault.rename).toHaveBeenCalledWith(
        expect.anything(),
        'Day Planners/DayPlanner-20251001.md'
      );
    });
  });
});
