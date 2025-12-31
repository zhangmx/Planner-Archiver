# Obsidian 日志归档插件 - 需求分析文档

> 项目代号：**Planner Archiver**  
> 版本：v0.1（需求整理阶段）  
> 更新日期：2026-01-01

---

## 一、项目背景与初衷

### 1.1 问题描述

在使用 Obsidian 配合 Day Planner 插件进行每日日志记录时，随着时间推移会产生以下问题：

1. **文件堆积**：某个目录下的日志文件数量持续增长（如一年可产生 200+ 工作日日志）
2. **导航困难**：文件导航区域内容过多，难以快速定位
3. **缺乏层级**：没有按时间维度（季度/月份/年份）进行有效归类
4. **手动整理繁琐**：需要定期手动创建目录、移动文件

### 1.2 核心需求

设计一个 Obsidian 插件，能够：
- 自动识别日志文件的命名规律
- 根据预设规则将"过期"日志归档到历史目录
- 保持当前目录的"轻量化"，只显示近期内容
- 支持一键操作和撤销功能

---

## 二、现有目录结构分析

### 2.1 Day Planners（工作目录）

当前结构：
```
Day Planners/
├── DayPlanner-20251201.md      # 日志文件命名规则：DayPlanner-YYYYMMDD.md
├── DayPlanner-20251202.md
├── ...
├── DayPlanner-20260101.md
├── History/                     # 历史子目录（用途待定）
├── SubPlan/                     # 子计划目录（非日志，保留）
│   ├── 2025年工作计划.md
│   ├── 2025年终总结.md
│   └── ...
└── TODO/                        # 待办事项目录（非日志，保留）
    ├── TODO.md
    └── ...
```

**文件命名规律**：
- 格式：`DayPlanner-YYYYMMDD.md`
- 可能带后缀标记：`DayPlanner-20251031【production_test】.md`
- 正则匹配：`^DayPlanner-(\d{8}).*\.md$`

### 2.2 Day Planners history（归档目录）

#### 2.2.1 DayYears（年度日志归档）

```
Day Planners history/
└── DayYears/
    ├── readme.md
    ├── 2025-10-12/              # 当前活跃的归档目录（表示2025年10-12月）
    │   ├── DayPlanner-20251009.md
    │   ├── DayPlanner-20251010.md
    │   └── ...
    ├── general/                 # 通用/非日期相关文件
    │   ├── 2024年度工作总结PPT.md
    │   └── ...
    └── history/                 # 深度归档
        ├── 2024.md              # 年度汇总文件
        ├── 2022/                # 按年归档（更早的年份）
        ├── 2023-01-02/          # 按双月归档
        ├── 2023-03-04/
        ├── 2023-05-06/
        ├── 2023-07-08/
        ├── 2023-09-10/
        ├── 2023-11-12/
        ├── 2024-01-02/
        ├── ...
        └── 2025-07-09/          # 按季度（或多月）归档
```

**目录命名规律**：
- 双月归档：`YYYY-MM-MM`（如 `2023-01-02` 表示1-2月）
- 季度归档：`YYYY-MM-MM`（如 `2025-07-09` 表示7-9月）
- 年度归档：`YYYY/` 或 `YYYY.md`

#### 2.2.2 DayWeekend（周报/周末归档）

```
Day Planners history/
└── DayWeekend/
    ├── readme.md
    ├── 2025Q4/                  # 当前季度（活跃）
    │   ├── 202510.md            # 月度汇总
    │   ├── 20251011.md          # 周报（按周末日期命名）
    │   ├── 20251019.md
    │   ├── 20251025.md
    │   ├── 202511.md
    │   ├── 20251101.md
    │   ├── ...
    │   ├── Q4.md                # 季度汇总
    │   └── Q4绩效prompt.md
    ├── history/                 # 历史季度
    │   ├── 2025Q2/
    │   ├── 2025Q3/
    │   │   ├── 202507.md
    │   │   ├── 20250725.md
    │   │   └── ...
    │   └── weeks/               # 更早的周报
    └── prompts/                 # 模板/提示词
        ├── 周总结.md
        └── 月报PPT.md
```

**文件命名规律**：
- 月度汇总：`YYYYMM.md`
- 周报：`YYYYMMDD.md`（通常是周末日期）
- 季度汇总：`Q[1-4].md`
- 季度目录：`YYYYQ[1-4]/`

---

## 三、归档规则设计

### 3.1 规则体系

