/**
 * Archive Service
 * Core business logic for file archiving operations
 */

import { TFile, TFolder, Vault, TAbstractFile } from 'obsidian';
import {
  ArchiveConfig,
  ArchiveOperation,
  ArchivePreview,
  ArchivePreviewItem,
  ArchiveResult,
  FileOperation,
  RetentionPolicy,
} from './types';
import {
  daysBetween,
  extractDateFromFilename,
  formatArchivePath,
  generateOperationId,
  getFilename,
  isInDifferentQuarter,
  isInDifferentYear,
  joinPath,
  normalizePath,
} from './utils';

/**
 * Archive Service class
 * Handles all archive-related operations
 */
export class ArchiveService {
  private vault: Vault;

  constructor(vault: Vault) {
    this.vault = vault;
  }

  /**
   * Get all files in a directory that match the pattern
   * @param config - Archive configuration
   * @returns Array of matching files
   */
  async getMatchingFiles(config: ArchiveConfig): Promise<TFile[]> {
    const sourceDir = normalizePath(config.sourceDir);
    const pattern = new RegExp(config.filePattern);
    const excludeDirs = config.excludeDirs.map(d => normalizePath(joinPath(sourceDir, d)));
    
    const files: TFile[] = [];
    const allFiles = this.vault.getFiles();
    
    for (const file of allFiles) {
      const filePath = normalizePath(file.path);
      
      // Check if file is in source directory
      if (!filePath.startsWith(sourceDir + '/') && filePath !== sourceDir) {
        continue;
      }
      
      // Check if file is in excluded directory
      const isExcluded = excludeDirs.some(excludeDir => 
        filePath.startsWith(excludeDir + '/') || filePath === excludeDir
      );
      if (isExcluded) {
        continue;
      }
      
      // Check if file is directly in source directory (not in subdirectory)
      const relativePath = filePath.substring(sourceDir.length + 1);
      if (relativePath.includes('/')) {
        continue; // Skip files in subdirectories
      }
      
      // Check if file matches pattern
      if (pattern.test(file.name)) {
        files.push(file);
      }
    }
    
    return files;
  }

  /**
   * Get files that should be archived based on retention policy
   * @param files - All matching files
   * @param config - Archive configuration
   * @param referenceDate - Reference date for calculating retention (defaults to now)
   * @returns Files that should be archived
   */
  getFilesToArchive(
    files: TFile[], 
    config: ArchiveConfig, 
    referenceDate: Date = new Date()
  ): { file: TFile; fileDate: Date; daysSince: number }[] {
    const result: { file: TFile; fileDate: Date; daysSince: number }[] = [];
    
    for (const file of files) {
      const fileDate = extractDateFromFilename(file.name, config.filePattern);
      if (!fileDate) {
        continue;
      }
      
      const daysSince = daysBetween(fileDate, referenceDate);
      const shouldArchive = this.shouldArchiveFile(fileDate, config.retentionPolicy, referenceDate);
      
      if (shouldArchive) {
        result.push({ file, fileDate, daysSince });
      }
    }
    
    // Sort by date, oldest first
    result.sort((a, b) => a.fileDate.getTime() - b.fileDate.getTime());
    
    return result;
  }

  /**
   * Check if a file should be archived based on retention policy
   * @param fileDate - Date extracted from the file
   * @param policy - Retention policy
   * @param referenceDate - Reference date
   * @returns True if file should be archived
   */
  shouldArchiveFile(fileDate: Date, policy: RetentionPolicy, referenceDate: Date): boolean {
    switch (policy.type) {
      case 'days': {
        const days = policy.value as number;
        return daysBetween(fileDate, referenceDate) > days;
      }
      case 'months': {
        const months = policy.value as number;
        const cutoffDate = new Date(referenceDate);
        cutoffDate.setMonth(cutoffDate.getMonth() - months);
        cutoffDate.setDate(1);
        return fileDate < cutoffDate;
      }
      case 'quarter': {
        const currentQuarter = Math.ceil((referenceDate.getMonth() + 1) / 3);
        const currentYear = referenceDate.getFullYear();
        const fileQuarter = Math.ceil((fileDate.getMonth() + 1) / 3);
        const fileYear = fileDate.getFullYear();
        
        if (fileYear < currentYear) return true;
        if (fileYear === currentYear && fileQuarter < currentQuarter) return true;
        return false;
      }
      case 'date': {
        const cutoffDate = new Date(policy.value as string);
        return fileDate < cutoffDate;
      }
      case 'count': {
        // This needs special handling at the caller level
        // since it depends on the total file count
        return false;
      }
      default:
        return false;
    }
  }

  /**
   * Calculate the target archive directory for a file
   * @param fileDate - Date extracted from the file
   * @param config - Archive configuration
   * @param referenceDate - Reference date
   * @returns Target directory path
   */
  calculateArchiveDir(fileDate: Date, config: ArchiveConfig, referenceDate: Date = new Date()): string {
    const baseDir = normalizePath(config.archiveDir);
    
    // Determine which archive level to use
    let pattern = '{YYYY}-{MM_RANGE}'; // Default pattern
    
    for (const level of config.archiveLevels) {
      switch (level.triggerCondition) {
        case 'cross_year':
          if (isInDifferentYear(fileDate, referenceDate)) {
            pattern = level.directoryPattern;
          }
          break;
        case 'cross_quarter':
          if (isInDifferentQuarter(fileDate, referenceDate) && !isInDifferentYear(fileDate, referenceDate)) {
            pattern = level.directoryPattern;
          }
          break;
        case 'retention_exceeded':
          // This is the default level
          if (!isInDifferentQuarter(fileDate, referenceDate) && !isInDifferentYear(fileDate, referenceDate)) {
            pattern = level.directoryPattern;
          }
          break;
      }
    }
    
    const formattedDir = formatArchivePath(pattern, fileDate);
    return joinPath(baseDir, formattedDir);
  }

