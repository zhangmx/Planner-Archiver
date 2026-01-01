/**
 * Planner Archiver - Main Plugin Entry
 * 
 * An Obsidian plugin for automatically archiving day planner logs
 * based on configurable retention policies.
 */

import { Notice, Plugin } from 'obsidian';
import { ArchiveService } from './archive-service';
import { HistoryService } from './history-service';
import { SettingsTab } from './settings-tab';
import { PreviewModal } from './preview-modal';
import { HistoryModal } from './history-modal';
import { 
  PluginData, 
  ArchiveConfig, 
  ArchiveOperation,
  ArchivePreview
} from './types';
import { 
  DEFAULT_PLUGIN_DATA, 
  PLUGIN_ICON, 
  PLUGIN_NAME,
  COMMANDS
} from './constants';
import { deepClone } from './utils';

export default class PlannerArchiverPlugin extends Plugin {
  settings!: PluginData;
  archiveService!: ArchiveService;
  historyService!: HistoryService;

  async onload() {
    // Load settings
    await this.loadSettings();

    // Initialize services
    this.archiveService = new ArchiveService(this.app.vault);
    this.historyService = new HistoryService(this, this.settings.settings.historyLimit);
    await this.historyService.load();

    // Add ribbon icon
    this.addRibbonIcon(PLUGIN_ICON, `${PLUGIN_NAME}: 一键归档`, async () => {
      await this.runArchive();
    });

    // Register commands
    this.addCommand({
      id: 'run',
      name: '归档日志 (Archive Logs)',
      callback: async () => {
        await this.runArchive();
      },
    });

    this.addCommand({
      id: 'preview',
      name: '预览归档 (Preview Archive)',
      callback: async () => {
        await this.showPreview();
      },
    });

    this.addCommand({
      id: 'undo',
      name: '撤销上次归档 (Undo Last Archive)',
      callback: async () => {
        await this.undoLastArchive();
      },
    });

    this.addCommand({
      id: 'history',
      name: '归档历史 (Archive History)',
      callback: () => {
        this.showHistory();
      },
    });

    this.addCommand({
      id: 'settings',
      name: '归档设置 (Archive Settings)',
      callback: () => {
        // @ts-ignore - access internal API
        this.app.setting.open();
        // @ts-ignore
        this.app.setting.openTabById(this.manifest.id);
      },
    });

    // Add settings tab
    this.addSettingTab(new SettingsTab(this.app, this));

    // Auto archive on startup if enabled
    if (this.settings.settings.autoArchive) {
      this.app.workspace.onLayoutReady(async () => {
        await this.checkAutoArchive();
      });
    }

    console.log(`${PLUGIN_NAME} loaded`);
  }

  onunload() {
    console.log(`${PLUGIN_NAME} unloaded`);
  }

  /**
   * Load plugin settings
   */
  async loadSettings() {
    const data = await this.loadData();
    this.settings = Object.assign({}, deepClone(DEFAULT_PLUGIN_DATA), data);
  }

  /**
   * Save plugin settings
   */
  async saveSettings() {
    await this.saveData(this.settings);
  }

  /**
   * Run archive for all enabled configurations
   */
  async runArchive() {
    const enabledConfigs = this.settings.configs.filter(c => c.enabled);
    
    if (enabledConfigs.length === 0) {
      new Notice('没有启用的归档配置 (No enabled archive configurations)');
      return;
    }

    // Generate previews for all configs
    const previews: ArchivePreview[] = [];
    for (const config of enabledConfigs) {
      const preview = await this.archiveService.generatePreview(config);
      if (preview.totalFiles > 0) {
        previews.push(preview);
      }
    }

    if (previews.length === 0) {
      new Notice('没有需要归档的文件 (No files to archive)');
      return;
    }

    // Calculate total
    const totalFiles = previews.reduce((sum, p) => sum + p.totalFiles, 0);

    // Show preview if enabled
    if (this.settings.settings.showPreview && previews.length > 0) {
      // For simplicity, show preview for the first config with files
      // In a full implementation, you might want to combine previews
      const modal = new PreviewModal(
        this.app,
        previews[0],
        async () => {
          await this.executeArchive(enabledConfigs);
        }
      );
      modal.open();
    } else {
      await this.executeArchive(enabledConfigs);
    }
  }