```yaml
归档配置:
  - 配置名称: "日志归档"
    源目录: "Day Planners"
    目标目录: "Day Planners history/DayYears"
    文件匹配规则: "^DayPlanner-(\\d{8}).*\\.md$"
    保留策略:
      类型: "天数"
      值: 30                    # 保留最近30天
    归档策略:
      层级1:
        名称: "当前归档"
        目录模式: "{YYYY}-{MM_RANGE}"  # 如 2025-10-12
        触发条件: "超过保留天数"
      层级2:
        名称: "深度归档"
        目录模式: "history/{YYYY}-{MM_RANGE}"
        触发条件: "跨季度"
      层级3:
        名称: "年度归档"
        目录模式: "history/{YYYY}/"
        触发条件: "跨年"
    排除目录:
      - "SubPlan"
      - "TODO"
      - "History"
```

### 3.2 保留策略类型

| 策略类型 | 说明 | 示例 |
|---------|------|------|
| 天数 | 保留最近 N 天的文件 | 保留 30 天 |
| 月份 | 保留当前月及前 N 个月 | 保留当月 |
| 季度 | 保留当前季度 | 保留 Q4 |
| 数量 | 保留最近 N 个文件 | 保留 50 个 |
| 自定义日期 | 指定起始日期 | 2025-12-01 之后 |

### 3.3 归档目录命名规则

| 模式 | 含义 | 示例输出 |
|------|------|---------|
| `{YYYY}` | 年份 | 2025 |
| `{MM}` | 月份 | 01, 02, ... 12 |
| `{Q}` | 季度 | Q1, Q2, Q3, Q4 |
| `{YYYY}Q{Q}` | 年度季度 | 2025Q4 |
| `{YYYY}-{MM_RANGE}` | 双月范围 | 2025-01-02, 2025-10-12 |
| `{YYYY}-{MM}-{MM}` | 自定义月份范围 | 2025-07-09 |

### 3.4 归档层级流转

```
[源目录: Day Planners]
         │
         │ (超过30天)
         ▼
[层级1: DayYears/2025-10-12/]  ← 当前活跃归档目录
         │
         │ (跨季度/超过3个月)
         ▼
[层级2: DayYears/history/2025-07-09/]  ← 深度归档
         │
         │ (跨年)
         ▼
[层级3: DayYears/history/2024/]  ← 年度归档
```

---

## 四、功能设计

### 4.1 核心功能

#### 4.1.1 归档配置管理

- **多配置支持**：支持配置多组"源目录-归档目录"对
- **配置项**：
  ```typescript
  interface ArchiveConfig {
    id: string;                    // 唯一标识
    name: string;                  // 配置名称（用户自定义）
    enabled: boolean;              // 是否启用
    sourceDir: string;             // 源目录路径
    archiveDir: string;            // 归档目录路径
    filePattern: string;           // 文件匹配正则
    retentionPolicy: {
      type: 'days' | 'months' | 'quarter' | 'count' | 'date';
      value: number | string;
    };
    archiveLevels: ArchiveLevel[]; // 归档层级配置
    excludeDirs: string[];         // 排除的子目录
    dryRun: boolean;               // 预览模式（不实际移动）
  }
  ```

#### 4.1.2 一键归档

- **触发方式**：
  - 侧边栏按钮（Ribbon Icon）
  - 命令面板：`Cmd/Ctrl + P` → "归档日志"
  - 快捷键（可配置）
- **执行流程**：
  1. 扫描所有启用的配置
  2. 匹配符合规则的文件
  3. 计算目标归档目录
  4. 显示预览（可选）
  5. 执行归档操作
  6. 记录操作日志（用于撤销）

#### 4.1.3 撤销功能

- **操作记录**：每次归档操作记录详细的文件移动信息
  ```typescript
  interface ArchiveOperation {
    id: string;
    timestamp: Date;
    configId: string;
    operations: {
      from: string;
      to: string;
      fileHash?: string;  // 可选：文件校验
    }[];
  }
  ```
- **撤销粒度**：
  - 整批撤销：撤销最近一次完整操作
  - 单文件撤销：撤销指定文件的移动
- **撤销限制**：
  - 保留最近 N 次操作记录（可配置，默认 10 次）
  - 超过限制的历史操作无法撤销

#### 4.1.4 预览模式（Dry Run）

- 在实际执行前，展示将要进行的操作
- 显示内容：
  - 受影响的文件列表
  - 目标目录（是否需要创建）
  - 文件移动路径映射

### 4.2 辅助功能

#### 4.2.1 自动归档（可选）

- **触发时机**：
  - Obsidian 启动时
  - 定时执行（每日/每周）
  - 文件创建时检查
- **默认关闭**：避免意外移动文件

