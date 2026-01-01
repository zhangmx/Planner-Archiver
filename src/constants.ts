/**
 * Default configuration values and constants
 */

import { ArchiveConfig, PluginData, PluginSettings } from './types';

/**
 * Default plugin settings
 */
export const DEFAULT_SETTINGS: PluginSettings = {
  showPreview: true,
  historyLimit: 10,
  autoArchive: false,
  autoArchiveFrequency: 'daily',
};

/**
 * Default archive configuration for Day Planner logs
 */
export const DEFAULT_DAY_PLANNER_CONFIG: ArchiveConfig = {
  id: 'daily-logs',
  name: '日志归档 (Daily Logs)',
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
      name: '当前归档 (Current Archive)',
      directoryPattern: '{YYYY}-{MM_RANGE}',
      triggerCondition: 'retention_exceeded',
    },
    {
      name: '深度归档 (Deep Archive)',
      directoryPattern: 'history/{YYYY}-{MM_RANGE}',
      triggerCondition: 'cross_quarter',
    },
    {
      name: '年度归档 (Yearly Archive)',
      directoryPattern: 'history/{YYYY}',
      triggerCondition: 'cross_year',
    },
  ],
  excludeDirs: ['SubPlan', 'TODO', 'History'],
  dryRun: false,
};

/**
 * Default plugin data
 */
export const DEFAULT_PLUGIN_DATA: PluginData = {
  configs: [DEFAULT_DAY_PLANNER_CONFIG],
  settings: DEFAULT_SETTINGS,
};

/**
 * Regular expression patterns for file matching
 */
export const FILE_PATTERNS = {
  /** Day Planner log files */
  DAY_PLANNER: '^DayPlanner-(\\d{8}).*\\.md$',
  /** Weekly report files */
  WEEKLY_REPORT: '^(\\d{8})\\.md$',
  /** Monthly summary files */
  MONTHLY_SUMMARY: '^(\\d{6})\\.md$',
};

/**
 * Date format patterns
 */
export const DATE_FORMATS = {
  /** YYYYMMDD format */
  YYYYMMDD: /^(\d{4})(\d{2})(\d{2})$/,
  /** YYYYMM format */
  YYYYMM: /^(\d{4})(\d{2})$/,
};

/**
 * Plugin command IDs
 */
export const COMMANDS = {
  RUN: 'planner-archiver:run',
  PREVIEW: 'planner-archiver:preview',
  UNDO: 'planner-archiver:undo',
  SETTINGS: 'planner-archiver:settings',
  HISTORY: 'planner-archiver:history',
};

/**
 * Plugin icon
 */
export const PLUGIN_ICON = 'archive';

/**
 * Plugin display name
 */
export const PLUGIN_NAME = 'Planner Archiver';

/**
 * History file path (relative to plugin data folder)
 */
export const HISTORY_FILE = 'history.json';
