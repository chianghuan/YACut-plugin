import WebSocket from 'ws';

export interface PreviewStateResponse {
  type: 'state';
  loaded: boolean;
  draft_path: string;
  resource_root: string;
  duration_ns: number;
  fps: number;
  width: number;
  height: number;
  state: string;
  pts_ns: number;
  volume: number;
  muted: boolean;
  error: string | null;
}

export interface ReviewNotesResponse {
  type: 'review_notes';
  draft_path: string;
  resource_root: string;
  notes: Array<Record<string, unknown>>;
}

const WS_COMMAND_TIMEOUT_MS = 8_000;

export function sendWsCommand(
  wsUrl: string,
  cmd: Record<string, unknown>,
  waitForState: boolean,
): Promise<PreviewStateResponse | null> {
  return new Promise<PreviewStateResponse | null>((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let settled = false;
    let lastState: PreviewStateResponse | null = null;
    let sent = false;

    const finish = (state: PreviewStateResponse | null, err?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        ws.close();
      } catch {
        // Ignore.
      }
      if (err) reject(err);
      else resolve(state);
    };

    const timer = setTimeout(() => {
      finish(lastState);
    }, WS_COMMAND_TIMEOUT_MS);

    ws.on('open', () => {
      sent = true;
      ws.send(JSON.stringify(cmd));
      if (!waitForState) {
        setTimeout(() => finish(null), 100);
      }
    });

    ws.on('message', (data: WebSocket.RawData, isBinary: boolean) => {
      if (isBinary || !sent) return;
      try {
        const parsed = JSON.parse(data.toString('utf8')) as PreviewStateResponse;
        if (parsed && parsed.type === 'state') {
          lastState = parsed;
          if (cmd.type === 'load') {
            // Skip unsolicited pre-load empty state if sent on connect.
            if (
              parsed.loaded ||
              parsed.error !== null ||
              (parsed.draft_path && parsed.draft_path.length > 0)
            ) {
              finish(parsed);
            }
          } else {
            finish(parsed);
          }
        }
      } catch {
        // Ignore non-JSON.
      }
    });

    ws.on('error', (err: Error) => {
      finish(null, err);
    });

    ws.on('close', () => {
      if (!settled) {
        finish(lastState);
      }
    });
  });
}

export function sendWsReviewNotesCommand(
  wsUrl: string,
  cmd: Record<string, unknown>,
  emptyFallback: ReviewNotesResponse,
): Promise<ReviewNotesResponse> {
  return new Promise<ReviewNotesResponse>((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let settled = false;
    let sent = false;

    const finish = (res: ReviewNotesResponse, err?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        ws.close();
      } catch {
        // Ignore.
      }
      if (err) reject(err);
      else resolve(res);
    };

    const timer = setTimeout(() => finish(emptyFallback), WS_COMMAND_TIMEOUT_MS);

    ws.on('open', () => {
      sent = true;
      ws.send(JSON.stringify(cmd));
    });

    ws.on('message', (data: WebSocket.RawData, isBinary: boolean) => {
      if (isBinary || !sent) return;
      try {
        const parsed = JSON.parse(data.toString('utf8')) as Partial<ReviewNotesResponse>;
        if (parsed && parsed.type === 'review_notes' && Array.isArray(parsed.notes)) {
          if (cmd.type === 'clear_review_notes' && parsed.notes.length > 0) {
            // Ignore initial pre-clear review_notes pushed on connect; wait for post-clear broadcast.
            return;
          }
          finish({
            type: 'review_notes',
            draft_path: typeof parsed.draft_path === 'string' ? parsed.draft_path : '',
            resource_root: typeof parsed.resource_root === 'string' ? parsed.resource_root : '',
            notes: parsed.notes,
          });
        }
      } catch {
        // Ignore non-JSON.
      }
    });

    ws.on('error', (err: Error) => finish(emptyFallback, err));
    ws.on('close', () => {
      if (!settled) finish(emptyFallback);
    });
  });
}
