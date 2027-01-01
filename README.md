# SPARK GUI

Graphical interface for [SPARK](https://github.com/KekkoTech-Software/SPARK) (Software Packages And Releases Keeper) by KekkoTech Software.
Interfaccia grafica per [SPARK](https://github.com/KekkoTech-Software/SPARK) (Software Packages And Releases Keeper) di KekkoTech Software.

[![ci](https://github.com/KekkoTech-Software/SPARK-GUI/actions/workflows/ci.yml/badge.svg)](https://github.com/KekkoTech-Software/SPARK-GUI/actions/workflows/ci.yml)
[![release](https://img.shields.io/github/v/release/KekkoTech-Software/SPARK-GUI?color=orange)](https://github.com/KekkoTech-Software/SPARK-GUI/releases/latest)

**[English](#english) · [Italiano](#italiano)**

---

## English

SPARK GUI is a lightweight desktop app built with **Tauri v2**, **React**, and **TypeScript** that lets you install, update, and manage KekkoTech programs through the official `spark` CLI.

### Requirements

[SPARK CLI](https://github.com/KekkoTech-Software/SPARK) must be installed on your computer. If it is missing, SPARK GUI shows the installation command for your operating system.

### Install & Update

**One command (installs SPARK CLI if missing, then SPARK GUI):**

*macOS and Linux*

```sh
curl -fsSL https://raw.githubusercontent.com/KekkoTech-Software/SPARK/main/install-gui.sh | sh
```

*Windows 10 and 11*

```powershell
powershell -c "curl.exe -fsSL https://raw.githubusercontent.com/KekkoTech-Software/SPARK/main/install-gui.ps1 | Out-String | iex"
```

If you already have SPARK installed:

```sh
spark install spark-gui
spark update spark-gui
```

Or enable automatic updates:

```sh
spark settings spark-gui --autoupdate
spark settings --autorun-true
```

### Features

- View installed and published versions of all KekkoTech products
- Filter by All, Installed, or Updates, with Beta / prerelease toggle
- Install, update, downgrade (version picker), and uninstall products
- Self-update and self-uninstall safely via a detached SPARK helper
- Manage background checks (`--autorun-true`/`--autorun-false`) and per-product auto-update rules
- Inspect the background `autorun.log` and live command activity console
- Structured JSON communication with SPARK v0.6.0+, plus plain-text fallback for SPARK v0.5.x
- Bilingual English / Italian interface with automatic system detection and Dark / Light themes

### Development

```sh
npm install
npm test
npm run build
cargo test --manifest-path src-tauri/Cargo.toml
npm run tauri dev
```

To publish a release, bump the version in `package.json`, `src-tauri/tauri.conf.json`, and `src-tauri/Cargo.toml`, then push tag `vX.Y.Z`.

---

## Italiano

SPARK GUI è un'applicazione desktop leggera realizzata con **Tauri v2**, **React** e **TypeScript** che permette di installare, aggiornare e gestire i programmi KekkoTech tramite la CLI ufficiale `spark`.

### Requisiti

[SPARK CLI](https://github.com/KekkoTech-Software/SPARK) deve essere installata sul computer. Se manca, SPARK GUI mostra il comando di installazione per il tuo sistema operativo.

### Installazione e aggiornamento

**Un solo comando (installa SPARK CLI se manca, poi SPARK GUI):**

*macOS e Linux*

```sh
curl -fsSL https://raw.githubusercontent.com/KekkoTech-Software/SPARK/main/install-gui.sh | sh
```

*Windows 10 e 11*

```powershell
powershell -c "curl.exe -fsSL https://raw.githubusercontent.com/KekkoTech-Software/SPARK/main/install-gui.ps1 | Out-String | iex"
```

Se hai già installato SPARK:

```sh
spark install spark-gui
spark update spark-gui
```

Oppure attiva gli aggiornamenti automatici:

```sh
spark settings spark-gui --autoupdate
spark settings --autorun-true
```

### Funzionalità

- Visualizza versioni installate e pubblicate di tutti i prodotti KekkoTech
- Filtra per Tutti, Installati o Aggiornamenti, con selettore Beta / prerelease
- Installa, aggiorna, cambia versione (anche downgrade) e disinstalla i prodotti
- Auto-aggiornamento e disinstallazione sicura tramite processo esterno SPARK
- Gestione dei controlli in background (`--autorun-true`/`--autorun-false`) e delle regole di auto-aggiornamento per prodotto
- Visualizzazione del registro `autorun.log` e della console attività in tempo reale
- Comunicazione JSON strutturata con SPARK v0.6.0+, con fallback testuale per SPARK v0.5.x
- Interfaccia bilingue Italiano / Inglese con rilevamento automatico e temi Scuro / Chiaro

### Sviluppo

```sh
npm install
npm test
npm run build
cargo test --manifest-path src-tauri/Cargo.toml
npm run tauri dev
```

Per pubblicare una nuova versione, aggiorna la versione in `package.json`, `src-tauri/tauri.conf.json` e `src-tauri/Cargo.toml`, poi fai push del tag `vX.Y.Z`.

---

## License

[GPL-2.0-only](LICENSE). Copyright &copy; 2026 KekkoTech Software.
