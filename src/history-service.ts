/**
 * History Service
 * Manages operation history for undo functionality
 */

import { Plugin } from 'obsidian';
import { ArchiveOperation, OperationHistory } from './types';
import { HISTORY_FILE } from './constants';

/**
 * History Service class
 * Handles saving and loading of operation history
 */
export class HistoryService {
  private plugin: Plugin;
  private history: OperationHistory;
  private historyLimit: number;

  constructor(plugin: Plugin, historyLimit: number = 10) {
    this.plugin = plugin;
    this.history = { operations: [] };
    this.historyLimit = historyLimit;
  }

  /**
   * Load history from storage
   */
  async load(): Promise<void> {
    try {
      const data = await this.plugin.loadData();
      if (data?.history) {
        this.history = data.history;
      }
    } catch {
      this.history = { operations: [] };
    }
  }

  /**
   * Save history to storage
   */
  async save(): Promise<void> {
    try {
      const data = await this.plugin.loadData() || {};
      data.history = this.history;
      await this.plugin.saveData(data);
    } catch (error) {
      console.error('Failed to save history:', error);
    }
  }

  /**
   * Add an operation to history
   * @param operation - Operation to add
   */
  async addOperation(operation: ArchiveOperation): Promise<void> {
    this.history.operations.unshift(operation);
    
    // Trim to limit
    if (this.history.operations.length > this.historyLimit) {
      this.history.operations = this.history.operations.slice(0, this.historyLimit);
    }
    
    await this.save();
  }

  /**
   * Get the most recent operation
   * @returns Most recent operation or null
   */
  getLastOperation(): ArchiveOperation | null {
    return this.history.operations[0] || null;
  }

  /**
   * Get all operations
   * @returns All operations
   */
  getAllOperations(): ArchiveOperation[] {
    return [...this.history.operations];
  }

  /**
   * Get an operation by ID
   * @param id - Operation ID
   * @returns Operation or null
   */
  getOperationById(id: string): ArchiveOperation | null {
    return this.history.operations.find(op => op.id === id) || null;
  }

  /**
   * Remove an operation from history
   * @param id - Operation ID to remove
   */
  async removeOperation(id: string): Promise<void> {
    this.history.operations = this.history.operations.filter(op => op.id !== id);
    await this.save();
  }

  /**
   * Clear all history
   */
  async clearHistory(): Promise<void> {
    this.history = { operations: [] };
    await this.save();
  }

  /**
   * Set the history limit
   * @param limit - New limit
   */
  setHistoryLimit(limit: number): void {
    this.historyLimit = limit;
    if (this.history.operations.length > limit) {
      this.history.operations = this.history.operations.slice(0, limit);
    }
  }

  /**
   * Get operation count
   * @returns Number of operations in history
   */
  getOperationCount(): number {
    return this.history.operations.length;
  }
}
