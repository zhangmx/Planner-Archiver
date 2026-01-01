/**
 * History Modal
 * Displays operation history and allows undo
 */

import { App, Modal } from 'obsidian';
import { ArchiveOperation } from './types';
import { formatTimestamp } from './utils';

export class HistoryModal extends Modal {
  private operations: ArchiveOperation[];
  private onUndo: (operation: ArchiveOperation) => Promise<void>;

  constructor(
    app: App,
    operations: ArchiveOperation[],
    onUndo: (operation: ArchiveOperation) => Promise<void>
  ) {
    super(app);
    this.operations = operations;
    this.onUndo = onUndo;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();

    contentEl.createEl('h2', { text: '📋 归档历史 (Archive History)' });

    if (this.operations.length === 0) {
      contentEl.createEl('p', { 
        text: '暂无归档历史记录 (No archive history)' 
      });
      return;
    }

    const container = contentEl.createDiv({ cls: 'archive-history-container' });
    container.style.maxHeight = '400px';
    container.style.overflowY = 'auto';

    for (const operation of this.operations) {
      const opCard = container.createDiv({ cls: 'archive-history-card' });
      opCard.style.border = '1px solid var(--background-modifier-border)';
      opCard.style.borderRadius = '6px';
      opCard.style.padding = '12px';
      opCard.style.marginBottom = '10px';

      // Header
      const header = opCard.createDiv({ cls: 'archive-history-header' });
      header.style.display = 'flex';
      header.style.justifyContent = 'space-between';
      header.style.alignItems = 'center';
      header.style.marginBottom = '8px';

      const title = header.createEl('strong', { 
        text: operation.configName 
      });

      const undoBtn = header.createEl('button', { 
        text: '撤销 (Undo)',
        cls: 'mod-warning'
      });
      undoBtn.style.fontSize = '12px';
      undoBtn.addEventListener('click', async () => {
        undoBtn.disabled = true;
        undoBtn.textContent = '撤销中...';
        await this.onUndo(operation);
        this.close();
      });

      // Details
      const details = opCard.createDiv({ cls: 'archive-history-details' });
      details.style.fontSize = '12px';
      details.style.color = 'var(--text-muted)';

      details.createEl('div', { 
        text: `时间 (Time): ${formatTimestamp(operation.timestamp)}` 
      });
      details.createEl('div', { 
        text: `文件数 (Files): ${operation.operations.length}` 
      });
      details.createEl('div', { 
        text: `操作ID: ${operation.id}` 
      });

      // File list (collapsible)
      const filesToggle = opCard.createEl('details');
      filesToggle.style.marginTop = '8px';
      
      const summary = filesToggle.createEl('summary', { 
        text: '查看文件列表 (View files)' 
      });
      summary.style.cursor = 'pointer';
      summary.style.fontSize = '12px';

      const filesList = filesToggle.createEl('ul');
      filesList.style.fontSize = '11px';
      filesList.style.maxHeight = '150px';
      filesList.style.overflowY = 'auto';

      for (const op of operation.operations.slice(0, 20)) {
        const li = filesList.createEl('li');
        li.textContent = `${op.from.split('/').pop()} → ${op.to}`;
      }

      if (operation.operations.length > 20) {
        filesList.createEl('li', { 
          text: `... 还有 ${operation.operations.length - 20} 个文件` 
        });
      }
    }

    // Close button
    const buttonContainer = contentEl.createDiv();
    buttonContainer.style.display = 'flex';
    buttonContainer.style.justifyContent = 'flex-end';
    buttonContainer.style.marginTop = '15px';

    const closeBtn = buttonContainer.createEl('button', { text: '关闭 (Close)' });
    closeBtn.addEventListener('click', () => this.close());
  }

  onClose() {
    const { contentEl } = this;
    contentEl.empty();
  }
}
