export type Locale =
  | 'zh-CN'
  | 'zh-TW'
  | 'en'
  | 'ja'
  | 'ko'
  | 'es'
  | 'fr'
  | 'de'
  | 'pt-BR'
  | 'ru'
  | 'it'
  | 'vi'
  | 'th'
  | 'id'
  | 'ar';

export interface LocaleMeta {
  id: Locale;
  label: string;
  rtl?: boolean;
}

export const SUPPORTED_LOCALES: readonly LocaleMeta[] = [
  { id: 'zh-CN', label: '简体中文' },
  { id: 'zh-TW', label: '繁體中文' },
  { id: 'en', label: 'English' },
  { id: 'ja', label: '日本語' },
  { id: 'ko', label: '한국어' },
  { id: 'es', label: 'Español' },
  { id: 'fr', label: 'Français' },
  { id: 'de', label: 'Deutsch' },
  { id: 'pt-BR', label: 'Português' },
  { id: 'ru', label: 'Русский' },
  { id: 'it', label: 'Italiano' },
  { id: 'vi', label: 'Tiếng Việt' },
  { id: 'th', label: 'ไทย' },
  { id: 'id', label: 'Bahasa Indonesia' },
  { id: 'ar', label: 'العربية', rtl: true },
];

export interface MessageBundle {
  noDraft: string;
  noDraftTitle: string;
  connLive: string;
  connLiveTitle: string;
  connConnecting: string;
  connConnectingTitle: string;
  connOffline: string;
  connOfflineTitle: string;
  emptyTitle: string;
  emptySubtitle: string;
  emptyPlaceholder: string;
  loadBtn: string;
  playTitle: string;
  muteTitle: string;
  curtainTitle: string;
  applyNow: string;
  applyNowSending: string;
  applyNowTitle: string;
  notesCount: (n: number) => string;
  notesHeader: (n: number) => string;
  clearAll: string;
  clearConfirmPrompt: string;
  confirm: string;
  close: string;
  delete: string;
  cancel: string;
  save: string;
  noteDialogLabel: string;
  notePlaceholder: string;
  shapePin: string;
  shapeRect: string;
  shapeLasso: string;
  shapeTimeline: string;
  geoCenter: (cx: number, cy: number, rw: number, rh: number) => string;
  fxPrefix: string;
  trPrefix: string;
  clickToNoteFx: (label: string) => string;
  bypassedLabel: (label: string) => string;
  clickToNoteTr: (label: string, durMs: number) => string;
  statusAwaiting: string;
  statusEditingCount: (n: number, clock: string) => string;
  statusEditingGeneric: (clock: string) => string;
  statusStale: (clock: string) => string;
  toastUpdated: string;
  toastSentAgy: (n: number) => string;
  toastSendFailed: (err: string) => string;
  toastCopied: (n: number) => string;
  toastSyncedFallback: (n: number) => string;
  triggerPrompt: (n: number, draftPath: string) => string;
  langToggleTitle: string;
  previewBadge: (res: string, fps: number) => string;
  previewBadgeTitle: (cw: number, ch: number) => string;
  previewSettingsHeader: string;
  previewSettingsHint: string;
  previewResLabel: string;
  previewResOriginal: string;
  previewFpsLabel: string;
  exportBtn: string;
  exportBtnProgress: (pct: number) => string;
  exportTitle: string;
  exportPresetsLabel: string;
  exportMoreToggle: string;
  exportMoreHint: string;
  exportResetDefaults: string;
  exportCopyPath: string;
  exportCopied: string;
  audioOnlyTag: string;
  exportOutputPathLabel: string;
  exportOutputPathPlaceholder: string;
  exportBrowseBtn: string;
  exportUnsupportedTag: string;
  exportIncompatibleTag: string;
  exportResLabel: string;
  exportResMatch: string;
  exportFpsLabel: string;
  exportCodecLabel: string;
  exportQualityLabel: string;
  exportFormatLabel: string;
  exportSubLabel: string;
  exportSubBurnIn: string;
  exportSubSoft: string;
  exportSubNone: string;
  exportSidecarLabel: string;
  exportSidecarNone: string;
  exportFollowPreset: string;
  exportQualityLow: string;
  exportQualityStandard: string;
  exportQualityHigh: string;
  exportQualityUltra: string;
  exportStartBtn: string;
  exportCancelBtn: string;
  exportRunning: (pct: number) => string;
  exportDone: string;
  exportDoneDetail: (clock: string, elapsed: string) => string;
  exportCancelled: string;
  exportFailed: (err: string) => string;
  codecNoAlpha: string;
  codecAlphaMacOnly: string;
  codecAlphaWebm: string;
  codecAlphaProres: string;
  srcFps: string;
  nativeSize: string;
  draftViewerTitle: string;
  draftReadOnlyTag: string;
  draftCopyJson: string;
  draftLoading: string;
  draftLoadFailed: (err: string) => string;
  draftBadgeClickHint: string;
}