#### 4.2.2 归档报告

- 执行完成后生成归档报告
- 包含：移动文件数量、创建目录、执行时间等

#### 4.2.3 目录结构预览

- 可视化展示当前目录结构
- 预览归档后的目录结构

---

## 五、用户界面设计

### 5.1 设置页面

```
┌─────────────────────────────────────────────────────────────┐
│  Planner Archiver 设置                                      │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  📁 归档配置                                                │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  配置 1: 日志归档                          [✓] 启用  │   │
│  │  ├─ 源目录:    Day Planners                         │   │
│  │  ├─ 归档目录:  Day Planners history/DayYears        │   │
│  │  ├─ 文件规则:  ^DayPlanner-(\d{8}).*\.md$           │   │
│  │  ├─ 保留策略:  最近 30 天                           │   │
│  │  └─ 排除目录:  SubPlan, TODO, History               │   │
│  │                                    [编辑] [删除]    │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  配置 2: 周报归档                          [✓] 启用  │   │
│  │  ├─ 源目录:    Day Planners history/DayWeekend      │   │
│  │  ├─ 归档目录:  Day Planners history/DayWeekend/hist │   │
│  │  └─ ...                                             │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  [+ 添加新配置]                                             │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│  ⚙️ 通用设置                                                │
│  ├─ 预览模式:          [✓] 执行前显示预览                   │
│  ├─ 操作历史保留数量:  [10] 次                              │
│  ├─ 自动归档:          [ ] 启用                             │
│  │   └─ 自动归档频率:  [每日] ▼                             │
│  └─ 快捷键:            [Cmd + Shift + A]                   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 5.2 执行预览弹窗

```
┌─────────────────────────────────────────────────────────────┐
│  📦 归档预览                                                │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  即将执行以下操作：                                         │
│                                                             │
│  📁 将创建目录:                                             │
│     └─ Day Planners history/DayYears/2025-10-12/           │
│                                                             │
│  📄 将移动 15 个文件:                                       │
│  ┌───────────────────────────────────────────────────────┐ │
│  │ DayPlanner-20251001.md  →  .../2025-10-12/            │ │
│  │ DayPlanner-20251002.md  →  .../2025-10-12/            │ │
│  │ DayPlanner-20251003.md  →  .../2025-10-12/            │ │
│  │ ...                                                   │ │
│  └───────────────────────────────────────────────────────┘ │
│                                                             │
│                              [取消]  [执行归档]             │
└─────────────────────────────────────────────────────────────┘
```

### 5.3 侧边栏按钮

- 图标：📦 或 🗂️
- 悬停提示："一键归档日志"
- 点击：执行归档（或显示预览，取决于设置）

---

## 六、命令面板命令

| 命令 ID | 显示名称 | 说明 |
|---------|---------|------|
| `planner-archiver:run` | 归档日志 | 执行一键归档 |
| `planner-archiver:preview` | 预览归档 | 仅预览，不执行 |
| `planner-archiver:undo` | 撤销上次归档 | 撤销最近一次操作 |
| `planner-archiver:settings` | 归档设置 | 打开设置页面 |
| `planner-archiver:history` | 归档历史 | 查看操作历史 |

---

## 七、数据存储设计

### 7.1 配置存储

存储位置：Obsidian 插件数据目录（`.obsidian/plugins/planner-archiver/data.json`）

```json
{
  "configs": [
    {
      "id": "daily-logs",
      "name": "日志归档",
      "enabled": true,
      "sourceDir": "Day Planners",
      "archiveDir": "Day Planners history/DayYears",
      "filePattern": "^DayPlanner-(\\d{8}).*\\.md$",
      "retentionPolicy": {
        "type": "days",
        "value": 30
      },
      "archiveLevels": [],
      "excludeDirs": ["SubPlan", "TODO", "History"]
    }
  ],
  "settings": {
    "showPreview": true,
    "historyLimit": 10,
    "autoArchive": false,
    "autoArchiveFrequency": "daily"
  }
}
```

### 7.2 操作历史存储

存储位置：`.obsidian/plugins/planner-archiver/history.json`

```json
{
  "operations": [
    {
      "id": "op_20260101_120000",
      "timestamp": "2026-01-01T12:00:00Z",
      "configId": "daily-logs",
      "operations": [
        {
          "from": "Day Planners/DayPlanner-20251001.md",
          "to": "Day Planners history/DayYears/2025-10-12/DayPlanner-20251001.md"
        }
      ]
    }
  ]
}
```

---

## 八、技术实现要点

### 8.1 Obsidian API 使用

```typescript
// 文件操作
app.vault.rename(file, newPath);      // 移动/重命名文件
app.vault.createFolder(path);         // 创建目录
app.vault.getAbstractFileByPath(path); // 获取文件/目录

