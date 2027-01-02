import { beforeEach, describe, expect, it } from 'vitest';
import type { PreviewStateMessage, TimelineMessage } from '../protocol';
import {
  MAX_RECENT_DRAFTS,
  RECENT_DRAFTS_STORAGE_KEY,
  readRecentDraftsFromStorage,
  selectHasPlayableDraft,
  selectIsBlankBackgroundOnlyDraft,
  selectIsWorkspaceReady,
  useDeckStore,
} from './deck_store';

function makeState(overrides: Partial<PreviewStateMessage> = {}): PreviewStateMessage {
  return {
    type: 'state',
    loaded: false,
    draft_path: '',
    resource_root: '',
    duration_ns: 0,
    fps: 30,
    width: 1920,
    height: 1080,
    state: 'stopped',
    pts_ns: 0,
    volume: 1,
    muted: false,
    error: null,
    ...overrides,
  };
}

describe('useDeckStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useDeckStore.setState({
      connectionStatus: 'connecting',
      connectionDetail: '',
      hasBeenOffline: false,
      serverState: null,
      timeline: null,
      lastLoadedDraftPath: '',
      activeWorkspacePath: '',
      workspaceNotice: '',
      loadError: '',
      switcherOpen: false,
      recentDrafts: [],
      exportPopoverOpen: false,
      draftViewerOpen: false,
      reloadError: null,
      errorBanner: null,
      agentStatus: { mode: 'idle', startedAt: 0, noteCount: 0 },
    });
  });

  it('(a) maintains offline <-> connecting flicker-free stability via hasBeenOffline', () => {
    expect(useDeckStore.getState().hasBeenOffline).toBe(false);

    // Initial connecting does not mark offline
    useDeckStore.getState().setConnectionStatus('connecting', 'Initial connect');
    expect(useDeckStore.getState().hasBeenOffline).toBe(false);

    // Going disconnected latches hasBeenOffline = true and clears transient agent/reload state
    useDeckStore.getState().setReloadError('stale reload error');
    useDeckStore.getState().setAgentStatus('editing', 2);
    useDeckStore.getState().setConnectionStatus('disconnected', 'Server disconnected');
    expect(useDeckStore.getState().hasBeenOffline).toBe(true);
    expect(useDeckStore.getState().reloadError).toBeNull();
    expect(useDeckStore.getState().agentStatus.mode).toBe('idle');

    // Auto-reconnect cycling back to connecting keeps hasBeenOffline = true (no flicker)
    useDeckStore.getState().setConnectionStatus('connecting', 'Retrying...');
    expect(useDeckStore.getState().hasBeenOffline).toBe(true);
    useDeckStore.getState().setConnectionStatus('disconnected', 'Still offline');
    expect(useDeckStore.getState().hasBeenOffline).toBe(true);
    useDeckStore.getState().setConnectionStatus('connecting', 'Retrying again...');
    expect(useDeckStore.getState().hasBeenOffline).toBe(true);

    // Only a successful connection clears hasBeenOffline
    useDeckStore.getState().setConnectionStatus('connected');
    expect(useDeckStore.getState().hasBeenOffline).toBe(false);
  });

  it('(b) preserves active draft and keeps switcher/empty state open on invalid .json error', () => {
    // 1. Empty state: invalid .json error stays in empty state with loadError set
    useDeckStore.getState().applyServerState(
      makeState({
        loaded: false,
        error: 'Invalid draft JSON: unexpected token',
      }),
    );
    expect(selectHasPlayableDraft(useDeckStore.getState())).toBe(false);
    expect(useDeckStore.getState().loadError).toBe('Invalid draft JSON: unexpected token');

    // 2. Active draft + switcher open: invalid .json error keeps switcher open and active draft intact
    useDeckStore.getState().applyServerState(
      makeState({
        loaded: true,
        draft_path: '/tmp/valid.json',
        duration_ns: 4_000_000_000,
      }),
    );
    useDeckStore.getState().setSwitcherOpen(true);
    expect(useDeckStore.getState().switcherOpen).toBe(true);

    useDeckStore.getState().applyServerState(
      makeState({
        loaded: true,
        draft_path: '/tmp/valid.json',
        duration_ns: 4_000_000_000,
        error: 'Failed to parse /tmp/broken.json',
      }),
    );

    const state = useDeckStore.getState();
    expect(selectHasPlayableDraft(state)).toBe(true);
    expect(state.switcherOpen).toBe(true);
    expect(state.lastLoadedDraftPath).toBe('/tmp/valid.json');
    expect(state.serverState?.draft_path).toBe('/tmp/valid.json');
    expect(state.loadError).toBe('Failed to parse /tmp/broken.json');
  });

  it('(c) treats empty workspace (loaded: true, duration_ns: 0) as workspace ready, not playable', () => {
    useDeckStore.getState().setExportPopoverOpen(true);
    useDeckStore.getState().setDraftViewerOpen(true);

    useDeckStore.getState().applyServerState(
      makeState({
        loaded: true,
        draft_path: '/tmp/workspace/draft.json',
        resource_root: '/tmp/workspace',
        duration_ns: 0,
        error: 'Workspace has no clips yet',
      }),
    );

    const state = useDeckStore.getState();
    expect(selectHasPlayableDraft(state)).toBe(false);
    expect(selectIsWorkspaceReady(state)).toBe(true);
    expect(state.activeWorkspacePath).toBe('/tmp/workspace');
    expect(state.workspaceNotice).toBe('Workspace has no clips yet');
    expect(state.loadError).toBe('');
    expect(state.exportPopoverOpen).toBe(false);
    expect(state.draftViewerOpen).toBe(false);
  });

  it('(d) keeps switcher open on 100ms playback heartbeat for same draft and closes on draft change', () => {
    useDeckStore.getState().applyServerState(
      makeState({
        loaded: true,
        draft_path: '/tmp/a.json',
        duration_ns: 2_000_000_000,
      }),
    );
    useDeckStore.getState().setSwitcherOpen(true);
    expect(useDeckStore.getState().switcherOpen).toBe(true);

    // Simulated 100ms playback heartbeats for the same draft_path
    for (let tick = 1; tick <= 5; tick += 1) {
      useDeckStore.getState().applyServerState(
        makeState({
          loaded: true,
          draft_path: '/tmp/a.json',
          duration_ns: 2_000_000_000,
          state: 'playing',
          pts_ns: tick * 100_000_000,
        }),
      );
      expect(useDeckStore.getState().switcherOpen).toBe(true);
      expect(useDeckStore.getState().serverState?.pts_ns).toBe(tick * 100_000_000);
    }

    // Loading a different draft_path closes switcher and updates lastLoadedDraftPath
    useDeckStore.getState().applyServerState(
      makeState({
        loaded: true,
        draft_path: '/tmp/b.json',
        duration_ns: 3_000_000_000,
      }),
    );
    expect(useDeckStore.getState().switcherOpen).toBe(false);
    expect(useDeckStore.getState().lastLoadedDraftPath).toBe('/tmp/b.json');
  });

  it('(e) unloading workspace resets activeWorkspacePath and unloaded serverState', () => {
    useDeckStore.getState().setActiveWorkspace('/tmp/ws', 'Ready');
    useDeckStore.getState().applyServerState(
      makeState({
        loaded: true,
        resource_root: '/tmp/ws',
        duration_ns: 0,
      }),
    );
    expect(selectIsWorkspaceReady(useDeckStore.getState())).toBe(true);

    // Client clears workspace and sends unload; server replies with loaded: false
    useDeckStore.getState().clearWorkspace();
    useDeckStore.getState().applyServerState(
      makeState({
        loaded: false,
        draft_path: '',
        resource_root: '',
        duration_ns: 0,
        error: 'No draft loaded',
      }),
    );

    const state = useDeckStore.getState();
    expect(state.activeWorkspacePath).toBe('');
    expect(state.workspaceNotice).toBe('');
    expect(state.loadError).toBe('');
    expect(state.switcherOpen).toBe(false);
    expect(state.serverState?.loaded).toBe(false);
    expect(selectIsWorkspaceReady(state)).toBe(false);
    expect(selectHasPlayableDraft(state)).toBe(false);
  });

  it('(f) deduplicates recent drafts, promotes re-opened draft, and enforces max-5 cap', () => {
    expect(selectHasPlayableDraft(useDeckStore.getState())).toBe(false);

    for (let i = 1; i <= 7; i += 1) {
      useDeckStore.getState().applyServerState(
        makeState({
          loaded: true,
          draft_path: `/tmp/draft-${i}.json`,
          duration_ns: 5_000_000_000,
        }),
      );
    }

    let state = useDeckStore.getState();
    expect(selectHasPlayableDraft(state)).toBe(true);
    expect(state.recentDrafts).toHaveLength(MAX_RECENT_DRAFTS);
    expect(state.recentDrafts).toEqual([
      '/tmp/draft-7.json',
      '/tmp/draft-6.json',
      '/tmp/draft-5.json',
      '/tmp/draft-4.json',
      '/tmp/draft-3.json',
    ]);

    // Re-opening an existing recent draft deduplicates and moves it to the front
    useDeckStore.getState().applyServerState(
      makeState({
        loaded: true,
        draft_path: '/tmp/draft-4.json',
        duration_ns: 5_000_000_000,
      }),
    );
    state = useDeckStore.getState();
    expect(state.recentDrafts).toHaveLength(MAX_RECENT_DRAFTS);
    expect(state.recentDrafts).toEqual([
      '/tmp/draft-4.json',
      '/tmp/draft-7.json',
      '/tmp/draft-6.json',
      '/tmp/draft-5.json',
      '/tmp/draft-3.json',
    ]);

    // Storage persistence and removal
    expect(readRecentDraftsFromStorage()).toEqual(state.recentDrafts);
    useDeckStore.getState().removeRecentDraft('/tmp/draft-6.json');
    expect(useDeckStore.getState().recentDrafts).toEqual([
      '/tmp/draft-4.json',
      '/tmp/draft-7.json',
      '/tmp/draft-5.json',
      '/tmp/draft-3.json',
    ]);
    expect(JSON.parse(window.localStorage.getItem(RECENT_DRAFTS_STORAGE_KEY) ?? '[]')).toEqual(
      useDeckStore.getState().recentDrafts,
    );
  });

  it('(g) detects blank background-only draft via selectIsBlankBackgroundOnlyDraft and clears timeline on unload/disconnect', () => {
    const blankTimeline: TimelineMessage = {
      type: 'timeline',
      duration_ms: 5000,
      fps: 30,
      tracks: [
        {
          id: 'v_bg',
          kind: 'video',
          clips: [
            {
              id: 'c_bg',
              type: 'graphic',
              asset: 'bg_mist',
              label: 'Mist Background',
              start_ms: 0,
              end_ms: 5000,
              source_in_ms: 0,
              speed: 1,
              reversed: false,
              effects: [],
            },
          ],
          transitions: [],
        },
      ],
    };

    // False when no playable draft is loaded even if timeline is set
    useDeckStore.getState().setTimeline(blankTimeline);
    expect(selectIsBlankBackgroundOnlyDraft(useDeckStore.getState())).toBe(false);

    // True when playable draft + single v_bg/bg_mist track with 1 clip
    useDeckStore.getState().applyServerState(
      makeState({
        loaded: true,
        draft_path: '/tmp/blank/draft.json',
        duration_ns: 5_000_000_000,
      }),
    );
    expect(selectIsBlankBackgroundOnlyDraft(useDeckStore.getState())).toBe(true);

    // True for v_bg track with a generator clip type even with a different asset name
    useDeckStore.getState().setTimeline({
      ...blankTimeline,
      tracks: [
        {
          ...blankTimeline.tracks[0],
          clips: [
            {
              ...blankTimeline.tracks[0].clips[0],
              type: 'generator',
              asset: 'custom_bg',
            },
          ],
        },
      ],
    });
    expect(selectIsBlankBackgroundOnlyDraft(useDeckStore.getState())).toBe(true);

    // False once a 2nd clip is added to the track
    useDeckStore.getState().setTimeline({
      ...blankTimeline,
      tracks: [
        {
          ...blankTimeline.tracks[0],
          clips: [
            blankTimeline.tracks[0].clips[0],
            {
              id: 'c_2',
              type: 'video',
              asset: 'media/intro.mp4',
              label: 'intro.mp4',
              start_ms: 0,
              end_ms: 5000,
              source_in_ms: 0,
              speed: 1,
              reversed: false,
              effects: [],
            },
          ],
        },
      ],
    });
    expect(selectIsBlankBackgroundOnlyDraft(useDeckStore.getState())).toBe(false);

    // False once a 2nd track is added
    useDeckStore.getState().setTimeline({
      ...blankTimeline,
      tracks: [
        blankTimeline.tracks[0],
        {
          id: 'v1',
          kind: 'video',
          clips: [
            {
              id: 'c_v1',
              type: 'video',
              asset: 'media/clip.mp4',
              label: 'clip.mp4',
              start_ms: 0,
              end_ms: 5000,
              source_in_ms: 0,
              speed: 1,
              reversed: false,
              effects: [],
            },
          ],
          transitions: [],
        },
      ],
    });
    expect(selectIsBlankBackgroundOnlyDraft(useDeckStore.getState())).toBe(false);

    // False for a single regular video track
    useDeckStore.getState().setTimeline({
      ...blankTimeline,
      tracks: [
        {
          id: 'v1',
          kind: 'video',
          clips: [
            {
              id: 'c_v1',
              type: 'video',
              asset: 'media/clip.mp4',
              label: 'clip.mp4',
              start_ms: 0,
              end_ms: 5000,
              source_in_ms: 0,
              speed: 1,
              reversed: false,
              effects: [],
            },
          ],
          transitions: [],
        },
      ],
    });
    expect(selectIsBlankBackgroundOnlyDraft(useDeckStore.getState())).toBe(false);

    // Restoring blank timeline, then unloading clears timeline
    useDeckStore.getState().setTimeline(blankTimeline);
    expect(selectIsBlankBackgroundOnlyDraft(useDeckStore.getState())).toBe(true);
    useDeckStore.getState().applyServerState(makeState({ loaded: false }));
    expect(useDeckStore.getState().timeline).toBeNull();
    expect(selectIsBlankBackgroundOnlyDraft(useDeckStore.getState())).toBe(false);

    // Disconnect also clears timeline
    useDeckStore.getState().applyServerState(
      makeState({
        loaded: true,
        draft_path: '/tmp/blank/draft.json',
        duration_ns: 5_000_000_000,
      }),
    );
    useDeckStore.getState().setTimeline(blankTimeline);
    expect(selectIsBlankBackgroundOnlyDraft(useDeckStore.getState())).toBe(true);
    useDeckStore.getState().setConnectionStatus('disconnected', 'Closed');
    expect(useDeckStore.getState().timeline).toBeNull();
    expect(selectIsBlankBackgroundOnlyDraft(useDeckStore.getState())).toBe(false);
  });
});
