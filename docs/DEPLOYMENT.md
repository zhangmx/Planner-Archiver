# Deployment Guide

This document provides comprehensive instructions for deploying the Planner Archiver Obsidian plugin.

## Table of Contents

- [Deployment Methods](#deployment-methods)
- [Manual Installation](#manual-installation)
- [Release Process](#release-process)
- [Obsidian Community Plugins](#obsidian-community-plugins)
- [BRAT Installation](#brat-installation)
- [Version Management](#version-management)
- [Troubleshooting](#troubleshooting)

---

## Deployment Methods

| Method | Use Case | Difficulty |
|--------|----------|------------|
| Manual Installation | Personal use, testing | Easy |
| GitHub Releases | Distribution to users | Medium |
| Community Plugins | Public distribution | Advanced |
| BRAT | Beta testing | Easy |

---

## Manual Installation

### Prerequisites

- Built plugin files (`main.js`, `manifest.json`)
- Access to Obsidian vault

### Steps

#### 1. Build the Plugin

```bash
# Clone repository (if not already done)
git clone https://github.com/your-username/planner-archiver.git
cd planner-archiver

# Install dependencies
npm install

# Build production version
npm run build
```

#### 2. Locate Your Vault's Plugin Folder

The plugin folder is located at:

```
<vault-path>/.obsidian/plugins/planner-archiver/
```

- **macOS**: `/Users/<username>/<vault-name>/.obsidian/plugins/`
- **Windows**: `C:\Users\<username>\<vault-name>\.obsidian\plugins\`
- **Linux**: `/home/<username>/<vault-name>/.obsidian/plugins/`

#### 3. Create Plugin Directory

```bash
mkdir -p /path/to/vault/.obsidian/plugins/planner-archiver
```

#### 4. Copy Files

Copy these files to the plugin directory:

- `main.js` - The compiled plugin code
- `manifest.json` - Plugin metadata
- `styles.css` (if exists) - Plugin styles

```bash
cp main.js manifest.json /path/to/vault/.obsidian/plugins/planner-archiver/
```

#### 5. Enable the Plugin

1. Open Obsidian
2. Go to **Settings** → **Community plugins**
3. Click **Reload plugins** (or restart Obsidian)
4. Find "Planner Archiver" and enable it

---

## Release Process

### GitHub Actions Automated Release

The project includes automated release workflow. Follow these steps:

#### 1. Update Version Numbers

```bash
# Update version in package.json
npm version patch  # or minor, or major

# This automatically updates:
# - package.json
# - manifest.json
# - versions.json
```

#### 2. Commit and Push

```bash
git add -A
git commit -m "Release v0.1.0"
git push origin main
```

#### 3. Create GitHub Release

```bash
# Create and push a tag
git tag -a v0.1.0 -m "Release version 0.1.0"
git push origin v0.1.0
```

The GitHub Actions workflow will automatically:
1. Build the plugin
2. Run tests
3. Create a release with attached files

#### 4. Manual Release (Alternative)

If not using GitHub Actions:

```bash
# Build the plugin
npm run build

# Create release archive
zip planner-archiver-v0.1.0.zip main.js manifest.json

# Upload to GitHub Releases manually
```

### Release Checklist

Before releasing:

- [ ] All tests pass (`npm test`)
- [ ] Lint passes (`npm run lint`)
- [ ] Build succeeds (`npm run build`)
- [ ] Version updated in all files
- [ ] CHANGELOG updated
- [ ] README updated (if needed)

---

## Obsidian Community Plugins

### Submitting to Community Plugins

To make your plugin available through Obsidian's Community Plugins:

#### 1. Requirements

- Public GitHub repository
- Valid `manifest.json`
- Stable, tested plugin
- No violations of Obsidian guidelines

#### 2. Prepare Repository

Ensure your repository has:

```
├── main.js           # Compiled plugin
├── manifest.json     # Plugin metadata
├── versions.json     # Version compatibility
└── README.md         # Plugin documentation
```

#### 3. Submit Pull Request

1. Fork [obsidian-releases](https://github.com/obsidianmd/obsidian-releases)
2. Add your plugin to `community-plugins.json`:

```json
{
  "id": "planner-archiver",
  "name": "Planner Archiver",
  "author": "Your Name",
  "description": "Automatically archive day planner logs",
  "repo": "your-username/planner-archiver"
}
```

3. Submit pull request
4. Wait for review and approval

#### 4. Maintenance

After approval:
- Updates are automatic via GitHub releases
- Users can update through Obsidian settings
- Maintain compatibility with Obsidian versions

---

## BRAT Installation

[BRAT](https://github.com/TfTHacker/obsidian42-brat) (Beta Reviewers Auto-update Tester) allows users to install plugins directly from GitHub.

### For Users

1. Install BRAT from Community Plugins
2. Go to BRAT settings
3. Click "Add Beta plugin"
4. Enter: `your-username/planner-archiver`
5. Click "Add Plugin"

### For Developers

No special setup needed. BRAT reads from:
- Latest GitHub release, or
- Main branch if no release exists

---

## Version Management

### Semantic Versioning

Follow [SemVer](https://semver.org/):

- **MAJOR** (1.0.0): Breaking changes
- **MINOR** (0.1.0): New features, backward compatible
- **PATCH** (0.0.1): Bug fixes, backward compatible

### Version Files

Three files must be updated:

#### package.json

```json
{
  "version": "0.1.0"
}
```

#### manifest.json

```json
{
  "version": "0.1.0",
  "minAppVersion": "1.0.0"
}
```

#### versions.json

```json
{
  "0.1.0": "1.0.0"
}
```

### Automatic Version Bump

Use npm scripts:

```bash
# Patch version (0.1.0 → 0.1.1)
npm version patch

# Minor version (0.1.0 → 0.2.0)
npm version minor

# Major version (0.1.0 → 1.0.0)
npm version major
```

This runs `version-bump.mjs` automatically.

---

## Troubleshooting

### Common Issues

#### Plugin Not Appearing

**Symptoms**: Plugin not visible in Community Plugins

**Solutions**:
1. Check file location is correct
2. Ensure `manifest.json` exists
3. Restart Obsidian
4. Check for syntax errors in manifest

#### Plugin Won't Enable

**Symptoms**: Toggle doesn't work or plugin crashes

**Solutions**:
1. Check Developer Console (`Cmd/Ctrl + Shift + I`)
2. Look for error messages
3. Ensure `main.js` is properly built
4. Check `minAppVersion` compatibility

#### Build Errors

**Symptoms**: `npm run build` fails

**Solutions**:
```bash
# Clear node modules and reinstall
rm -rf node_modules
npm install

# Check Node.js version
node --version  # Should be 18+

# Check for TypeScript errors
npm run typecheck
```

#### Files Not Moving

**Symptoms**: Archive doesn't move files

**Solutions**:
1. Check source directory path in settings
2. Verify file pattern matches your files
3. Check retention policy settings
4. Look for errors in console

### Getting Help

1. Check existing [GitHub Issues](https://github.com/your-username/planner-archiver/issues)
2. Open new issue with:
   - Obsidian version
   - Plugin version
   - Error messages
   - Steps to reproduce

---

## Environment-Specific Notes

### macOS

```bash
# Quick install script
VAULT_PATH="$HOME/Documents/MyVault"
PLUGIN_DIR="$VAULT_PATH/.obsidian/plugins/planner-archiver"

mkdir -p "$PLUGIN_DIR"
cp main.js manifest.json "$PLUGIN_DIR/"
```

### Windows (PowerShell)

```powershell
$VaultPath = "$env:USERPROFILE\Documents\MyVault"
$PluginDir = "$VaultPath\.obsidian\plugins\planner-archiver"

New-Item -ItemType Directory -Force -Path $PluginDir
Copy-Item main.js, manifest.json -Destination $PluginDir
```

### Linux

```bash
VAULT_PATH="$HOME/Obsidian/MyVault"
PLUGIN_DIR="$VAULT_PATH/.obsidian/plugins/planner-archiver"

mkdir -p "$PLUGIN_DIR"
cp main.js manifest.json "$PLUGIN_DIR/"
```

---

## Security Considerations

### File Permissions

The plugin only accesses files within the Obsidian vault:
- Reads files from configured source directories
- Writes/moves files to configured archive directories
- Stores settings in `.obsidian/plugins/planner-archiver/`

### Data Backup

Before using the plugin:
1. Backup your vault
2. Test with dry-run mode first
3. Use undo feature if needed

### Privacy

The plugin:
- Does not send data externally
- Does not require network access
- Stores all data locally

---

## Support

- **Documentation**: [docs/](./docs/)
- **Issues**: [GitHub Issues](https://github.com/your-username/planner-archiver/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-username/planner-archiver/discussions)
