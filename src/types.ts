/**
 * Archive Configuration Types
 * Defines the structure of archive configurations
 */

/**
 * Retention policy types for determining which files to archive
 */
export type RetentionPolicyType = 'days' | 'months' | 'quarter' | 'count' | 'date';

/**
 * Retention policy configuration
 */
export interface RetentionPolicy {
  /** Type of retention policy */
  type: RetentionPolicyType;
  /** Value for the policy (number of days/months/files or date string) */
  value: number | string;
}

/**
 * Archive level configuration for multi-level archiving
 */
export interface ArchiveLevel {
  /** Level name for display */
  name: string;
  /** Directory pattern with placeholders like {YYYY}, {MM}, {Q}, {MM_RANGE} */
  directoryPattern: string;
  /** Condition to trigger this level */
  triggerCondition: 'retention_exceeded' | 'cross_quarter' | 'cross_year';
}

/**
 * Single archive configuration
 */
export interface ArchiveConfig {
  /** Unique identifier */
  id: string;
  /** User-defined name */
  name: string;
  /** Whether this config is enabled */
  enabled: boolean;
  /** Source directory path (relative to vault root) */
  sourceDir: string;
  /** Archive destination directory path (relative to vault root) */
  archiveDir: string;
  /** Regular expression pattern to match files */
  filePattern: string;
  /** Retention policy settings */
  retentionPolicy: RetentionPolicy;
  /** Multi-level archive configuration */
  archiveLevels: ArchiveLevel[];
  /** Directories to exclude from archiving */
  excludeDirs: string[];
  /** If true, only preview without actual file moves */
  dryRun: boolean;
}

/**
 * Single file operation record
 */
export interface FileOperation {
  /** Original file path */
  from: string;
  /** Destination file path */
  to: string;
  /** Optional file hash for verification */
  fileHash?: string;
}

/**
 * Archive operation record for undo functionality
 */
export interface ArchiveOperation {
  /** Unique operation ID */
  id: string;
  /** Timestamp of the operation */
  timestamp: string;
  /** ID of the config used */
  configId: string;
  /** Config name for display */
  configName: string;
  /** List of file operations */
  operations: FileOperation[];
}

/**
 * Operation history storage
 */
export interface OperationHistory {
  /** List of archive operations */
  operations: ArchiveOperation[];
}

/**
 * Plugin settings
 */
export interface PluginSettings {
  /** Show preview before executing archive */
  showPreview: boolean;
  /** Number of operations to keep in history */
  historyLimit: number;
  /** Enable automatic archiving */
  autoArchive: boolean;
  /** Auto archive frequency */
  autoArchiveFrequency: 'startup' | 'daily' | 'weekly';
  /** Last auto archive timestamp */
  lastAutoArchive?: string;
}

/**
 * Complete plugin data structure
 */
export interface PluginData {
  /** Archive configurations */
  configs: ArchiveConfig[];
  /** Plugin settings */
  settings: PluginSettings;
}

/**
 * Archive preview item for display
 */
export interface ArchivePreviewItem {
  /** Source file path */
  sourcePath: string;
  /** Target file path */
  targetPath: string;
  /** File date extracted from name */
  fileDate: Date;
  /** Days since file date */
  daysSince: number;
}

/**
 * Archive preview result
 */
export interface ArchivePreview {
  /** Config ID */
  configId: string;
  /** Config name */
  configName: string;
  /** Directories that will be created */
  directoriesToCreate: string[];
  /** Files to be moved */
  filesToMove: ArchivePreviewItem[];
  /** Total file count */
  totalFiles: number;
}

/**
 * Archive execution result
 */
export interface ArchiveResult {
  /** Whether the operation was successful */
  success: boolean;
  /** Number of files moved */
  movedCount: number;
  /** Number of directories created */
  createdDirs: number;
  /** Error message if failed */
  error?: string;
  /** Operation record for undo */
  operation?: ArchiveOperation;
}
