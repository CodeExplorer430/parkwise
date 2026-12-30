# Cross-IDE & Code Editor Setup Guide

ParkWise is structured to open cleanly across all major PHP IDEs and lightweight code editors without committing machine-local workspace noise.

Shared portability files in the repository root:
- [`.editorconfig`](../../.editorconfig) — UTF-8, LF line endings, 4-space indentation for `*.php`, 2-space for `*.ts`/`*.tsx`/`*.json`/`*.yaml`/`*.sql`.
- [`composer.json`](../../composer.json) — Metadata-only manifest declaring `php >= 8.1` and required extensions (`pdo`, `pdo_mysql`, `json`, `mbstring`) with **zero Composer install required**.

---

## 1. JetBrains PhpStorm
1. **Open Project:** `File → Open` and select the `parkwise/` root directory.
2. **PHP Version:** PhpStorm automatically reads `composer.json` (`PHP >= 8.1`). Set your CLI interpreter (`Settings → PHP`) to local PHP 8.3+ or the Docker Compose `backend` service.
3. **Exclude Archive:** Right-click `legacy/` → `Mark Directory as → Excluded` (keeps inspections focused on `src/` and `backend/`).
4. **Formatting & Linting:** `.editorconfig` is enabled by default; enable ESLint (`Settings → Languages & Frameworks → JavaScript → Code Quality Tools → ESLint → Automatic`).
5. `.idea/` is gitignored so your personal run configurations stay local.

## 2. Visual Studio Code
1. Open the `parkwise/` folder. VS Code automatically loads `.vscode/settings.json` and recommends extensions from `.vscode/extensions.json` (EditorConfig, PHP Intelephense, ESLint, Tailwind CSS IntelliSense, Docker).
2. `legacy/` is already excluded from search and Intelephense indexing.

## 3. Apache NetBeans
1. `File → New Project → PHP → PHP Application with Existing Sources` pointing to `parkwise/` (Source Folder: `parkwise/`, PHP Version: `8.3` or `8.1+`).
2. Under **Project Properties → Ignored Folders**, add `node_modules`, `dist`, and `legacy`.
3. Install the **EditorConfig** plugin from NetBeans Plugins to inherit `.editorconfig` indentation automatically.
4. `nbproject/private/` is gitignored.

## 4. Eclipse PDT (PHP Development Tools)
1. `File → New → PHP Project → Create project at existing location` pointing to `parkwise/`.
2. Set PHP Version to `8.1+` under `Project Properties → PHP → Validation`.
3. Exclude `node_modules/`, `dist/`, and `legacy/` under `Project Properties → Resource → Resource Filters`.
4. `.project`, `.buildpath`, `.settings/`, and `.metadata/` are gitignored.

## 5. CodeLite
1. `Workspace → New PHP Workspace` inside a local folder (or open `parkwise/` via `Add Existing Project`).
2. Exclude `node_modules`, `dist`, and `legacy` from workspace indexing in PHP Workspace Settings.
3. `.codelite/`, `*.workspace.session`, and `*.tags` are gitignored.

## 6. Sublime Text
1. Open [`parkwise.sublime-project`](../../parkwise.sublime-project) via `Project → Open Project...`.
2. Recommended Package Control packages: `EditorConfig`, `LSP`, `LSP-intelephense`, `LSP-typescript`.
3. `*.sublime-workspace` is gitignored so open tabs and layout remain local.

## 7. Notepad++
1. Open `parkwise/` via `File → Open Folder as Workspace`.
2. Install **EditorConfig** via `Plugins → Plugins Admin` (or configure `Settings → Preferences → New Document` to `UTF-8` without BOM and `Unix (LF)`).
3. Backup files (`*.bak`, `*~`) are gitignored.
