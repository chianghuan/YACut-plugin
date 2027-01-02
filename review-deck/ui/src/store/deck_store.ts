import { create } from 'zustand';
import { getLocale, type Locale, setLocale as setI18nLocale } from '../i18n';
import type {
  DraftJsonMessage,
  ExportCapabilitiesMessage,
  ExportStatusMessage,
  HistoryEntry,
  HistoryListMessage,
  PreviewStateMessage,
  TimelineMessage,
} from '../protocol';
import type { ReviewStickyNote } from '../sticky_notes_types';
import type { ConnectionStatus } from '../ws_client';

export const RECENT_DRAFTS_STORAGE_KEY = 'yacut.reviewDeck.recentDrafts.v1';
export const MAX_RECENT_DRAFTS = 5;

export type AgentStatusMode = 'idle' | 'awaiting' | 'editing' | 'stale';
export type DeckTheme = 'system' | 'dark' | 'light';

export interface AgentStatusState {
  mode: AgentStatusMode;
  startedAt: number;
  noteCount: number;
}

export interface DraftJsonState {
  loading: boolean;
  draftPath: string;
  content: string;
  error: string | null;
}

export interface HistoryState {
  loading: boolean;
  restoring: boolean;
  cursor: number;
  maxEntries: number;
  canUndo: boolean;
  canRedo: boolean;
  entries: HistoryEntry[];
  error: string | null;
}

export interface ToastState {
  id: number;
  message: string;
}

export interface BrowseSavePathState {
  seq: number;
  path: string;
  cancelled: boolean;
}

export interface DeckState {
  connectionStatus: ConnectionStatus;
  connectionDetail: string;
  hasBeenOffline: boolean;
  isMcpHost: boolean;
  hasRetryTarget: boolean;
  serverState: PreviewStateMessage | null;
  timeline: TimelineMessage | null;
  lastLoadedDraftPath: string;
  activeWorkspacePath: string;
  workspaceNotice: string;
  loadError: string;
  switcherOpen: boolean;
  recentDrafts: string[];
  notes: ReviewStickyNote[];
  notesDrawerOpen: boolean;
  historyDrawerOpen: boolean;
  history: HistoryState;
  exportPopoverOpen: boolean;
  exportStatus: ExportStatusMessage;
  exportCapabilities: ExportCapabilitiesMessage | null;
  browseSavePathResult: BrowseSavePathState | null;
  draftViewerOpen: boolean;
  draftJson: DraftJsonState;
  reloadError: string | null;
  errorBanner: string | null;
  agentStatus: AgentStatusState;
  toast: ToastState | null;
  locale: Locale;
  theme: DeckTheme;
}

export interface DeckActions {
  setConnectionStatus: (status: ConnectionStatus, detail?: string) => void;
  setHostFlags: (flags: { isMcpHost?: boolean; hasRetryTarget?: boolean }) => void;
  applyServerState: (state: PreviewStateMessage) => void;
  setTimeline: (timeline: TimelineMessage | null) => void;
  setActiveWorkspace: (workspacePath: string, notice?: string) => void;
  clearWorkspace: () => void;
  setLoadError: (error: string) => void;
  setSwitcherOpen: (open: boolean) => void;
  toggleSwitcher: () => void;
  recordRecentDraft: (draftPath: string) => void;
  removeRecentDraft: (draftPath: string) => void;
  setNotes: (notes: ReviewStickyNote[]) => void;
  setNotesDrawerOpen: (open: boolean) => void;
  toggleNotesDrawer: () => void;
  setHistoryDrawerOpen: (open: boolean) => void;
  toggleHistoryDrawer: () => void;
  setHistoryLoading: () => void;
  setHistoryRestoring: (restoring: boolean) => void;
  applyHistoryList: (msg: HistoryListMessage) => void;
  clearHistory: () => void;
  setExportPopoverOpen: (open: boolean) => void;
  toggleExportPopover: () => void;
  setExportStatus: (status: ExportStatusMessage) => void;
  setExportCapabilities: (caps: ExportCapabilitiesMessage) => void;
  setBrowseSavePathResult: (path: string, cancelled: boolean) => void;
  setDraftViewerOpen: (open: boolean) => void;
  setDraftJsonLoading: () => void;
  applyDraftJson: (msg: DraftJsonMessage) => void;
  setReloadError: (error: string | null) => void;
  setErrorBanner: (error: string | null) => void;
  setAgentStatus: (mode: AgentStatusMode, noteCount?: number) => void;
  resetAgentStatus: () => void;
  showToast: (message: string) => void;
  clearToast: () => void;
  setLocale: (locale: Locale) => void;
  syncLocaleFromI18n: (locale: Locale) => void;
  setTheme: (theme: DeckTheme) => void;
}

