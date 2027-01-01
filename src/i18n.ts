import type { Locale } from "./types";

export const MESSAGES = {
  en: {
    appSubtitle: "Packages & Releases",
    navProducts: "Products",
    navSettings: "Settings",
    navActivity: "Activity",
    guiLabel: "GUI",
    cliLabel: "CLI",
    visitWebsite: "kekko.tech/spark",
    themeLight: "Light",
    themeDark: "Dark",
    missingTitle: "SPARK CLI is required",
    missingBody:
      "SPARK GUI manages your KekkoTech apps through the official SPARK command-line tool. Install SPARK once, then come back here.",
    copyCommand: "Copy command",
    copied: "Copied",
    checkAgain: "Check again",
    installHintUnix: "Run this command in Terminal (macOS / Linux):",
    installHintWin: "Run this command in PowerShell (Windows 10/11):",
    productsTitle: "Products",
    productsSubtitle: "Install, update and switch versions of KekkoTech software.",
    filterAll: "All",
    filterInstalled: "Installed",
    filterUpdates: "Updates",
    betaToggle: "Pre-release",
    refresh: "Refresh",
    refreshing: "Checking...",
    updateAll: "Update all",
    legacyCliBanner:
      "You are running an older SPARK CLI. Update SPARK to enable structured JSON communication.",
    legacyCliAction: "Update SPARK",
    selfUpdateTitle: "SPARK GUI update available",
    selfUpdateDesc: "Close SPARK GUI and install version {version} automatically.",
    selfUpdateButton: "Close & Update",
    statusUpToDate: "Up to date",
    statusUpdateAvailable: "Update available",
    statusNotInstalled: "Not installed",
    statusError: "Error",
    kindApp: "App",
    kindCrate: "CLI",
    kindSpark: "Core",
    actionInstall: "Install",
    actionUpdate: "Update",
    actionVersions: "Versions",
    actionUninstall: "Uninstall",
    emptyFiltered: "No products match this filter.",
    loadingProducts: "Checking installed and published versions...",
    settingsTitle: "Settings",
    settingsSubtitle: "Configure background checks and automatic updates.",
    autorunTitle: "Background checks",
    autorunDesc:
      "Run SPARK automatically at login and every {minutes} minutes to update enabled products.",
    autoupdateTitle: "Automatic updates",
    autoupdateDesc:
      "Choose which products SPARK updates in the background. Pre-release toggles opt into beta and RC builds.",
    autoupdateLabel: "Auto-update",
    autoupdateBetaLabel: "Pre-release",
    passwordNote:
      "Requires administrator password on this system — skipped during background runs.",
    logTitle: "Background log",
    logEmpty: "No background run log yet.",
    logRefresh: "Reload log",
    activityTitle: "Activity",
    activitySubtitle: "Live output and history of SPARK commands.",
    activityEmpty: "No commands have been executed yet.",
    activityRunning: "Running",
    activitySuccess: "Done",
    activityError: "Failed",
    activityCopy: "Copy output",
    activityClear: "Clear history",
    activityView: "View log",
    versionsTitle: "Versions of {name}",
    versionsShowPre: "Show Pre-release",
    versionsCurrent: "Installed",
    versionsStable: "Stable",
    versionsPre: "Pre-release",
    versionsInstall: "Install",
    versionsEmpty: "No matching versions found.",
    versionsLoading: "Loading published versions...",
    versionsDowngradeWarn: "Close & install {version}",
    close: "Close",
    cancel: "Cancel",
    confirm: "Confirm",
    uninstallTitle: "Uninstall {name}?",
    uninstallBody:
      "The application will be removed from this computer. Your data and settings will stay intact.",
    uninstallSparkTitle: "Uninstall SPARK CLI?",
    uninstallSparkBody:
      "This removes SPARK itself and disables background updates. Applications already installed will stay, but SPARK GUI will stop working until SPARK is reinstalled.",
    selfUpdateConfirmTitle: "Update SPARK GUI to {version}?",
    selfUpdateConfirmBody:
      "SPARK GUI needs to close while SPARK installs the update. It will restart automatically once finished.",
    selfUninstallConfirmTitle: "Uninstall SPARK GUI?",
    selfUninstallConfirmBody:
      "SPARK GUI will close and SPARK will remove it from this computer. Your installed products and settings will stay.",
    selfInstallConfirmTitle: "Install SPARK GUI {version}?",
    selfInstallConfirmBody:
      "SPARK GUI will close while SPARK installs version {version}, then relaunch automatically.",
    busyNotice: "Another SPARK operation is currently running.",
    errorPrefix: "Error",
    dismiss: "Dismiss",
    aboutTitle: "About SPARK GUI",
    aboutGuiVersion: "SPARK GUI",
    aboutCliVersion: "SPARK (CLI)",
    aboutReleaseDate: "Release date",
    aboutDateUnknown: "Unavailable",
    aboutNotInstalled: "Not installed",
    aboutCopyright: "Copyright © 2026–2027 KekkoTech Software",
    aboutLicense: "Licensed under GPL-2.0-only",
    aboutOpenSite: "Open kekko.tech/spark",
    aboutButton: "About",
    appearanceTitle: "Appearance & Language",
    appearanceDesc: "Choose the interface language and color theme.",
    languageLabel: "Language",
    themeLabel: "Theme",
    onboardingTitle: "Welcome to SPARK GUI",
    onboardingSubtitle:
      "Set up your language, appearance, and automatic updates in one place. You can change these anytime in Settings.",
    onboardingLanguageTitle: "Language",
    onboardingThemeTitle: "Theme",
    onboardingUpdatesTitle: "Background & automatic updates",
    onboardingUpdatesDesc:
      "Keep your KekkoTech programs up to date automatically at login and every {minutes} minutes.",
    onboardingSkip: "Skip",
    onboardingStart: "Get started",
    onboardingSaving: "Saving...",
  },
  it: {
    appSubtitle: "Pacchetti e Release",
    navProducts: "Prodotti",
    navSettings: "Impostazioni",
    navActivity: "Attività",
    guiLabel: "GUI",
    cliLabel: "CLI",
    visitWebsite: "kekko.tech/spark",
    themeLight: "Chiaro",
    themeDark: "Scuro",
    missingTitle: "SPARK CLI necessaria",
    missingBody:
      "SPARK GUI gestisce le applicazioni KekkoTech tramite il comando ufficiale SPARK. Installa SPARK una sola volta, poi torna qui.",
    copyCommand: "Copia comando",
    copied: "Copiato",
    checkAgain: "Ricontrolla",
    installHintUnix: "Esegui questo comando nel Terminale (macOS / Linux):",
    installHintWin: "Esegui questo comando in PowerShell (Windows 10/11):",
    productsTitle: "Prodotti",
    productsSubtitle: "Installa, aggiorna e cambia versione del software KekkoTech.",
    filterAll: "Tutti",
    filterInstalled: "Installati",
    filterUpdates: "Aggiornamenti",
    betaToggle: "Pre-release",
    refresh: "Aggiorna",
    refreshing: "Controllo...",
    updateAll: "Aggiorna tutto",
    legacyCliBanner:
      "Stai usando una versione precedente di SPARK CLI. Aggiorna SPARK per abilitare la comunicazione JSON.",
    legacyCliAction: "Aggiorna SPARK",
    selfUpdateTitle: "Aggiornamento SPARK GUI disponibile",
    selfUpdateDesc: "Chiudi SPARK GUI e installa la versione {version} automaticamente.",
    selfUpdateButton: "Chiudi e aggiorna",
    statusUpToDate: "Aggiornato",
    statusUpdateAvailable: "Aggiornamento disponibile",
    statusNotInstalled: "Non installato",
    statusError: "Errore",
    kindApp: "App",
    kindCrate: "CLI",
    kindSpark: "Core",
    actionInstall: "Installa",
    actionUpdate: "Aggiorna",
    actionVersions: "Versioni",
    actionUninstall: "Disinstalla",
    emptyFiltered: "Nessun prodotto corrisponde a questo filtro.",
    loadingProducts: "Controllo delle versioni installate e pubblicate...",
    settingsTitle: "Impostazioni",
    settingsSubtitle: "Configura i controlli in background e gli aggiornamenti automatici.",
    autorunTitle: "Controlli in background",
    autorunDesc:
      "Avvia SPARK automaticamente all'accesso e ogni {minutes} minuti per aggiornare i prodotti attivi.",
    autoupdateTitle: "Aggiornamenti automatici",
    autoupdateDesc:
      "Scegli quali prodotti SPARK aggiorna in background. L'opzione Pre-release include anche le versioni di prova (beta e RC).",
    autoupdateLabel: "Auto-aggiornamento",
    autoupdateBetaLabel: "Pre-release",
    passwordNote:
      "Richiede la password di amministratore su questo sistema — saltato nei controlli in background.",
    logTitle: "Registro in background",
    logEmpty: "Nessun registro di esecuzione in background.",
    logRefresh: "Ricarica log",
    activityTitle: "Attività",
    activitySubtitle: "Output in tempo reale e cronologia dei comandi SPARK.",
    activityEmpty: "Nessun comando eseguito finora.",
    activityRunning: "In corso",
    activitySuccess: "Completato",
    activityError: "Errore",
    activityCopy: "Copia output",
    activityClear: "Pulisci cronologia",
    activityView: "Apri log",
    versionsTitle: "Versioni di {name}",
    versionsShowPre: "Mostra Pre-release",
    versionsCurrent: "Installata",
    versionsStable: "Stabile",
    versionsPre: "Pre-release",
    versionsInstall: "Installa",
    versionsEmpty: "Nessuna versione trovata.",
    versionsLoading: "Caricamento versioni pubblicate...",
    versionsDowngradeWarn: "Chiudi e installa {version}",
    close: "Chiudi",
    cancel: "Annulla",
    confirm: "Conferma",
    uninstallTitle: "Disinstallare {name}?",
    uninstallBody:
      "L'applicazione verrà rimossa da questo computer. I tuoi dati e le impostazioni resteranno intatti.",
    uninstallSparkTitle: "Disinstallare SPARK CLI?",
    uninstallSparkBody:
      "Questa operazione rimuove SPARK stesso e disattiva gli aggiornamenti in background. Le app già installate resteranno, ma SPARK GUI smetterà di funzionare finché SPARK non verrà reinstallato.",
    selfUpdateConfirmTitle: "Aggiornare SPARK GUI alla {version}?",
    selfUpdateConfirmBody:
      "SPARK GUI deve chiudersi mentre SPARK installa l'aggiornamento. Si riavvierà automaticamente al termine.",
    selfUninstallConfirmTitle: "Disinstallare SPARK GUI?",
    selfUninstallConfirmBody:
      "SPARK GUI si chiuderà e SPARK la rimuoverà da questo computer. I prodotti installati e le impostazioni resteranno.",
    selfInstallConfirmTitle: "Installare SPARK GUI {version}?",
    selfInstallConfirmBody:
      "SPARK GUI si chiuderà mentre SPARK installa la versione {version}, poi si riavvierà automaticamente.",
    busyNotice: "Un'altra operazione SPARK è già in corso.",
    errorPrefix: "Errore",
    dismiss: "Chiudi",
    aboutTitle: "Informazioni su SPARK GUI",
    aboutGuiVersion: "SPARK GUI",
    aboutCliVersion: "SPARK (CLI)",
    aboutReleaseDate: "Data versione",
    aboutDateUnknown: "Non disponibile",
    aboutNotInstalled: "Non installata",
    aboutCopyright: "Copyright © 2026–2027 KekkoTech Software",
    aboutLicense: "Licenza GPL-2.0-only",
    aboutOpenSite: "Apri kekko.tech/spark",
    aboutButton: "Info",
    appearanceTitle: "Aspetto e lingua",
    appearanceDesc: "Scegli la lingua dell'interfaccia e il tema colore.",
    languageLabel: "Lingua",
    themeLabel: "Tema",
    onboardingTitle: "Benvenuto in SPARK GUI",
    onboardingSubtitle:
      "Imposta lingua, aspetto e aggiornamenti automatici in un unico passaggio. Potrai modificare tutto in qualsiasi momento dalle Impostazioni.",
    onboardingLanguageTitle: "Lingua",
    onboardingThemeTitle: "Tema",
    onboardingUpdatesTitle: "Background e aggiornamenti automatici",
    onboardingUpdatesDesc:
      "Mantieni aggiornati automaticamente i programmi KekkoTech all'accesso e ogni {minutes} minuti.",
    onboardingSkip: "Salta",
    onboardingStart: "Inizia",
    onboardingSaving: "Salvataggio...",
  },
} as const;

export type MessageKey = keyof typeof MESSAGES.en;

export function detectLocale(): Locale {
  if (typeof window !== "undefined") {
    const saved = window.localStorage.getItem("spark-gui-locale");
    if (saved === "en" || saved === "it") return saved;
  }
  if (typeof navigator !== "undefined") {
    return navigator.language.toLowerCase().startsWith("it") ? "it" : "en";
  }
  return "en";
}

export function formatMessage(
  locale: Locale,
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  let text: string = MESSAGES[locale][key];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(`{${k}}`, String(v));
    }
  }
  return text;
}

export function formatReleaseDate(
  isoDate: string | null | undefined,
  locale: Locale,
): string | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat(locale === "it" ? "it-IT" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}