  /**
   * Execute archive for given configurations
   */
  private async executeArchive(configs: ArchiveConfig[]) {
    let totalMoved = 0;
    let totalDirs = 0;

    for (const config of configs) {
      const result = await this.archiveService.executeArchive(config);
      
      if (result.success) {
        totalMoved += result.movedCount;
        totalDirs += result.createdDirs;
        
        if (result.operation) {
          await this.historyService.addOperation(result.operation);
        }
      } else {
        new Notice(`归档失败: ${result.error}`);
      }
    }

    if (totalMoved > 0) {
      new Notice(`归档完成: 移动了 ${totalMoved} 个文件 (Archived ${totalMoved} files)`);
    } else {
      new Notice('没有文件被移动 (No files moved)');
    }
  }

  /**
   * Show archive preview without executing
   */
  async showPreview() {
    const enabledConfigs = this.settings.configs.filter(c => c.enabled);
    
    if (enabledConfigs.length === 0) {
      new Notice('没有启用的归档配置');
      return;
    }

    for (const config of enabledConfigs) {
      const preview = await this.archiveService.generatePreview(config);
      if (preview.totalFiles > 0) {
        const modal = new PreviewModal(
          this.app,
          preview,
          async () => {
            await this.executeArchive([config]);
          }
        );
        modal.open();
        return; // Show one at a time
      }
    }

    new Notice('没有需要归档的文件');
  }

  /**
   * Undo the last archive operation
   */
  async undoLastArchive() {
    const lastOp = this.historyService.getLastOperation();
    
    if (!lastOp) {
      new Notice('没有可撤销的操作 (No operation to undo)');
      return;
    }

    const result = await this.archiveService.undoOperation(lastOp);
    
    if (result.success) {
      await this.historyService.removeOperation(lastOp.id);
      new Notice(`撤销完成: 恢复了 ${result.movedCount} 个文件 (Restored ${result.movedCount} files)`);
    } else {
      new Notice(`撤销失败: ${result.error}`);
    }
  }

  /**
   * Show history modal
   */
  showHistory() {
    const operations = this.historyService.getAllOperations();
    const modal = new HistoryModal(
      this.app,
      operations,
      async (operation: ArchiveOperation) => {
        const result = await this.archiveService.undoOperation(operation);
        if (result.success) {
          await this.historyService.removeOperation(operation.id);
          new Notice(`撤销完成: 恢复了 ${result.movedCount} 个文件`);
        } else {
          new Notice(`撤销失败: ${result.error}`);
        }
      }
    );
    modal.open();
  }

  /**
   * Check and run auto archive if needed
   */
  private async checkAutoArchive() {
    if (!this.settings.settings.autoArchive) {
      return;
    }

    const now = new Date();
    const lastArchive = this.settings.settings.lastAutoArchive 
      ? new Date(this.settings.settings.lastAutoArchive)
      : null;

    let shouldRun = false;

    switch (this.settings.settings.autoArchiveFrequency) {
      case 'startup':
        shouldRun = true;
        break;
      case 'daily':
        if (!lastArchive || now.getTime() - lastArchive.getTime() >= 24 * 60 * 60 * 1000) {
          shouldRun = true;
        }
        break;
      case 'weekly':
        if (!lastArchive || now.getTime() - lastArchive.getTime() >= 7 * 24 * 60 * 60 * 1000) {
          shouldRun = true;
        }
        break;
    }

    if (shouldRun) {
      // Run quietly without preview
      const enabledConfigs = this.settings.configs.filter(c => c.enabled);
      let totalMoved = 0;

      for (const config of enabledConfigs) {
        const result = await this.archiveService.executeArchive(config);
        if (result.success) {
          totalMoved += result.movedCount;
          if (result.operation) {
            await this.historyService.addOperation(result.operation);
          }
        }
      }

      if (totalMoved > 0) {
        new Notice(`自动归档完成: 移动了 ${totalMoved} 个文件`);
      }

      this.settings.settings.lastAutoArchive = now.toISOString();
      await this.saveSettings();
    }
  }
}
