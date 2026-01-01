/**
 * Unit tests for History Service
 */

import { HistoryService } from '../../src/history-service';
import { ArchiveOperation } from '../../src/types';

const createMockPlugin = () => {
  let data: any = {};
  return {
    loadData: jest.fn(() => Promise.resolve(data)),
    saveData: jest.fn((newData: any) => {
      data = newData;
      return Promise.resolve();
    }),
    _getData: () => data,
    _setData: (newData: any) => { data = newData; },
    _clearData: () => { data = {}; },
  };
};

describe('HistoryService', () => {
  let mockPlugin: ReturnType<typeof createMockPlugin>;
  let service: HistoryService;

  beforeEach(() => {
    mockPlugin = createMockPlugin();
    service = new HistoryService(mockPlugin as any, 10);
  });

  afterEach(() => {
    mockPlugin._clearData();
    jest.clearAllMocks();
  });

  describe('load', () => {
    it('should load history from storage', async () => {
      const testHistory = {
        operations: [
          { id: 'op1', timestamp: '2025-01-01T00:00:00Z', configId: 'config1', configName: 'Test', operations: [] },
        ],
      };
      mockPlugin._setData({ history: testHistory });

      await service.load();

      expect(service.getAllOperations()).toHaveLength(1);
      expect(service.getAllOperations()[0].id).toBe('op1');
    });

    it('should initialize empty history if no data', async () => {
      await service.load();

      expect(service.getAllOperations()).toHaveLength(0);
    });
  });

  describe('addOperation', () => {
    it('should add operation to history', async () => {
      const operation: ArchiveOperation = {
        id: 'op1',
        timestamp: new Date().toISOString(),
        configId: 'config1',
        configName: 'Test',
        operations: [{ from: 'a.md', to: 'b.md' }],
      };

      await service.addOperation(operation);

      expect(service.getOperationCount()).toBe(1);
      expect(service.getLastOperation()?.id).toBe('op1');
    });

    it('should add new operations at the beginning', async () => {
      const op1: ArchiveOperation = {
        id: 'op1',
        timestamp: '2025-01-01T00:00:00Z',
        configId: 'config1',
        configName: 'Test',
        operations: [],
      };
      const op2: ArchiveOperation = {
        id: 'op2',
        timestamp: '2025-01-02T00:00:00Z',
        configId: 'config1',
        configName: 'Test',
        operations: [],
      };

      await service.addOperation(op1);
      await service.addOperation(op2);

      expect(service.getLastOperation()?.id).toBe('op2');
    });

    it('should trim history to limit', async () => {
      service.setHistoryLimit(3);

      for (let i = 0; i < 5; i++) {
        await service.addOperation({
          id: `op${i}`,
          timestamp: new Date().toISOString(),
          configId: 'config1',
          configName: 'Test',
          operations: [],
        });
      }

      expect(service.getOperationCount()).toBe(3);
      expect(service.getLastOperation()?.id).toBe('op4');
    });
  });

  describe('getLastOperation', () => {
    it('should return null when history is empty', () => {
      expect(service.getLastOperation()).toBeNull();
    });

    it('should return the most recent operation', async () => {
      await service.addOperation({
        id: 'op1',
        timestamp: new Date().toISOString(),
        configId: 'config1',
        configName: 'Test',
        operations: [],
      });

      expect(service.getLastOperation()?.id).toBe('op1');
    });
  });

  describe('getOperationById', () => {
    it('should return operation by ID', async () => {
      await service.addOperation({
        id: 'op1',
        timestamp: new Date().toISOString(),
        configId: 'config1',
        configName: 'Test',
        operations: [{ from: 'a.md', to: 'b.md' }],
      });

      const result = service.getOperationById('op1');

      expect(result?.id).toBe('op1');
    });

    it('should return null for non-existent ID', () => {
      expect(service.getOperationById('nonexistent')).toBeNull();
    });
  });

  describe('removeOperation', () => {
    it('should remove operation from history', async () => {
      await service.addOperation({
        id: 'op1',
        timestamp: new Date().toISOString(),
        configId: 'config1',
        configName: 'Test',
        operations: [],
      });
      await service.addOperation({
        id: 'op2',
        timestamp: new Date().toISOString(),
        configId: 'config1',
        configName: 'Test',
        operations: [],
      });

      await service.removeOperation('op1');

      expect(service.getOperationCount()).toBe(1);
      expect(service.getOperationById('op1')).toBeNull();
      expect(service.getOperationById('op2')).not.toBeNull();
    });
  });

  describe('clearHistory', () => {
    it('should clear all operations', async () => {
      await service.addOperation({
        id: 'op1',
        timestamp: new Date().toISOString(),
        configId: 'config1',
        configName: 'Test',
        operations: [],
      });

      await service.clearHistory();

      expect(service.getOperationCount()).toBe(0);
      expect(service.getAllOperations()).toEqual([]);
    });
  });

  describe('setHistoryLimit', () => {
    it('should update limit and trim existing history', async () => {
      for (let i = 0; i < 5; i++) {
        await service.addOperation({
          id: `op${i}`,
          timestamp: new Date().toISOString(),
          configId: 'config1',
          configName: 'Test',
          operations: [],
        });
      }

      expect(service.getOperationCount()).toBe(5);

      service.setHistoryLimit(2);

      expect(service.getOperationCount()).toBe(2);
    });
  });
});
