/**
 * Acceptance Tests for Planner Archiver
 * 
 * These tests verify the complete workflow of the archiving functionality
 * using a simulated file system.
 */

// Create mock classes before jest.mock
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

// Mock obsidian module
jest.mock('obsidian', () => ({
  TFile: MockTFile,
  TFolder: MockTFolder,
}), { virtual: true });

import { ArchiveService } from '../../src/archive-service';
import { ArchiveConfig, ArchivePreview } from '../../src/types';

// Simulated vault for testing
class SimulatedVault {
  private files: Map<string, { content: string; mtime: Date; file: MockTFile }> = new Map();
  private folders: Map<string, MockTFolder> = new Map();

  addFile(filePath: string, content: string = '') {
    const file = new MockTFile(filePath);
    this.files.set(filePath, { content, mtime: new Date(), file });
    // Ensure parent folders exist
    const parts = filePath.split('/');
    for (let i = 1; i < parts.length; i++) {
      const folderPath = parts.slice(0, i).join('/');
      if (!this.folders.has(folderPath)) {
        this.folders.set(folderPath, new MockTFolder(folderPath));
      }
    }
    return file;
  }

  addFolder(folderPath: string) {
    if (!this.folders.has(folderPath)) {
      this.folders.set(folderPath, new MockTFolder(folderPath));
    }
  }

  getFiles() {
    return Array.from(this.files.values()).map(f => f.file);
  }

  getAbstractFileByPath(filePath: string) {
    const fileData = this.files.get(filePath);
    if (fileData) {
      return fileData.file;
    }
    const folder = this.folders.get(filePath);
    return folder || null;
  }

  async rename(file: MockTFile, newPath: string) {
    const fileData = this.files.get(file.path);
    if (fileData) {
      this.files.delete(file.path);
      const newFile = new MockTFile(newPath);
      this.files.set(newPath, { ...fileData, file: newFile });
      // Update the original file reference
      file.path = newPath;
      file.name = newPath.split('/').pop() || '';
      // Ensure parent folders exist
      const parts = newPath.split('/');
      for (let i = 1; i < parts.length; i++) {
        const folderPath = parts.slice(0, i).join('/');
        if (!this.folders.has(folderPath)) {
          this.folders.set(folderPath, new MockTFolder(folderPath));
        }
      }
    }
  }

  async createFolder(folderPath: string) {
    this.addFolder(folderPath);
  }

  fileExists(filePath: string): boolean {
    return this.files.has(filePath);
  }

  folderExists(folderPath: string): boolean {
    return this.folders.has(folderPath);
  }

  getFileList(): string[] {
    return Array.from(this.files.keys()).sort();
  }

  getFolderList(): string[] {
    return Array.from(this.folders.keys()).sort();
  }

  clear() {
    this.files.clear();
    this.folders.clear();
  }
}

