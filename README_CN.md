# Planner Archiver

一款用于自动归档日志文件的 Obsidian 插件，支持灵活的保留策略配置。

![GitHub release](https://img.shields.io/github/v/release/your-username/planner-archiver)
![GitHub license](https://img.shields.io/github/license/your-username/planner-archiver)
![GitHub CI](https://img.shields.io/github/actions/workflow/status/your-username/planner-archiver/ci.yml)

## 功能特性

- 📦 **一键归档**：只需点击一下即可归档旧的日志文件
- ⚙️ **灵活配置**：支持多个归档规则和不同的保留策略
- 📅 **智能日期识别**：自动从文件名中提取日期
- 🗂️ **多级归档**：按季度、年份或自定义模式组织归档
- ↩️ **撤销支持**：轻松撤销最近的归档操作
- 👀 **预览模式**：执行前预览将要归档的文件
- 🔄 **自动归档**：可选的定时自动归档功能

## 安装方法

### 从 Obsidian 社区插件安装

1. 打开 Obsidian 设置
2. 进入 **社区插件** → **浏览**
3. 搜索 "Planner Archiver"
4. 点击 **安装** 然后 **启用**

### 手动安装

1. 从 [GitHub Releases](https://github.com/your-username/planner-archiver/releases) 下载最新版本
2. 解压到 `<vault>/.obsidian/plugins/planner-archiver/`
3. 在 Obsidian 设置中启用插件

### BRAT 安装

1. 安装 [BRAT](https://github.com/TfTHacker/obsidian42-brat) 插件
2. 添加 `your-username/planner-archiver` 作为 beta 插件

## 快速开始

1. **配置源目录**：设置包含日志文件的文件夹（如 `Day Planners`）

2. **配置归档目录**：设置归档文件的目标位置（如 `Day Planners history/DayYears`）

3. **设置文件匹配规则**：定义匹配日志文件的正则表达式
   - 示例：`^DayPlanner-(\d{8}).*\.md$` 匹配 `DayPlanner-20251225.md`

4. **设置保留策略**：选择在源目录中保留文件的时间
   - 天数：保留最近 N 天的文件
   - 月份：保留当前月和前 N 个月的文件
   - 季度：保留当前季度的文件
   - 自定义日期：保留指定日期之后的文件

5. **执行归档**：使用侧边栏图标 📦 或命令面板（`Cmd/Ctrl + P` → "归档日志"）

## 配置说明

### 归档配置

```yaml
源目录: Day Planners
归档目录: Day Planners history/DayYears
文件匹配规则: ^DayPlanner-(\d{8}).*\.md$
保留策略: 30 天
排除目录: SubPlan, TODO, History
```

### 归档目录模式

| 模式 | 示例输出 | 说明 |
|------|----------|------|
| `{YYYY}` | `2025` | 仅年份 |
| `{YYYY}-{MM}` | `2025-12` | 年份和月份 |
| `{YYYY}Q{Q}` | `2025Q4` | 年份和季度 |
| `{YYYY}-{MM_RANGE}` | `2025-10-12` | 年份和季度月份范围 |
| `history/{YYYY}` | `history/2025` | 嵌套年度归档 |

### 多级归档

为不同时间段配置多个归档级别：

```
源目录: Day Planners/
    ↓ (超过30天)
第1级: DayYears/2025-10-12/  (当前季度)
    ↓ (上个季度)
第2级: DayYears/history/2025-07-09/  (深度归档)
    ↓ (去年)
第3级: DayYears/history/2024/  (年度归档)
```

## 命令列表

| 命令 | 说明 |
|------|------|
| `归档日志` | 执行归档（如启用则显示预览） |
| `预览归档` | 显示将要归档的内容，不执行 |
| `撤销上次归档` | 恢复上次归档操作移动的文件 |
| `归档历史` | 查看所有归档操作并可撤销 |
| `归档设置` | 打开插件设置页面 |

## 快捷键

在 **设置 → 快捷键** 中设置自定义快捷键：

- 搜索 "Planner Archiver"
- 为命令分配快捷键

推荐：`Cmd/Ctrl + Shift + A` 用于 "归档日志"

## 截图

### 设置面板
![设置](docs/images/settings.png)

### 预览弹窗
![预览](docs/images/preview.png)

### 历史记录
![历史](docs/images/history.png)

## 常见问题

### Q: 这会删除我的文件吗？

**A**: 不会！文件是被移动而非删除。您可以随时撤销操作或手动移回文件。

### Q: 可以使用多个配置吗？

**A**: 可以！您可以为不同的目录或文件类型创建多个归档规则。

### Q: 支持什么文件模式？

**A**: 任何有效的 JavaScript 正则表达式。模式必须包含用于日期的捕获组。

### Q: 如何在运行前测试？

**A**: 使用 "预览归档" 命令，或在设置中启用 "预览模式" 来查看将要归档的内容。

## 开发指南

查看 [开发文档](docs/DEVELOPMENT.md) 了解：
- 项目设置
- 运行测试
- 贡献指南

### 快速开始

```bash
git clone https://github.com/your-username/planner-archiver.git
cd planner-archiver
npm install
npm run dev
```

### 运行测试

```bash
# 单元测试
npm test

# 验收测试
npm run test:acceptance

# 带覆盖率报告
npm run test:coverage
```

## 贡献

欢迎贡献！请：

1. Fork 仓库
2. 创建功能分支
3. 提交带有测试的更改
4. 提交 Pull Request

详见 [贡献指南](CONTRIBUTING.md)。

## 许可证

MIT 许可证 - 详见 [LICENSE](LICENSE)。

## 支持

- 🐛 [报告 Bug](https://github.com/your-username/planner-archiver/issues/new?template=bug_report.md)
- 💡 [功能建议](https://github.com/your-username/planner-archiver/issues/new?template=feature_request.md)
- 💬 [讨论区](https://github.com/your-username/planner-archiver/discussions)

## 致谢

- [Obsidian](https://obsidian.md/) 团队提供的优秀应用
- [Day Planner](https://github.com/ivan-lednev/obsidian-day-planner) 插件的启发
- 所有贡献者和用户

---

为 Obsidian 社区用 ❤️ 制作
