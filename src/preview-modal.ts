/**
 * Preview Modal
 * Displays archive preview before execution
 */

import { App, Modal, Setting } from 'obsidian';
import { ArchivePreview } from './types';
import { formatDate } from './utils';

export class PreviewModal extends Modal {
  private preview: ArchivePreview;
  private onConfirm: () => Promise<void>;
  private onCancel: () => void;

  constructor(
    app: App, 
    preview: ArchivePreview, 
    onConfirm: () => Promise<void>,
    onCancel?: () => void
  ) {
    super(app);
    this.preview = preview;
    this.onConfirm = onConfirm;
    this.onCancel = onCancel || (() => {});
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    
    contentEl.createEl('h2', { text: '📦 归档预览 (Archive Preview)' });
    
    // Summary
    const summary = contentEl.createDiv({ cls: 'archive-preview-summary' });
    summary.createEl('p', { 
      text: `配置: ${this.preview.configName}` 
    });
    summary.createEl('p', { 
      text: `将移动 ${this.preview.totalFiles} 个文件 (${this.preview.totalFiles} files will be moved)` 
    });
    
    // Directories to create
    if (this.preview.directoriesToCreate.length > 0) {
      const dirsSection = contentEl.createDiv({ cls: 'archive-preview-dirs' });
      dirsSection.createEl('h3', { text: '📁 将创建目录 (Directories to create):' });
      const dirsList = dirsSection.createEl('ul');
      for (const dir of this.preview.directoriesToCreate) {
        dirsList.createEl('li', { text: dir });
      }
    }
    
    // Files to move
    if (this.preview.filesToMove.length > 0) {
      const filesSection = contentEl.createDiv({ cls: 'archive-preview-files' });
      filesSection.createEl('h3', { text: '📄 将移动文件 (Files to move):' });
      
      const filesContainer = filesSection.createDiv({ cls: 'archive-preview-files-list' });
      filesContainer.style.maxHeight = '300px';
      filesContainer.style.overflowY = 'auto';
      filesContainer.style.border = '1px solid var(--background-modifier-border)';
      filesContainer.style.borderRadius = '4px';
      filesContainer.style.padding = '8px';
      
      const table = filesContainer.createEl('table', { cls: 'archive-preview-table' });
      table.style.width = '100%';
      table.style.fontSize = '12px';
      
      // Header
      const header = table.createEl('tr');
      header.createEl('th', { text: '文件 (File)' });
      header.createEl('th', { text: '日期 (Date)' });
      header.createEl('th', { text: '天数 (Days)' });
      header.createEl('th', { text: '目标 (Target)' });
      
      // Rows
      for (const item of this.preview.filesToMove) {
        const row = table.createEl('tr');
        row.createEl('td', { text: item.sourcePath.split('/').pop() || '' });
        row.createEl('td', { text: formatDate(item.fileDate) });
        row.createEl('td', { text: String(item.daysSince) });
        row.createEl('td', { text: item.targetPath.substring(0, 50) + '...' });
      }
    }
    
    // Buttons
    const buttonContainer = contentEl.createDiv({ cls: 'archive-preview-buttons' });
    buttonContainer.style.display = 'flex';
    buttonContainer.style.justifyContent = 'flex-end';
    buttonContainer.style.gap = '10px';
    buttonContainer.style.marginTop = '20px';
    
    const cancelBtn = buttonContainer.createEl('button', { text: '取消 (Cancel)' });
    cancelBtn.addEventListener('click', () => {
      this.onCancel();
      this.close();
    });
    
    const confirmBtn = buttonContainer.createEl('button', { 
      text: '执行归档 (Execute)',
      cls: 'mod-cta'
    });
    confirmBtn.addEventListener('click', async () => {
      confirmBtn.disabled = true;
      confirmBtn.textContent = '执行中... (Executing...)';
      await this.onConfirm();
      this.close();
    });
  }

  onClose() {
    const { contentEl } = this;
    contentEl.empty();
  }
}
