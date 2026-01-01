/**
 * Unit tests for utility functions
 */

import {
  extractDateFromFilename,
  daysBetween,
  getQuarter,
  getMonthRange,
  formatArchivePath,
  isInDifferentQuarter,
  isInDifferentYear,
  normalizePath,
  joinPath,
  getParentDir,
  getFilename,
  isPathInDirectory,
  formatDate,
  generateOperationId,
  generateConfigId,
} from '../../src/utils';

describe('Utils', () => {
  describe('extractDateFromFilename', () => {
    it('should extract date from DayPlanner filename', () => {
      const pattern = '^DayPlanner-(\\d{8}).*\\.md$';
      const date = extractDateFromFilename('DayPlanner-20251225.md', pattern);
      
      expect(date).not.toBeNull();
      expect(date?.getFullYear()).toBe(2025);
      expect(date?.getMonth()).toBe(11); // December (0-indexed)
      expect(date?.getDate()).toBe(25);
    });

    it('should extract date from filename with suffix', () => {
      const pattern = '^DayPlanner-(\\d{8}).*\\.md$';
      const date = extractDateFromFilename('DayPlanner-20251031【production_test】.md', pattern);
      
      expect(date).not.toBeNull();
      expect(date?.getFullYear()).toBe(2025);
      expect(date?.getMonth()).toBe(9); // October
      expect(date?.getDate()).toBe(31);
    });

    it('should return null for non-matching filename', () => {
      const pattern = '^DayPlanner-(\\d{8}).*\\.md$';
      const date = extractDateFromFilename('SomeOtherFile.md', pattern);
      
      expect(date).toBeNull();
    });

    it('should return null for invalid pattern', () => {
      const pattern = '[invalid';
      const date = extractDateFromFilename('DayPlanner-20251225.md', pattern);
      
      expect(date).toBeNull();
    });
  });

  describe('daysBetween', () => {
    it('should calculate days between two dates', () => {
      const date1 = new Date(2025, 0, 1);
      const date2 = new Date(2025, 0, 31);
      
      expect(daysBetween(date1, date2)).toBe(30);
    });

    it('should return 0 for same date', () => {
      const date = new Date(2025, 0, 1);
      
      expect(daysBetween(date, date)).toBe(0);
    });

    it('should handle dates across years', () => {
      const date1 = new Date(2024, 11, 31);
      const date2 = new Date(2025, 0, 1);
      
      expect(daysBetween(date1, date2)).toBe(1);
    });
  });

  describe('getQuarter', () => {
    it('should return correct quarter for months', () => {
      expect(getQuarter(0)).toBe(1);  // January
      expect(getQuarter(2)).toBe(1);  // March
      expect(getQuarter(3)).toBe(2);  // April
      expect(getQuarter(5)).toBe(2);  // June
      expect(getQuarter(6)).toBe(3);  // July
      expect(getQuarter(8)).toBe(3);  // September
      expect(getQuarter(9)).toBe(4);  // October
      expect(getQuarter(11)).toBe(4); // December
    });

    it('should handle non-zero-indexed months', () => {
      expect(getQuarter(1, false)).toBe(1);
      expect(getQuarter(4, false)).toBe(2);
      expect(getQuarter(7, false)).toBe(3);
      expect(getQuarter(12, false)).toBe(4);
    });
  });

  describe('getMonthRange', () => {
    it('should return quarterly range', () => {
      expect(getMonthRange(1, 'quarterly')).toBe('01-03');
      expect(getMonthRange(4, 'quarterly')).toBe('04-06');
      expect(getMonthRange(7, 'quarterly')).toBe('07-09');
      expect(getMonthRange(10, 'quarterly')).toBe('10-12');
    });

    it('should return bimonthly range', () => {
      expect(getMonthRange(1, 'bimonthly')).toBe('01-02');
      expect(getMonthRange(2, 'bimonthly')).toBe('01-02');
      expect(getMonthRange(3, 'bimonthly')).toBe('03-04');
      expect(getMonthRange(12, 'bimonthly')).toBe('11-12');
    });
  });

  describe('formatArchivePath', () => {
    it('should format path with year placeholder', () => {
      const date = new Date(2025, 0, 15);
      expect(formatArchivePath('{YYYY}', date)).toBe('2025');
    });

    it('should format path with month placeholder', () => {
      const date = new Date(2025, 0, 15);
      expect(formatArchivePath('{YYYY}/{MM}', date)).toBe('2025/01');
    });

    it('should format path with quarter placeholder', () => {
      const date = new Date(2025, 9, 15); // October
      expect(formatArchivePath('{YYYY}Q{Q}', date)).toBe('2025Q4');
    });

    it('should format path with month range placeholder', () => {
      const date = new Date(2025, 9, 15); // October
      expect(formatArchivePath('{YYYY}-{MM_RANGE}', date)).toBe('2025-10-12');
    });

    it('should format complex path pattern', () => {
      const date = new Date(2025, 6, 15); // July
      expect(formatArchivePath('history/{YYYY}-{MM_RANGE}', date)).toBe('history/2025-07-09');
    });
  });

  describe('isInDifferentQuarter', () => {
    it('should return true for dates in different quarters', () => {
      const date1 = new Date(2025, 0, 15); // Q1
      const date2 = new Date(2025, 3, 15); // Q2
      
      expect(isInDifferentQuarter(date1, date2)).toBe(true);
    });

    it('should return false for dates in same quarter', () => {
      const date1 = new Date(2025, 0, 15); // Q1
      const date2 = new Date(2025, 1, 15); // Q1
      
      expect(isInDifferentQuarter(date1, date2)).toBe(false);
    });

    it('should return true for dates in different years', () => {
      const date1 = new Date(2024, 9, 15);
      const date2 = new Date(2025, 9, 15);
      
      expect(isInDifferentQuarter(date1, date2)).toBe(true);
    });
  });

  describe('isInDifferentYear', () => {
    it('should return true for dates in different years', () => {
      const date1 = new Date(2024, 11, 31);
      const date2 = new Date(2025, 0, 1);
      
      expect(isInDifferentYear(date1, date2)).toBe(true);
    });

    it('should return false for dates in same year', () => {
      const date1 = new Date(2025, 0, 1);
      const date2 = new Date(2025, 11, 31);
      
      expect(isInDifferentYear(date1, date2)).toBe(false);
    });
  });

  describe('normalizePath', () => {
    it('should normalize backslashes', () => {
      expect(normalizePath('path\\to\\file')).toBe('path/to/file');
    });

    it('should remove leading slash', () => {
      expect(normalizePath('/path/to/file')).toBe('path/to/file');
    });

    it('should remove trailing slash', () => {
      expect(normalizePath('path/to/file/')).toBe('path/to/file');
    });

    it('should collapse multiple slashes', () => {
      expect(normalizePath('path//to///file')).toBe('path/to/file');
    });
  });

  describe('joinPath', () => {
    it('should join path segments', () => {
      expect(joinPath('path', 'to', 'file')).toBe('path/to/file');
    });

    it('should filter empty segments', () => {
      expect(joinPath('path', '', 'file')).toBe('path/file');
    });

    it('should normalize result', () => {
      expect(joinPath('/path/', '/to/', '/file/')).toBe('path/to/file');
    });
  });

  describe('getParentDir', () => {
    it('should return parent directory', () => {
      expect(getParentDir('path/to/file.md')).toBe('path/to');
    });

    it('should return empty for root file', () => {
      expect(getParentDir('file.md')).toBe('');
    });
  });

  describe('getFilename', () => {
    it('should return filename from path', () => {
      expect(getFilename('path/to/file.md')).toBe('file.md');
    });

    it('should return same string if no directory', () => {
      expect(getFilename('file.md')).toBe('file.md');
    });
  });

  describe('isPathInDirectory', () => {
    it('should return true for path in directory', () => {
      expect(isPathInDirectory('dir/subdir/file.md', 'dir')).toBe(true);
    });

    it('should return false for path outside directory', () => {
      expect(isPathInDirectory('other/file.md', 'dir')).toBe(false);
    });

    it('should return true for exact match', () => {
      expect(isPathInDirectory('dir', 'dir')).toBe(true);
    });
  });

  describe('formatDate', () => {
    it('should format date as YYYY-MM-DD', () => {
      const date = new Date(Date.UTC(2025, 11, 25));
      expect(formatDate(date)).toBe('2025-12-25');
    });
  });

  describe('generateOperationId', () => {
    it('should generate unique IDs', () => {
      const id1 = generateOperationId();
      const id2 = generateOperationId();
      
      expect(id1).not.toBe(id2);
      expect(id1).toMatch(/^op_\d+_[a-z0-9]+$/);
    });
  });

  describe('generateConfigId', () => {
    it('should generate unique config IDs', () => {
      const id1 = generateConfigId();
      const id2 = generateConfigId();
      
      expect(id1).not.toBe(id2);
      expect(id1).toMatch(/^config_\d+_[a-z0-9]+$/);
    });
  });
});