// 命令注册
this.addCommand({
  id: 'run',
  name: '归档日志',
  callback: () => this.runArchive()
});

// 侧边栏按钮
this.addRibbonIcon('archive', '一键归档', () => this.runArchive());

// 设置页
this.addSettingTab(new ArchiveSettingTab(this.app, this));
```

### 8.2 文件匹配逻辑

```typescript
function matchFiles(files: TFile[], pattern: string): TFile[] {
  const regex = new RegExp(pattern);
  return files.filter(f => regex.test(f.name));
}

function extractDate(filename: string, pattern: string): Date | null {
  const match = filename.match(pattern);
  if (match && match[1]) {
    // 从 YYYYMMDD 提取日期
    const dateStr = match[1];
    return new Date(
      parseInt(dateStr.slice(0, 4)),
      parseInt(dateStr.slice(4, 6)) - 1,
      parseInt(dateStr.slice(6, 8))
    );
  }
  return null;
}
```

### 8.3 归档目录计算

```typescript
function calculateArchiveDir(fileDate: Date, config: ArchiveConfig): string {
  const now = new Date();
  const daysDiff = Math.floor((now.getTime() - fileDate.getTime()) / (1000 * 60 * 60 * 24));
  
  // 根据日期差异选择归档层级
  if (daysDiff <= config.retentionPolicy.value) {
    return null; // 不归档
  }
  
  // 计算目标目录
  const year = fileDate.getFullYear();
  const month = fileDate.getMonth() + 1;
  const quarter = Math.ceil(month / 3);
  
  // 返回格式化的目录路径
  return formatArchivePath(config.archiveLevels, { year, month, quarter });
}
```

---

## 九、开发计划

### 9.1 版本规划

| 版本 | 功能 | 优先级 |
|------|------|--------|
| v0.1 | 基础归档功能（单配置）| P0 |
| v0.2 | 多配置支持 | P0 |
| v0.3 | 撤销功能 | P1 |
| v0.4 | 预览模式 | P1 |
| v0.5 | 自动归档 | P2 |
| v1.0 | 完整功能发布 | - |

### 9.2 开发任务清单

- [ ] 项目初始化（使用 Obsidian 插件模板）
- [ ] 配置数据结构设计
- [ ] 设置页面 UI
- [ ] 文件扫描与匹配
- [ ] 归档目录计算逻辑
- [ ] 文件移动操作
- [ ] 操作历史记录
- [ ] 撤销功能
- [ ] 命令面板集成
- [ ] 侧边栏按钮
- [ ] 预览弹窗
- [ ] 自动归档定时器
- [ ] 测试与调试
- [ ] 文档编写

---

## 十、附录

### 10.1 现有目录结构摘要

```
Day Planners/                           ← 源目录（保持轻量）
├── DayPlanner-YYYYMMDD.md             ← 近期日志（30天内）
├── SubPlan/                           ← 排除（不归档）
├── TODO/                              ← 排除（不归档）
└── History/                           ← 排除（不归档）

Day Planners history/                   ← 归档根目录
├── DayYears/                          ← 日志年度归档
│   ├── YYYY-MM-MM/                    ← 当前活跃归档
│   ├── general/                       ← 通用文件
│   └── history/                       ← 深度归档
│       ├── YYYY/                      ← 年度归档
│       └── YYYY-MM-MM/                ← 月份归档
│
└── DayWeekend/                        ← 周报归档
    ├── YYYYQ[1-4]/                    ← 当前季度
    ├── history/                       ← 历史季度
    │   └── YYYYQ[1-4]/
    └── prompts/                       ← 模板
```

### 10.2 正则表达式参考

| 用途 | 正则表达式 | 示例匹配 |
|------|-----------|---------|
| 日志文件 | `^DayPlanner-(\d{8}).*\.md$` | DayPlanner-20251201.md |
| 周报文件 | `^(\d{8})\.md$` | 20251219.md |
| 月度汇总 | `^(\d{6})\.md$` | 202512.md |
| 季度目录 | `^(\d{4})Q([1-4])$` | 2025Q4 |
| 月份范围目录 | `^(\d{4})-(\d{2})-(\d{2})$` | 2025-10-12 |

---

## 十一、变更记录

| 日期 | 版本 | 变更内容 |
|------|------|---------|
| 2026-01-01 | v0.1 | 初始需求整理 |








