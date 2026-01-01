/**
 * Utility functions for the Planner Archiver plugin
 */

import { DATE_FORMATS } from './constants';

/**
 * Extract date from a filename using the given pattern
 * @param filename - The filename to extract date from
 * @param pattern - Regular expression pattern with a capture group for the date
 * @returns Extracted date or null if not matched
 */
export function extractDateFromFilename(filename: string, pattern: string): Date | null {
  try {
    const regex = new RegExp(pattern);
    const match = filename.match(regex);
    
    if (!match || !match[1]) {
      return null;
    }
    
    const dateStr = match[1];
    
    // Try YYYYMMDD format
    if (DATE_FORMATS.YYYYMMDD.test(dateStr)) {
      const [, year, month, day] = dateStr.match(DATE_FORMATS.YYYYMMDD)!;
      return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    }
    
    // Try YYYYMM format
    if (DATE_FORMATS.YYYYMM.test(dateStr)) {
      const [, year, month] = dateStr.match(DATE_FORMATS.YYYYMM)!;
      return new Date(parseInt(year), parseInt(month) - 1, 1);
    }
    
    return null;
  } catch {
    return null;
  }
}

/**
 * Calculate the number of days between two dates
 * @param date1 - First date
 * @param date2 - Second date
 * @returns Number of days difference
 */
export function daysBetween(date1: Date, date2: Date): number {
  const oneDay = 24 * 60 * 60 * 1000;
  return Math.floor(Math.abs(date2.getTime() - date1.getTime()) / oneDay);
}

/**
 * Get the quarter number for a given month (1-4)
 * @param month - Month number (0-11 or 1-12)
 * @param zeroIndexed - Whether the month is zero-indexed (default: true)
 * @returns Quarter number (1-4)
 */
export function getQuarter(month: number, zeroIndexed = true): number {
  const adjustedMonth = zeroIndexed ? month + 1 : month;
  return Math.ceil(adjustedMonth / 3);
}

/**
 * Get the month range string for a given month
 * Format: "MM-MM" representing the bi-monthly or quarterly range
 * @param month - Month number (1-12)
 * @param rangeType - 'bimonthly' for 2-month range, 'quarterly' for 3-month range
 * @returns Month range string (e.g., "01-02", "10-12")
 */
export function getMonthRange(month: number, rangeType: 'bimonthly' | 'quarterly' = 'quarterly'): string {
  if (rangeType === 'bimonthly') {
    const startMonth = month % 2 === 0 ? month - 1 : month;
    const endMonth = startMonth + 1;
    return `${String(startMonth).padStart(2, '0')}-${String(endMonth).padStart(2, '0')}`;
  } else {
    const quarter = getQuarter(month, false);
    const startMonth = (quarter - 1) * 3 + 1;
    const endMonth = quarter * 3;
    return `${String(startMonth).padStart(2, '0')}-${String(endMonth).padStart(2, '0')}`;
  }
}

/**
 * Format archive directory path using placeholders
 * @param pattern - Directory pattern with placeholders
 * @param date - Date to use for formatting
 * @returns Formatted directory path
 */
export function formatArchivePath(pattern: string, date: Date): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const quarter = getQuarter(month, false);
  const monthRange = getMonthRange(month, 'quarterly');
  
  return pattern
    .replace('{YYYY}', String(year))
    .replace('{MM}', String(month).padStart(2, '0'))
    .replace('{Q}', String(quarter))
    .replace('{MM_RANGE}', monthRange);
}

/**
 * Check if two dates are in different quarters
 * @param date1 - First date
 * @param date2 - Second date
 * @returns True if dates are in different quarters
 */
export function isInDifferentQuarter(date1: Date, date2: Date): boolean {
  if (date1.getFullYear() !== date2.getFullYear()) {
    return true;
  }
  return getQuarter(date1.getMonth()) !== getQuarter(date2.getMonth());
}

/**
 * Check if two dates are in different years
 * @param date1 - First date
 * @param date2 - Second date
 * @returns True if dates are in different years
 */
export function isInDifferentYear(date1: Date, date2: Date): boolean {
  return date1.getFullYear() !== date2.getFullYear();
}

/**
 * Generate a unique operation ID
 * @returns Unique ID string
 */
export function generateOperationId(): string {
  const now = new Date();
  const timestamp = now.toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
  const random = Math.random().toString(36).substring(2, 8);
  return `op_${timestamp}_${random}`;
}

/**
 * Normalize a file path by removing leading/trailing slashes and normalizing separators
 * @param path - Path to normalize
 * @returns Normalized path
 */
export function normalizePath(path: string): string {
  return path
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .replace(/^\//, '')
    .replace(/\/$/, '');
}

/**
 * Join path segments
 * @param segments - Path segments to join
 * @returns Joined path
 */
export function joinPath(...segments: string[]): string {
  return normalizePath(segments.filter(Boolean).join('/'));
}

/**
 * Get the parent directory of a path
 * @param path - File or directory path
 * @returns Parent directory path
 */
export function getParentDir(path: string): string {
  const normalized = normalizePath(path);
  const lastSlash = normalized.lastIndexOf('/');
  if (lastSlash === -1) {
    return '';
  }
  return normalized.substring(0, lastSlash);
}

/**
 * Get the filename from a path
 * @param path - File path
 * @returns Filename
 */
export function getFilename(path: string): string {
  const normalized = normalizePath(path);
  const lastSlash = normalized.lastIndexOf('/');
  if (lastSlash === -1) {
    return normalized;
  }
  return normalized.substring(lastSlash + 1);
}

/**
 * Check if a path is within a directory
 * @param path - Path to check
 * @param dir - Directory path
 * @returns True if path is within the directory
 */
export function isPathInDirectory(path: string, dir: string): boolean {
  const normalizedPath = normalizePath(path);
  const normalizedDir = normalizePath(dir);
  return normalizedPath.startsWith(normalizedDir + '/') || normalizedPath === normalizedDir;
}

/**
 * Format date for display
 * @param date - Date to format
 * @returns Formatted date string
 */
export function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

/**
 * Format timestamp for display
 * @param timestamp - ISO timestamp string
 * @returns Formatted timestamp string
 */
export function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  return date.toLocaleString();
}

/**
 * Deep clone an object
 * @param obj - Object to clone
 * @returns Cloned object
 */
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Generate a unique config ID
 * @returns Unique config ID
 */
export function generateConfigId(): string {
  return `config_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
}
