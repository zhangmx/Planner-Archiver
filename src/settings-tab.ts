/**
 * Settings Tab
 * Plugin settings UI
 */

import { App, Notice, PluginSettingTab, Setting, TextComponent } from 'obsidian';
import type PlannerArchiverPlugin from './main';
import { ArchiveConfig, PluginSettings, RetentionPolicyType } from './types';
import { generateConfigId } from './utils';

export class SettingsTab extends PluginSettingTab {
  plugin: PlannerArchiverPlugin;

  constructor(app: App, plugin: PlannerArchiverPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('h1', { text: 'Planner Archiver 设置' });

    // Archive Configurations Section
    containerEl.createEl('h2', { text: '📁 归档配置 (Archive Configurations)' });

    const configsContainer = containerEl.createDiv({ cls: 'archive-configs-container' });

    // Render existing configs
    for (const config of this.plugin.settings.configs) {
      this.renderConfigCard(configsContainer, config);
    }

    // Add new config button
    new Setting(containerEl)
      .setName('添加新配置 (Add New Configuration)')
      .setDesc('创建新的归档规则')
      .addButton(button => {
        button
          .setButtonText('+ 添加')
          .setCta()
          .onClick(async () => {
            const newConfig: ArchiveConfig = {
              id: generateConfigId(),
              name: '新配置 (New Config)',
              enabled: true,
              sourceDir: '',
              archiveDir: '',
              filePattern: '^.*\\.md$',
              retentionPolicy: {
                type: 'days',
                value: 30,
              },
              archiveLevels: [],
              excludeDirs: [],
              dryRun: false,
            };
            this.plugin.settings.configs.push(newConfig);
            await this.plugin.saveSettings();
            this.display();
          });
      });

    // General Settings Section
    containerEl.createEl('h2', { text: '⚙️ 通用设置 (General Settings)' });

    new Setting(containerEl)
      .setName('预览模式 (Preview Mode)')
      .setDesc('执行归档前显示预览确认')
      .addToggle(toggle => {
        toggle
          .setValue(this.plugin.settings.settings.showPreview)
          .onChange(async (value) => {
            this.plugin.settings.settings.showPreview = value;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName('操作历史保留数量 (History Limit)')
      .setDesc('保留的可撤销操作数量')
      .addSlider(slider => {
        slider
          .setLimits(1, 50, 1)
          .setValue(this.plugin.settings.settings.historyLimit)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.settings.historyLimit = value;
            await this.plugin.saveSettings();
            this.plugin.historyService.setHistoryLimit(value);
          });
      });

    new Setting(containerEl)
      .setName('自动归档 (Auto Archive)')
      .setDesc('启用自动归档功能')
      .addToggle(toggle => {
        toggle
          .setValue(this.plugin.settings.settings.autoArchive)
          .onChange(async (value) => {
            this.plugin.settings.settings.autoArchive = value;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName('自动归档频率 (Auto Archive Frequency)')
      .setDesc('自动归档的执行频率')
      .addDropdown(dropdown => {
        dropdown
          .addOption('startup', '启动时 (On Startup)')
          .addOption('daily', '每日 (Daily)')
          .addOption('weekly', '每周 (Weekly)')
          .setValue(this.plugin.settings.settings.autoArchiveFrequency)
          .onChange(async (value: string) => {
            this.plugin.settings.settings.autoArchiveFrequency = value as 'startup' | 'daily' | 'weekly';
            await this.plugin.saveSettings();
          });
      });

    // Actions Section
    containerEl.createEl('h2', { text: '🚀 操作 (Actions)' });

    new Setting(containerEl)
      .setName('立即归档 (Archive Now)')
      .setDesc('立即执行所有启用的归档配置')
      .addButton(button => {
        button
          .setButtonText('归档')
          .setCta()
          .onClick(async () => {
            await this.plugin.runArchive();
          });
      });

    new Setting(containerEl)
      .setName('查看历史 (View History)')
      .setDesc('查看归档操作历史和撤销')
      .addButton(button => {
        button
          .setButtonText('查看历史')
          .onClick(() => {
            this.plugin.showHistory();
          });
      });

    new Setting(containerEl)
      .setName('清除历史 (Clear History)')
      .setDesc('清除所有归档操作历史记录')
      .addButton(button => {
        button
          .setButtonText('清除')
          .setWarning()
          .onClick(async () => {
            await this.plugin.historyService.clearHistory();
            new Notice('历史记录已清除');
          });
      });
  }

  private renderConfigCard(container: HTMLElement, config: ArchiveConfig): void {
    const card = container.createDiv({ cls: 'archive-config-card' });
    card.style.border = '1px solid var(--background-modifier-border)';
    card.style.borderRadius = '8px';
    card.style.padding = '15px';
    card.style.marginBottom = '15px';

    // Header with enable toggle and delete button
    const header = card.createDiv({ cls: 'config-header' });
    header.style.display = 'flex';
    header.style.justifyContent = 'space-between';
    header.style.alignItems = 'center';
    header.style.marginBottom = '10px';

    const titleContainer = header.createDiv();
    titleContainer.style.display = 'flex';
    titleContainer.style.alignItems = 'center';
    titleContainer.style.gap = '10px';

    // Enable toggle
    const toggle = titleContainer.createEl('input', { type: 'checkbox' });
    toggle.checked = config.enabled;
    toggle.addEventListener('change', async () => {
      config.enabled = toggle.checked;
      await this.plugin.saveSettings();
    });

    // Config name (editable)
    const nameInput = titleContainer.createEl('input', { 
      type: 'text',
      value: config.name 
    });
    nameInput.style.fontWeight = 'bold';
    nameInput.style.border = 'none';
    nameInput.style.background = 'transparent';
    nameInput.style.fontSize = '14px';
    nameInput.addEventListener('change', async () => {
      config.name = nameInput.value;
      await this.plugin.saveSettings();
    });

    // Delete button
    const deleteBtn = header.createEl('button', { text: '删除' });
    deleteBtn.style.color = 'var(--text-error)';
    deleteBtn.addEventListener('click', async () => {
      if (confirm('确定要删除此配置吗？')) {
        const index = this.plugin.settings.configs.findIndex(c => c.id === config.id);
        if (index !== -1) {
          this.plugin.settings.configs.splice(index, 1);
          await this.plugin.saveSettings();
          this.display();
        }
      }
    });

    // Config details
    const details = card.createDiv({ cls: 'config-details' });

    // Source Directory
    new Setting(details)
      .setName('源目录 (Source Directory)')
      .setDesc('要归档的文件所在目录')
      .addText(text => {
        text
          .setPlaceholder('Day Planners')
          .setValue(config.sourceDir)
          .onChange(async (value) => {
            config.sourceDir = value;
            await this.plugin.saveSettings();
          });
      });

    // Archive Directory
    new Setting(details)
      .setName('归档目录 (Archive Directory)')
      .setDesc('归档文件的目标目录')
      .addText(text => {
        text
          .setPlaceholder('Day Planners history/DayYears')
          .setValue(config.archiveDir)
          .onChange(async (value) => {
            config.archiveDir = value;
            await this.plugin.saveSettings();
          });
      });

    // File Pattern
    new Setting(details)
      .setName('文件匹配规则 (File Pattern)')
      .setDesc('用于匹配文件的正则表达式')
      .addText(text => {
        text
          .setPlaceholder('^DayPlanner-(\\d{8}).*\\.md$')
          .setValue(config.filePattern)
          .onChange(async (value) => {
            config.filePattern = value;
            await this.plugin.saveSettings();
          });
      });

    // Retention Policy Type
    new Setting(details)
      .setName('保留策略类型 (Retention Type)')
      .setDesc('如何确定哪些文件需要归档')
      .addDropdown(dropdown => {
        dropdown
          .addOption('days', '天数 (Days)')
          .addOption('months', '月份 (Months)')
          .addOption('quarter', '季度 (Quarter)')
          .addOption('count', '数量 (Count)')
          .addOption('date', '日期 (Date)')
          .setValue(config.retentionPolicy.type)
          .onChange(async (value: string) => {
            config.retentionPolicy.type = value as RetentionPolicyType;
            await this.plugin.saveSettings();
            this.display();
          });
      });

    // Retention Policy Value
    new Setting(details)
      .setName('保留策略值 (Retention Value)')
      .setDesc('保留的天数/月份/数量或日期')
      .addText(text => {
        text
          .setPlaceholder('30')
          .setValue(String(config.retentionPolicy.value))
          .onChange(async (value) => {
            if (config.retentionPolicy.type === 'date') {
              config.retentionPolicy.value = value;
            } else {
              config.retentionPolicy.value = parseInt(value) || 30;
            }
            await this.plugin.saveSettings();
          });
      });

    // Exclude Directories
    new Setting(details)
      .setName('排除目录 (Exclude Directories)')
      .setDesc('不进行归档的子目录，用逗号分隔')
      .addText(text => {
        text
          .setPlaceholder('SubPlan, TODO, History')
          .setValue(config.excludeDirs.join(', '))
          .onChange(async (value) => {
            config.excludeDirs = value.split(',').map(s => s.trim()).filter(Boolean);
            await this.plugin.saveSettings();
          });
      });

    // Dry Run
    new Setting(details)
      .setName('预览模式 (Dry Run)')
      .setDesc('启用后只预览不实际移动文件')
      .addToggle(toggle => {
        toggle
          .setValue(config.dryRun)
          .onChange(async (value) => {
            config.dryRun = value;
            await this.plugin.saveSettings();
          });
      });
  }
}