export type DeckStore = DeckState & DeckActions;

export function readRecentDraftsFromStorage(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_DRAFTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, MAX_RECENT_DRAFTS);
  } catch {
    return [];
  }
}

function writeRecentDraftsToStorage(paths: string[]): void {
  try {
    window.localStorage.setItem(
      RECENT_DRAFTS_STORAGE_KEY,
      JSON.stringify(paths.slice(0, MAX_RECENT_DRAFTS)),
    );
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

function detectInitialTheme(): DeckTheme {
  if (typeof document === 'undefined') return 'system';
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr === 'dark' || attr === 'light') return attr;
  return 'system';
}

const INITIAL_EXPORT_STATUS: ExportStatusMessage = {
  type: 'export_status',
  state: 'idle',
  progress: 0,
};

const INITIAL_HISTORY_STATE: HistoryState = {
  loading: false,
  restoring: false,
  cursor: 0,
  maxEntries: 50,
  canUndo: false,
  canRedo: false,
  entries: [],
  error: null,
};

let toastCounter = 0;
let browseSaveSeq = 0;

export const selectHasPlayableDraft = (state: Pick<DeckState, 'serverState'>): boolean =>
  Boolean(state.serverState?.loaded && (state.serverState.duration_ns || 0) > 0);

export const selectIsWorkspaceReady = (
  state: Pick<DeckState, 'serverState' | 'activeWorkspacePath'>,
): boolean => !selectHasPlayableDraft(state) && Boolean(state.activeWorkspacePath);

export const selectIsBlankBackgroundOnlyDraft = (
  state: Pick<DeckState, 'serverState' | 'timeline'>,
): boolean => {
  if (!selectHasPlayableDraft(state)) return false;
  const tracks = state.timeline?.tracks;
  if (tracks?.length !== 1) return false;
  const track = tracks[0];
  if (track?.clips.length !== 1) return false;
  const clip = track.clips[0];
  if (!clip) return false;
  const isBgMistAsset = clip.asset === 'bg_mist';
  const isBgTrackGenerator =
    track.id === 'v_bg' && (clip.type === 'graphic' || clip.type === 'generator');
  return isBgMistAsset || isBgTrackGenerator;
};

export const useDeckStore = create<DeckStore>((set) => ({
  connectionStatus: 'connecting',
  connectionDetail: '',
  hasBeenOffline: false,
  isMcpHost: false,
  hasRetryTarget: false,
  serverState: null,
  timeline: null,
  lastLoadedDraftPath: '',
  activeWorkspacePath: '',
  workspaceNotice: '',
  loadError: '',
  switcherOpen: false,
  recentDrafts: typeof window !== 'undefined' ? readRecentDraftsFromStorage() : [],
  notes: [],
  notesDrawerOpen: false,
  historyDrawerOpen: false,
  history: INITIAL_HISTORY_STATE,
  exportPopoverOpen: false,
  exportStatus: INITIAL_EXPORT_STATUS,
  exportCapabilities: null,
  browseSavePathResult: null,
  draftViewerOpen: false,
  draftJson: {
    loading: false,
    draftPath: '',
    content: '',
    error: null,
  },
  reloadError: null,
  errorBanner: null,
  agentStatus: {
    mode: 'idle',
    startedAt: 0,
    noteCount: 0,
  },
  toast: null,
  locale: getLocale(),
  theme: detectInitialTheme(),

  setConnectionStatus: (status, detail = '') =>
    set((state) => ({
      connectionStatus: status,
      connectionDetail: detail,
      hasBeenOffline:
        status === 'disconnected' ? true : status === 'connected' ? false : state.hasBeenOffline,
      ...(status === 'disconnected'
        ? {
            timeline: null,
            reloadError: null,
            historyDrawerOpen: false,
            history: INITIAL_HISTORY_STATE,
            agentStatus: { mode: 'idle', startedAt: 0, noteCount: 0 },
          }
        : {}),
    })),

  setHostFlags: (flags) =>
    set((state) => ({
      isMcpHost: flags.isMcpHost ?? state.isMcpHost,
      hasRetryTarget: flags.hasRetryTarget ?? state.hasRetryTarget,
    })),

  applyServerState: (next) =>
    set((state) => {
      const hasPlayable = next.loaded && (next.duration_ns || 0) > 0;
      const cleanErr =
        next.error?.trim() && next.error.trim() !== 'No draft loaded' ? next.error.trim() : '';

      if (hasPlayable && next.draft_path.trim()) {
        const normalizedDraft = next.draft_path.trim();
        const draftChanged = normalizedDraft !== state.lastLoadedDraftPath;

        if (state.switcherOpen) {
          if (cleanErr) {
            return {
              serverState: next,
              loadError: cleanErr,
            };
          }
          if (!draftChanged) {
            // Periodic playback heartbeat for the same draft — keep switcher open.
            return { serverState: next };
          }
        }

        const recentDrafts = [
          normalizedDraft,
          ...state.recentDrafts.filter((p) => p !== normalizedDraft),
        ].slice(0, MAX_RECENT_DRAFTS);
        writeRecentDraftsToStorage(recentDrafts);

        return {
          serverState: next,
          lastLoadedDraftPath: normalizedDraft,
          loadError: '',
          workspaceNotice: '',
          switcherOpen: false,
          recentDrafts,
        };
      }

      if (next.loaded && !hasPlayable) {
        const ws = next.resource_root.trim() || next.draft_path.trim() || state.activeWorkspacePath;
        return {
          serverState: next,
          timeline: null,
          activeWorkspacePath: ws,
          loadError: '',
          workspaceNotice: cleanErr,
          switcherOpen: false,
          exportPopoverOpen: false,
          draftViewerOpen: false,
          historyDrawerOpen: false,
        };
      }

      // !next.loaded
      return {
        serverState: next,
        timeline: null,
        loadError: cleanErr,
        reloadError: null,
        exportPopoverOpen: false,
        draftViewerOpen: false,
        historyDrawerOpen: false,
        history: INITIAL_HISTORY_STATE,
      };
    }),

  setTimeline: (timeline) => set({ timeline }),

  setActiveWorkspace: (workspacePath, notice = '') =>
    set({
      activeWorkspacePath: workspacePath.trim(),
      workspaceNotice: notice,
      loadError: '',
    }),

  clearWorkspace: () =>
    set({
      timeline: null,
      activeWorkspacePath: '',
      workspaceNotice: '',
      loadError: '',
      switcherOpen: false,
    }),

  setLoadError: (error) => set({ loadError: error }),

  setSwitcherOpen: (open) =>
    set((state) => {
      if (open && !selectHasPlayableDraft(state)) return state;
      return {
        switcherOpen: open,
        ...(open ? { activeWorkspacePath: '', workspaceNotice: '', loadError: '' } : {}),
      };
    }),

  toggleSwitcher: () =>
    set((state) => {
      if (state.switcherOpen) {
        return { switcherOpen: false };
      }
      if (!selectHasPlayableDraft(state)) return state;
      return {
        switcherOpen: true,
        activeWorkspacePath: '',
        workspaceNotice: '',
        loadError: '',
      };
    }),

  recordRecentDraft: (draftPath) =>
    set((state) => {
      const trimmed = draftPath.trim();
      if (!trimmed) return state;
      const next = [trimmed, ...state.recentDrafts.filter((p) => p !== trimmed)].slice(
        0,
        MAX_RECENT_DRAFTS,
      );
      writeRecentDraftsToStorage(next);
      return { recentDrafts: next };
    }),

  removeRecentDraft: (draftPath) =>
    set((state) => {
      const next = state.recentDrafts.filter((p) => p !== draftPath);
      writeRecentDraftsToStorage(next);
      return { recentDrafts: next };
    }),

  setNotes: (notes) =>
    set((state) => ({
      notes,
      ...(notes.length === 0 && state.agentStatus.mode !== 'idle'
        ? { agentStatus: { mode: 'idle', startedAt: 0, noteCount: 0 } }
        : {}),
    })),

  setNotesDrawerOpen: (open) =>
    set((state) => ({
      notesDrawerOpen: open,
      ...(open && state.historyDrawerOpen ? { historyDrawerOpen: false } : {}),
    })),
  toggleNotesDrawer: () =>
    set((state) => ({
      notesDrawerOpen: !state.notesDrawerOpen,
      ...(!state.notesDrawerOpen ? { historyDrawerOpen: false } : {}),
    })),

  setHistoryDrawerOpen: (open) =>
    set((state) => ({
      historyDrawerOpen: open,
      ...(open && state.notesDrawerOpen ? { notesDrawerOpen: false } : {}),
    })),
  toggleHistoryDrawer: () =>
    set((state) => ({
      historyDrawerOpen: !state.historyDrawerOpen,
      ...(!state.historyDrawerOpen ? { notesDrawerOpen: false } : {}),
    })),
  setHistoryLoading: () =>
    set((state) => ({
      history: { ...state.history, loading: true, error: null },
    })),
  setHistoryRestoring: (restoring) =>
    set((state) => ({
      history: { ...state.history, restoring },
    })),
  applyHistoryList: (msg) =>
    set((state) => {
      if (!msg.ok) {
        return {
          history: {
            ...state.history,
            loading: false,
            restoring: false,
            error: msg.error || 'Failed to load history',
          },
        };
      }
      return {
        history: {
          loading: false,
          restoring: false,
          cursor: msg.cursor ?? 0,
          maxEntries: msg.max_entries ?? 50,
          canUndo: Boolean(msg.can_undo),
          canRedo: Boolean(msg.can_redo),
          entries: Array.isArray(msg.entries) ? msg.entries : [],
          error: null,
        },
      };
    }),
  clearHistory: () => set({ history: INITIAL_HISTORY_STATE }),

  setExportPopoverOpen: (open) => set({ exportPopoverOpen: open }),
  toggleExportPopover: () => set((state) => ({ exportPopoverOpen: !state.exportPopoverOpen })),

  setExportStatus: (exportStatus) => set({ exportStatus }),
  setExportCapabilities: (exportCapabilities) => set({ exportCapabilities }),
  setBrowseSavePathResult: (path, cancelled) => {
    browseSaveSeq += 1;
    set({ browseSavePathResult: { seq: browseSaveSeq, path, cancelled } });
  },

  setDraftViewerOpen: (open) => set({ draftViewerOpen: open }),
  setDraftJsonLoading: () =>
    set((state) => ({
      draftJson: { ...state.draftJson, loading: true, error: null },
    })),
  applyDraftJson: (msg) =>
    set((state) => ({
      draftJson: {
        loading: false,
        draftPath: msg.draft_path || state.draftJson.draftPath,
        content: msg.content || '',
        error: msg.error,
      },
    })),

  setReloadError: (reloadError) => set({ reloadError }),
  setErrorBanner: (errorBanner) => set({ errorBanner }),

  setAgentStatus: (mode, noteCount) =>
    set((state) => {
      if (mode === 'idle') {
        return { agentStatus: { mode: 'idle', startedAt: 0, noteCount: 0 } };
      }
      const preserveStart = mode === 'editing' && state.agentStatus.mode === 'editing';
      return {
        agentStatus: {
          mode,
          startedAt: preserveStart ? state.agentStatus.startedAt : Date.now(),
          noteCount:
            typeof noteCount === 'number' && noteCount > 0
              ? noteCount
              : state.agentStatus.noteCount,
        },
      };
    }),

  resetAgentStatus: () => set({ agentStatus: { mode: 'idle', startedAt: 0, noteCount: 0 } }),

  showToast: (message) => {
    toastCounter += 1;
    set({ toast: { id: toastCounter, message } });
  },

  clearToast: () => set({ toast: null }),

  setLocale: (locale) => {
    setI18nLocale(locale);
    set({ locale });
  },

  syncLocaleFromI18n: (locale) => set({ locale }),

  setTheme: (theme) => {
    if (typeof document !== 'undefined') {
      if (theme === 'system') {
        document.documentElement.removeAttribute('data-theme');
      } else {
        document.documentElement.setAttribute('data-theme', theme);
      }
    }
    set({ theme });
  },
}));