describe('Acceptance Tests', () => {
  let vault: SimulatedVault;
  let archiveService: ArchiveService;
  let defaultConfig: ArchiveConfig;

  beforeEach(() => {
    vault = new SimulatedVault();
    archiveService = new ArchiveService(vault as any);

    defaultConfig = {
      id: 'daily-logs',
      name: '日志归档',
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
          name: '当前归档',
          directoryPattern: '{YYYY}-{MM_RANGE}',
          triggerCondition: 'retention_exceeded',
        },
        {
          name: '深度归档',
          directoryPattern: 'history/{YYYY}-{MM_RANGE}',
          triggerCondition: 'cross_quarter',
        },
        {
          name: '年度归档',
          directoryPattern: 'history/{YYYY}',
          triggerCondition: 'cross_year',
        },
      ],
      excludeDirs: ['SubPlan', 'TODO', 'History'],
      dryRun: false,
    };
  });

  afterEach(() => {
    vault.clear();
  });

  describe('Scenario 1: Basic Archiving', () => {
    it('should archive files older than 30 days', async () => {
      // Setup: Create files from October and December
      vault.addFile('Day Planners/DayPlanner-20251001.md', '# Oct 1 Log');
      vault.addFile('Day Planners/DayPlanner-20251015.md', '# Oct 15 Log');
      vault.addFile('Day Planners/DayPlanner-20251201.md', '# Dec 1 Log');
      vault.addFile('Day Planners/DayPlanner-20251215.md', '# Dec 15 Log');

      // Execute: Archive with reference date Dec 20, 2025
      const referenceDate = new Date(2025, 11, 20);
      const result = await archiveService.executeArchive(defaultConfig, referenceDate);

      // Verify
      expect(result.success).toBe(true);
      expect(result.movedCount).toBe(2); // Oct 1 and Oct 15

      // Check that October files were moved
      expect(vault.fileExists('Day Planners/DayPlanner-20251001.md')).toBe(false);
      expect(vault.fileExists('Day Planners/DayPlanner-20251015.md')).toBe(false);
      expect(vault.fileExists('Day Planners history/DayYears/2025-10-12/DayPlanner-20251001.md')).toBe(true);
      expect(vault.fileExists('Day Planners history/DayYears/2025-10-12/DayPlanner-20251015.md')).toBe(true);

      // Check that December files remain
      expect(vault.fileExists('Day Planners/DayPlanner-20251201.md')).toBe(true);
      expect(vault.fileExists('Day Planners/DayPlanner-20251215.md')).toBe(true);
    });

    it('should handle files with special suffixes', async () => {
      vault.addFile('Day Planners/DayPlanner-20251001.md');
      vault.addFile('Day Planners/DayPlanner-20251002【production_test】.md');
      vault.addFile('Day Planners/DayPlanner-20251003_backup.md');

      const referenceDate = new Date(2025, 11, 20);
      const result = await archiveService.executeArchive(defaultConfig, referenceDate);

      expect(result.success).toBe(true);
      expect(result.movedCount).toBe(3);
    });
  });

  describe('Scenario 2: Exclude Directories', () => {
    it('should not archive files in excluded directories', async () => {
      // Setup: Create files in various directories
      vault.addFile('Day Planners/DayPlanner-20251001.md');
      vault.addFile('Day Planners/SubPlan/DayPlanner-20251002.md');
      vault.addFile('Day Planners/TODO/DayPlanner-20251003.md');
      vault.addFile('Day Planners/History/DayPlanner-20251004.md');

      const referenceDate = new Date(2025, 11, 20);
      const result = await archiveService.executeArchive(defaultConfig, referenceDate);

      // Only the file in root should be archived
      expect(result.movedCount).toBe(1);
      expect(vault.fileExists('Day Planners/SubPlan/DayPlanner-20251002.md')).toBe(true);
      expect(vault.fileExists('Day Planners/TODO/DayPlanner-20251003.md')).toBe(true);
      expect(vault.fileExists('Day Planners/History/DayPlanner-20251004.md')).toBe(true);
    });
  });

  describe('Scenario 3: Multi-Level Archiving', () => {
    it('should archive to different levels based on date', async () => {
      // Files from different time periods
      vault.addFile('Day Planners/DayPlanner-20241015.md'); // Last year
      vault.addFile('Day Planners/DayPlanner-20250615.md'); // Q2 this year
      vault.addFile('Day Planners/DayPlanner-20251015.md'); // Q4 (current quarter for Dec)

      const referenceDate = new Date(2025, 11, 20); // Dec 20, 2025 (Q4)
      const result = await archiveService.executeArchive(defaultConfig, referenceDate);

      expect(result.success).toBe(true);
      expect(result.movedCount).toBe(3);

      // Check archive locations
      // 2024 file should go to yearly archive
      expect(vault.fileExists('Day Planners history/DayYears/history/2024/DayPlanner-20241015.md')).toBe(true);
      
      // Q2 2025 file should go to deep archive (cross quarter)
      expect(vault.fileExists('Day Planners history/DayYears/history/2025-04-06/DayPlanner-20250615.md')).toBe(true);
      
      // Q4 2025 file should go to current archive
      expect(vault.fileExists('Day Planners history/DayYears/2025-10-12/DayPlanner-20251015.md')).toBe(true);
    });
  });

  describe('Scenario 4: Preview Mode', () => {
    it('should generate accurate preview without moving files', async () => {
      vault.addFile('Day Planners/DayPlanner-20251001.md');
      vault.addFile('Day Planners/DayPlanner-20251002.md');
      vault.addFile('Day Planners/DayPlanner-20251220.md'); // Too recent

      const referenceDate = new Date(2025, 11, 20);
      const preview = await archiveService.generatePreview(defaultConfig, referenceDate);

      // Check preview content
      expect(preview.totalFiles).toBe(2);
      expect(preview.filesToMove).toHaveLength(2);
      expect(preview.directoriesToCreate).toContain('Day Planners history/DayYears/2025-10-12');

      // Files should still be in original location
      expect(vault.fileExists('Day Planners/DayPlanner-20251001.md')).toBe(true);
      expect(vault.fileExists('Day Planners/DayPlanner-20251002.md')).toBe(true);
    });
  });

  describe('Scenario 5: Dry Run Mode', () => {
    it('should not move files in dry run mode', async () => {
      vault.addFile('Day Planners/DayPlanner-20251001.md');
      vault.addFile('Day Planners/DayPlanner-20251002.md');

      defaultConfig.dryRun = true;
      const referenceDate = new Date(2025, 11, 20);
      const result = await archiveService.executeArchive(defaultConfig, referenceDate);

      expect(result.success).toBe(true);
      expect(result.movedCount).toBe(2); // Reports what would be moved

      // Files should still be in original location
      expect(vault.fileExists('Day Planners/DayPlanner-20251001.md')).toBe(true);
      expect(vault.fileExists('Day Planners/DayPlanner-20251002.md')).toBe(true);
    });
  });

  describe('Scenario 6: Undo Operation', () => {
    it('should restore files to original locations', async () => {
      vault.addFile('Day Planners/DayPlanner-20251001.md');
      vault.addFile('Day Planners/DayPlanner-20251002.md');

      const referenceDate = new Date(2025, 11, 20);
      const archiveResult = await archiveService.executeArchive(defaultConfig, referenceDate);

      expect(archiveResult.success).toBe(true);
      expect(archiveResult.operation).toBeDefined();

      // Verify files were moved
      expect(vault.fileExists('Day Planners/DayPlanner-20251001.md')).toBe(false);

      // Undo
      const undoResult = await archiveService.undoOperation(archiveResult.operation!);

      expect(undoResult.success).toBe(true);
      expect(undoResult.movedCount).toBe(2);

      // Verify files are back
      expect(vault.fileExists('Day Planners/DayPlanner-20251001.md')).toBe(true);
      expect(vault.fileExists('Day Planners/DayPlanner-20251002.md')).toBe(true);
    });
  });

  describe('Scenario 7: No Files to Archive', () => {
    it('should handle case with no matching files', async () => {
      vault.addFile('Day Planners/OtherFile.md');
      vault.addFile('Day Planners/README.md');

      const referenceDate = new Date(2025, 11, 20);
      const result = await archiveService.executeArchive(defaultConfig, referenceDate);

      expect(result.success).toBe(true);
      expect(result.movedCount).toBe(0);
    });

    it('should handle case with only recent files', async () => {
      vault.addFile('Day Planners/DayPlanner-20251218.md');
      vault.addFile('Day Planners/DayPlanner-20251219.md');
      vault.addFile('Day Planners/DayPlanner-20251220.md');

      const referenceDate = new Date(2025, 11, 20);
      const result = await archiveService.executeArchive(defaultConfig, referenceDate);

      expect(result.success).toBe(true);
      expect(result.movedCount).toBe(0);
    });
  });

  describe('Scenario 8: Different Retention Policies', () => {
    it('should work with months retention policy', async () => {
      vault.addFile('Day Planners/DayPlanner-20250901.md'); // September - older than 1 month
      vault.addFile('Day Planners/DayPlanner-20251001.md'); // October - older than 1 month  
      vault.addFile('Day Planners/DayPlanner-20251201.md'); // December - within 1 month

      defaultConfig.retentionPolicy = { type: 'months', value: 1 };
      const referenceDate = new Date(2025, 11, 20); // Dec 20, cutoff = Nov 1
      const result = await archiveService.executeArchive(defaultConfig, referenceDate);

      // September and October files should be archived (older than cutoff Nov 1)
      // December file should remain
      expect(result.movedCount).toBe(2);
      expect(vault.fileExists('Day Planners/DayPlanner-20251201.md')).toBe(true);
    });

    it('should work with quarter retention policy', async () => {
      vault.addFile('Day Planners/DayPlanner-20250601.md'); // Q2
      vault.addFile('Day Planners/DayPlanner-20250901.md'); // Q3
      vault.addFile('Day Planners/DayPlanner-20251001.md'); // Q4

      defaultConfig.retentionPolicy = { type: 'quarter', value: 0 };
      const referenceDate = new Date(2025, 11, 20); // Q4
      const result = await archiveService.executeArchive(defaultConfig, referenceDate);

      // Q2 and Q3 files should be archived
      expect(result.movedCount).toBe(2);
      expect(vault.fileExists('Day Planners/DayPlanner-20251001.md')).toBe(true);
    });

    it('should work with date retention policy', async () => {
      vault.addFile('Day Planners/DayPlanner-20251101.md');
      vault.addFile('Day Planners/DayPlanner-20251115.md');
      vault.addFile('Day Planners/DayPlanner-20251201.md');

      defaultConfig.retentionPolicy = { type: 'date', value: '2025-11-20' };
      const referenceDate = new Date(2025, 11, 20);
      const result = await archiveService.executeArchive(defaultConfig, referenceDate);

      // Files before Nov 20 should be archived
      expect(result.movedCount).toBe(2);
      expect(vault.fileExists('Day Planners/DayPlanner-20251201.md')).toBe(true);
    });
  });

  describe('Scenario 9: Large Batch Archiving', () => {
    it('should handle archiving many files', async () => {
      // Create 100 files from the past
      for (let i = 1; i <= 100; i++) {
        const day = String(i % 28 + 1).padStart(2, '0');
        const month = String(Math.floor(i / 28) + 1).padStart(2, '0');
        vault.addFile(`Day Planners/DayPlanner-2025${month}${day}.md`);
      }

      const referenceDate = new Date(2025, 11, 20);
      const result = await archiveService.executeArchive(defaultConfig, referenceDate);

      expect(result.success).toBe(true);
      // Most files should be archived (those older than 30 days from Dec 20)
      expect(result.movedCount).toBeGreaterThan(50);
    });
  });

  describe('Scenario 10: Edge Cases', () => {
    it('should handle empty source directory', async () => {
      const referenceDate = new Date(2025, 11, 20);
      const result = await archiveService.executeArchive(defaultConfig, referenceDate);

      expect(result.success).toBe(true);
      expect(result.movedCount).toBe(0);
    });

    it('should handle files at year boundary', async () => {
      vault.addFile('Day Planners/DayPlanner-20241231.md');
      vault.addFile('Day Planners/DayPlanner-20250101.md');

      const referenceDate = new Date(2025, 11, 20);
      const result = await archiveService.executeArchive(defaultConfig, referenceDate);

      expect(result.success).toBe(true);
      expect(result.movedCount).toBe(2);

      // 2024 file should go to yearly archive
      expect(vault.fileExists('Day Planners history/DayYears/history/2024/DayPlanner-20241231.md')).toBe(true);
    });

    it('should handle malformed filenames gracefully', async () => {
      vault.addFile('Day Planners/DayPlanner-20251001.md');
      vault.addFile('Day Planners/DayPlanner-invalid.md');
      vault.addFile('Day Planners/DayPlanner-.md');

      const referenceDate = new Date(2025, 11, 20);
      const result = await archiveService.executeArchive(defaultConfig, referenceDate);

      expect(result.success).toBe(true);
      expect(result.movedCount).toBe(1); // Only valid file archived
    });
  });
});