  /**
   * Generate archive preview
   * @param config - Archive configuration
   * @param referenceDate - Reference date
   * @returns Archive preview
   */
  async generatePreview(config: ArchiveConfig, referenceDate: Date = new Date()): Promise<ArchivePreview> {
    const matchingFiles = await this.getMatchingFiles(config);
    const filesToArchive = this.getFilesToArchive(matchingFiles, config, referenceDate);
    
    const filesToMove: ArchivePreviewItem[] = [];
    const directoriesToCreate = new Set<string>();
    
    for (const { file, fileDate, daysSince } of filesToArchive) {
      const targetDir = this.calculateArchiveDir(fileDate, config, referenceDate);
      const targetPath = joinPath(targetDir, file.name);
      
      filesToMove.push({
        sourcePath: file.path,
        targetPath,
        fileDate,
        daysSince,
      });
      
      // Check if directory needs to be created
      const existingFolder = this.vault.getAbstractFileByPath(targetDir);
      if (!existingFolder) {
        directoriesToCreate.add(targetDir);
      }
    }
    
    return {
      configId: config.id,
      configName: config.name,
      directoriesToCreate: Array.from(directoriesToCreate),
      filesToMove,
      totalFiles: filesToMove.length,
    };
  }

  /**
   * Execute archive operation
   * @param config - Archive configuration
   * @param referenceDate - Reference date
   * @returns Archive result
   */
  async executeArchive(config: ArchiveConfig, referenceDate: Date = new Date()): Promise<ArchiveResult> {
    if (config.dryRun) {
      const preview = await this.generatePreview(config, referenceDate);
      return {
        success: true,
        movedCount: preview.totalFiles,
        createdDirs: preview.directoriesToCreate.length,
      };
    }

    try {
      const preview = await this.generatePreview(config, referenceDate);
      
      if (preview.totalFiles === 0) {
        return {
          success: true,
          movedCount: 0,
          createdDirs: 0,
        };
      }
      
      // Create directories
      for (const dir of preview.directoriesToCreate) {
        await this.createDirectoryRecursive(dir);
      }
      
      // Move files
      const operations: FileOperation[] = [];
      let movedCount = 0;
      
      for (const item of preview.filesToMove) {
        const file = this.vault.getAbstractFileByPath(item.sourcePath);
        if (file instanceof TFile) {
          await this.vault.rename(file, item.targetPath);
          operations.push({
            from: item.sourcePath,
            to: item.targetPath,
          });
          movedCount++;
        }
      }
      
      // Create operation record
      const operation: ArchiveOperation = {
        id: generateOperationId(),
        timestamp: new Date().toISOString(),
        configId: config.id,
        configName: config.name,
        operations,
      };
      
      return {
        success: true,
        movedCount,
        createdDirs: preview.directoriesToCreate.length,
        operation,
      };
    } catch (error) {
      return {
        success: false,
        movedCount: 0,
        createdDirs: 0,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Undo an archive operation
   * @param operation - Operation to undo
   * @returns Result of the undo
   */
  async undoOperation(operation: ArchiveOperation): Promise<ArchiveResult> {
    try {
      let movedCount = 0;
      
      // Reverse the operations (move files back)
      for (const op of operation.operations.reverse()) {
        const file = this.vault.getAbstractFileByPath(op.to);
        if (file instanceof TFile) {
          // Ensure parent directory exists
          const parentDir = op.from.substring(0, op.from.lastIndexOf('/'));
          if (parentDir) {
            await this.createDirectoryRecursive(parentDir);
          }
          
          await this.vault.rename(file, op.from);
          movedCount++;
        }
      }
      
      return {
        success: true,
        movedCount,
        createdDirs: 0,
      };
    } catch (error) {
      return {
        success: false,
        movedCount: 0,
        createdDirs: 0,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Create a directory recursively
   * @param path - Directory path to create
   */
  async createDirectoryRecursive(path: string): Promise<void> {
    const parts = normalizePath(path).split('/');
    let currentPath = '';
    
    for (const part of parts) {
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      const existing = this.vault.getAbstractFileByPath(currentPath);
      if (!existing) {
        await this.vault.createFolder(currentPath);
      }
    }
  }

  /**
   * Check if a directory exists
   * @param path - Directory path
   * @returns True if directory exists
   */
  directoryExists(path: string): boolean {
    const file = this.vault.getAbstractFileByPath(normalizePath(path));
    return file instanceof TFolder;
  }

  /**
   * Get all subdirectories of a path (for exclusion checking)
   * @param path - Base path
   * @returns Array of subdirectory paths
   */
  getSubdirectories(path: string): string[] {
    const normalized = normalizePath(path);
    const folder = this.vault.getAbstractFileByPath(normalized);
    
    if (!(folder instanceof TFolder)) {
      return [];
    }
    
    const subdirs: string[] = [];
    
    const traverse = (f: TAbstractFile) => {
      if (f instanceof TFolder) {
        subdirs.push(f.path);
        f.children.forEach(traverse);
      }
    };
    
    folder.children.forEach(traverse);
    
    return subdirs;
  }
}
