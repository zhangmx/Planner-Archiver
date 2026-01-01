# Planner Archiver

An Obsidian plugin for automatically archiving day planner logs based on configurable retention policies.

![GitHub release](https://img.shields.io/github/v/release/your-username/planner-archiver)
![GitHub license](https://img.shields.io/github/license/your-username/planner-archiver)
![GitHub CI](https://img.shields.io/github/actions/workflow/status/your-username/planner-archiver/ci.yml)

## Features

- 📦 **One-Click Archiving**: Archive old daily logs with a single click
- ⚙️ **Flexible Configuration**: Multiple archive rules with different retention policies
- 📅 **Smart Date Detection**: Automatically extract dates from filenames
- 🗂️ **Multi-Level Archiving**: Organize archives by quarter, year, or custom patterns
- ↩️ **Undo Support**: Easily undo recent archive operations
- 👀 **Preview Mode**: See what will be archived before executing
- 🔄 **Auto-Archive**: Optional automatic archiving on schedule

## Installation

### From Obsidian Community Plugins

1. Open Obsidian Settings
2. Go to **Community plugins** → **Browse**
3. Search for "Planner Archiver"
4. Click **Install** and then **Enable**

### Manual Installation

1. Download the latest release from [GitHub Releases](https://github.com/your-username/planner-archiver/releases)
2. Extract to `<vault>/.obsidian/plugins/planner-archiver/`
3. Enable the plugin in Obsidian settings

### BRAT Installation

1. Install [BRAT](https://github.com/TfTHacker/obsidian42-brat)
2. Add `your-username/planner-archiver` as a beta plugin

## Quick Start

1. **Configure Source Directory**: Set the folder containing your daily logs (e.g., `Day Planners`)

2. **Configure Archive Directory**: Set where archived files should go (e.g., `Day Planners history/DayYears`)

3. **Set File Pattern**: Define the regex pattern for matching log files
   - Example: `^DayPlanner-(\d{8}).*\.md$` matches `DayPlanner-20251225.md`

4. **Set Retention Policy**: Choose how long to keep files in the source directory
   - Days: Keep files from the last N days
   - Months: Keep files from the current and previous N months
   - Quarter: Keep files from the current quarter
   - Custom date: Keep files after a specific date

5. **Run Archive**: Use the ribbon icon 📦 or command palette (`Cmd/Ctrl + P` → "Archive Logs")

## Configuration

### Archive Configuration

```yaml
Source Directory: Day Planners
Archive Directory: Day Planners history/DayYears
File Pattern: ^DayPlanner-(\d{8}).*\.md$
Retention Policy: 30 days
Exclude Directories: SubPlan, TODO, History
```

### Archive Directory Patterns

| Pattern | Example Output | Description |
|---------|----------------|-------------|
| `{YYYY}` | `2025` | Year only |
| `{YYYY}-{MM}` | `2025-12` | Year and month |
| `{YYYY}Q{Q}` | `2025Q4` | Year and quarter |
| `{YYYY}-{MM_RANGE}` | `2025-10-12` | Year and quarter months |
| `history/{YYYY}` | `history/2025` | Nested year archive |

### Multi-Level Archiving

Configure multiple archive levels for different time periods:

```
Source: Day Planners/
    ↓ (older than 30 days)
Level 1: DayYears/2025-10-12/  (current quarter)
    ↓ (previous quarter)
Level 2: DayYears/history/2025-07-09/  (deep archive)
    ↓ (previous year)
Level 3: DayYears/history/2024/  (yearly archive)
```

## Commands

| Command | Description |
|---------|-------------|
| `Archive Logs` | Execute archiving with preview (if enabled) |
| `Preview Archive` | Show what would be archived without executing |
| `Undo Last Archive` | Restore files from the last archive operation |
| `Archive History` | View all archive operations and undo any |
| `Archive Settings` | Open plugin settings |

## Keyboard Shortcuts

Set custom shortcuts in **Settings → Hotkeys**:

- Search for "Planner Archiver"
- Assign shortcuts to commands

Recommended: `Cmd/Ctrl + Shift + A` for "Archive Logs"

## Screenshots

### Settings Panel
![Settings](docs/images/settings.png)

### Preview Modal
![Preview](docs/images/preview.png)

### History Modal
![History](docs/images/history.png)

## FAQ

### Q: Will this delete my files?

**A**: No! Files are moved, not deleted. You can always undo the operation or manually move files back.

### Q: Can I use multiple configurations?

**A**: Yes! You can create multiple archive rules for different directories or file types.

### Q: What file patterns are supported?

**A**: Any valid JavaScript regular expression. The pattern must include a capture group for the date.

### Q: How do I test before running?

**A**: Use "Preview Archive" command or enable "Preview Mode" in settings to see what would be archived.

## Development

See [Development Guide](docs/DEVELOPMENT.md) for:
- Project setup
- Running tests
- Contributing guidelines

### Quick Start

```bash
git clone https://github.com/your-username/planner-archiver.git
cd planner-archiver
npm install
npm run dev
```

### Running Tests

```bash
# Unit tests
npm test

# Acceptance tests
npm run test:acceptance

# With coverage
npm run test:coverage
```

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes with tests
4. Submit a pull request

See [Contributing Guide](CONTRIBUTING.md) for details.

## License

MIT License - see [LICENSE](LICENSE) for details.

## Support

- 🐛 [Report Bug](https://github.com/your-username/planner-archiver/issues/new?template=bug_report.md)
- 💡 [Request Feature](https://github.com/your-username/planner-archiver/issues/new?template=feature_request.md)
- 💬 [Discussions](https://github.com/your-username/planner-archiver/discussions)

## Acknowledgments

- [Obsidian](https://obsidian.md/) team for the amazing app
- [Day Planner](https://github.com/ivan-lednev/obsidian-day-planner) plugin for inspiration
- All contributors and users

---

Made with ❤️ for the Obsidian community
