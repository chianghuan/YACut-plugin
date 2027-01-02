import fs from 'node:fs';
import path from 'node:path';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { DaemonManager } from './daemon_manager';

const APP_RESOURCE_URI = 'ui://yacut/preview.html';
const APP_MIME_TYPE = 'text/html;profile=mcp-app';

const daemon = new DaemonManager();

function resolvePreviewHtmlPath(): string {
  const envPath = process.env.YACUT_PREVIEW_HTML?.trim();
  if (envPath) {
    return envPath;
  }
  return path.join(__dirname, 'preview.html');
}

function readPreviewHtml(): string {
  const htmlPath = resolvePreviewHtmlPath();
  if (!fs.existsSync(htmlPath)) {
    throw new Error(`Preview HTML not found at "${htmlPath}". Run "npm run build" in review-deck.`);
  }
  return fs.readFileSync(htmlPath, 'utf8');
}

const server = new Server(
  {
    name: 'yacut-preview',
    version: '0.1.0',
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  },
);

function getHostMode(): 'antigravity' | 'workbuddy' | 'doubao' {
  const envHost = process.env.YACUT_MCP_HOST?.trim().toLowerCase();
  if (envHost === 'workbuddy' || envHost === 'codebuddy') {
    return 'workbuddy';
  }
  if (envHost === 'doubao' || envHost === 'standalone') {
    return 'doubao';
  }
  if (envHost === 'antigravity') {
    return 'antigravity';
  }
  const clientName = server.getClientVersion()?.name?.toLowerCase() ?? '';
  if (clientName.includes('workbuddy') || clientName.includes('codebuddy')) {
    return 'workbuddy';
  }
  if (clientName.includes('doubao')) {
    return 'doubao';
  }
  return 'antigravity';
}

function shouldStripMcpAppMeta(): boolean {
  return getHostMode() !== 'antigravity';
}

server.setRequestHandler(ListResourcesRequestSchema, async () => {
  if (shouldStripMcpAppMeta()) {
    return { resources: [] };
  }
  return {
    resources: [
      {
        uri: APP_RESOURCE_URI,
        name: 'YACut Review Deck',
        description: 'Real-time YACut video review deck with canvas annotations',
        mimeType: APP_MIME_TYPE,
        _meta: {
          ui: {
            prefersBorder: false,
          },
        },
      },
    ],
  };
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  if (request.params.uri !== APP_RESOURCE_URI) {
    throw new Error(`Unknown resource URI: ${request.params.uri}`);
  }

  const conn = await daemon.ensureRunning();
  const html = readPreviewHtml();

  return {
    contents: [
      {
        uri: APP_RESOURCE_URI,
        mimeType: APP_MIME_TYPE,
        text: html,
        _meta: {
          ui: {
            csp: {
              connectDomains: [`ws://127.0.0.1:${conn.port}`, `http://127.0.0.1:${conn.port}`],
              resourceDomains: [`http://127.0.0.1:${conn.port}`],
            },
            prefersBorder: false,
          },
        },
      },
    ],
  };
});

server.setRequestHandler(ListToolsRequestSchema, async () => {
  const openPreviewBase = {
    name: 'open_preview',
    title: 'YACut Review Deck',
    description:
      'Open the real-time YACut Review Deck player. Optionally loads a draft.json or media file.',
    inputSchema: {
      type: 'object',
      properties: {
        draft_path: {
          type: 'string',
          description: 'Optional path to a YACut draft.json or media file to load immediately.',
        },
        resource_root: {
          type: 'string',
          description:
            'Optional resource root directory for resolving relative media paths in draft.json.',
        },
        note: {
          type: 'string',
          description:
            'Optional ~10-char edit summary saved into draft snapshot history (e.g. "调音量与淡出" or "Trim intro").',
        },
      },
      additionalProperties: false,
    },
  };

  const reviewNoteTools = [
    {
      name: 'get_review_notes',
      title: 'Get Review Deck Notes',
      description:
        'Read all pending review annotations (pin, rectangle, smoothed closed lasso, or timeline target with exact timecode, normalized coordinates, picked clip_id/track_id, annotated PNG snapshot path, and user edit notes) recorded in the active YACut Review Deck.',
      inputSchema: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
    },
    {
      name: 'clear_review_notes',
      title: 'Clear Review Deck Notes',
      description:
        'Clear all resolved review annotations from the active YACut Review Deck canvas after applying edits and reloading the draft.',
      inputSchema: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
    },
  ];

  // Non-Antigravity hosts (WorkBuddy, Doubao Office, etc.) either ignore Antigravity's
  // aux_pane entrypoint or embed _meta.ui.resourceUri inline inside chat. Strip MCP App
  // metadata on those hosts so open_preview acts as a clean control tool returning previewUrl.
  if (shouldStripMcpAppMeta()) {
    const mode = getHostMode();
    const desc =
      mode === 'workbuddy'
        ? 'Start/reuse the local YACut Review Deck server and optionally load a draft.json or media file. Returns previewUrl for opening in WorkBuddy right results pane via present_files([previewUrl]).'
        : 'Start/reuse the local YACut Review Deck server and optionally load a draft.json or media file. Returns local previewUrl for browser or side-pane viewing.';
    return {
      tools: [
        {
          ...openPreviewBase,
          description: desc,
        },
        ...reviewNoteTools,
      ],
    };
  }

  return {
    tools: [
      {
        ...openPreviewBase,
        _meta: {
          ui: {
            resourceUri: APP_RESOURCE_URI,
          },
          'com.google.antigravity/ui': {
            entrypoints: [
              {
                type: 'aux_pane',
                title: 'YACut Review Deck',
                hideFloatingComposer: true,
              },
            ],
          },
        },
      },
      ...reviewNoteTools,
      {
        name: 'get_preview_connection',
        title: 'Get Preview Connection',
        description:
          'App-only tool returning the live WebSocket URL and session token for the preview daemon.',
        inputSchema: {
          type: 'object',
          properties: {},
          additionalProperties: false,
        },
        _meta: {
          ui: {
            visibility: ['app'],
          },
        },
      },
      {
        name: 'load_draft',
        title: 'Load Draft',
        description:
          'App-only tool to load a draft.json or media file into the running preview daemon.',
        inputSchema: {
          type: 'object',
          properties: {
            draft_path: {
              type: 'string',
              description: 'Path to a YACut draft.json or media file.',
            },
            resource_root: {
              type: 'string',
              description: 'Optional resource root directory.',
            },
            note: {
              type: 'string',
              description:
                'Optional ~10-char edit summary saved into draft snapshot history.',
            },
          },
          required: ['draft_path'],
          additionalProperties: false,
        },
        _meta: {
          ui: {
            visibility: ['app'],
          },
        },
      },
      {
        name: 'shutdown_preview',
        title: 'Shutdown Preview',
        description: 'App-only tool to shut down the local YACut preview daemon.',
        inputSchema: {
          type: 'object',
          properties: {},
          additionalProperties: false,
        },
        _meta: {
          ui: {
            visibility: ['app'],
          },
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name } = request.params;
  const args = (request.params.arguments ?? {}) as Record<string, unknown>;

  if (name === 'open_preview') {
    const draftPath =
      typeof args.draft_path === 'string' && args.draft_path.trim()
        ? args.draft_path.trim()
        : undefined;
    const resourceRoot =
      typeof args.resource_root === 'string' && args.resource_root.trim()
        ? args.resource_root.trim()
        : undefined;
    const note =
      typeof args.note === 'string' && args.note.trim() ? args.note.trim() : undefined;
    const mode = getHostMode();
    const hostHint =
      mode === 'workbuddy'
        ? " Open previewUrl in WorkBuddy's right results pane via present_files([previewUrl])."
        : mode === 'doubao'
          ? ' Share or open previewUrl in the browser to use YACut Review Deck.'
          : '';

    if (draftPath) {
      const { connection, state } = await daemon.loadDraft(draftPath, resourceRoot, note);
      const summary = state?.error
        ? `Opened YACut Preview for "${draftPath}" (warning: ${state.error}). Local preview URL: ${connection.previewUrl}${hostHint}`
        : `Opened YACut Preview and loaded "${draftPath}". Local preview URL: ${connection.previewUrl}${hostHint}`;
      return {
        content: [{ type: 'text', text: summary }],
        structuredContent: {
          wsUrl: connection.wsUrl,
          previewUrl: connection.previewUrl,
          token: connection.token,
          draftPath: connection.draftPath ?? draftPath,
          resourceRoot: connection.resourceRoot ?? resourceRoot ?? '',
        },
      };
    }

    const connection = await daemon.ensureRunning();
    return {
      content: [
        {
          type: 'text',
          text: connection.draftPath
            ? `Opened YACut Preview (current draft: "${connection.draftPath}"). Local preview URL: ${connection.previewUrl}${hostHint}`
            : `Opened YACut Preview. Pass draft_path to load a draft.json or media file. Local preview URL: ${connection.previewUrl}${hostHint}`,
        },
      ],
      structuredContent: {
        wsUrl: connection.wsUrl,
        previewUrl: connection.previewUrl,
        token: connection.token,
        draftPath: connection.draftPath ?? '',
        resourceRoot: connection.resourceRoot ?? '',
      },
    };
  }

  if (name === 'get_review_notes') {
    const res = await daemon.getReviewNotes();
    const count = res.notes.length;
    const summaryLines: string[] = [];
    if (count === 0) {
      summaryLines.push('No pending review notes in YACut Review Deck.');
    } else {
      summaryLines.push(`Found ${count} review note(s) for "${res.draft_path || '(unloaded)'}":`);
      res.notes.forEach((raw, idx) => {
        const n = raw as Record<string, unknown>;
        const tc = typeof n.timecode === 'string' ? n.timecode : '00:00:00.000';
        const shape = typeof n.shape === 'string' ? n.shape : 'pin';
        const text = typeof n.text === 'string' ? n.text : '';
        const clipId = typeof n.clip_id === 'string' && n.clip_id.trim() ? n.clip_id.trim() : '';
        const trackId =
          typeof n.track_id === 'string' && n.track_id.trim() ? n.track_id.trim() : '';
        const annotatedImagePath =
          typeof n.annotated_image_path === 'string' && n.annotated_image_path.trim()
            ? n.annotated_image_path.trim()
            : '';
        const clipSegment = clipId ? ` | clip=${trackId ? `${trackId}/${clipId}` : clipId}` : '';
        const snapshotSegment = annotatedImagePath
          ? ` | annotated_image_path=${annotatedImagePath}`
          : '';
        const rect = n.rect as { x1?: number; y1?: number; x2?: number; y2?: number } | undefined;
        const target = n.target as
          | { kind?: string; trackId?: string; clipId?: string; label?: string }
          | undefined;
        if (shape === 'timeline' && target) {
          const scope = target.clipId
            ? `${target.trackId ?? ''}/${target.clipId}`
            : (target.trackId ?? '');
          summaryLines.push(
            `${idx + 1}. [@${tc} | timeline ${target.kind ?? 'clip'} "${target.label ?? ''}" (${scope})${clipSegment}${snapshotSegment}] ${text}`,
          );
        } else if (shape === 'rect' && rect && typeof rect.x1 === 'number') {
          const x1 = Math.round(rect.x1 * 100);
          const y1 = Math.round((rect.y1 ?? 0) * 100);
          const x2 = Math.round((rect.x2 ?? 0) * 100);
          const y2 = Math.round((rect.y2 ?? 0) * 100);
          summaryLines.push(
            `${idx + 1}. [@${tc} | 框选区域 x=${x1}%..${x2}%, y=${y1}%..${y2}% (中心 ${Math.round((x1 + x2) / 2)}%, ${Math.round((y1 + y2) / 2)}%, 尺寸 ${x2 - x1}%×${y2 - y1}%)${clipSegment}${snapshotSegment}] ${text}`,
          );
        } else if (shape === 'lasso' && rect && typeof rect.x1 === 'number') {
          const x1 = Math.round(rect.x1 * 100);
          const y1 = Math.round((rect.y1 ?? 0) * 100);
          const x2 = Math.round((rect.x2 ?? 0) * 100);
          const y2 = Math.round((rect.y2 ?? 0) * 100);
          const contour = Array.isArray(n.contour)
            ? (n.contour as Array<{ x?: number; y?: number }>)
                .slice(0, 16)
                .map((p) => `(${Math.round((p.x ?? 0) * 100)}%,${Math.round((p.y ?? 0) * 100)}%)`)
                .join(' ')
            : '';
          summaryLines.push(
            `${idx + 1}. [@${tc} | 圈选闭合区域 外接框 x=${x1}%..${x2}%, y=${y1}%..${y2}% (中心 ${Math.round((x1 + x2) / 2)}%, ${Math.round((y1 + y2) / 2)}%, 尺寸 ${x2 - x1}%×${y2 - y1}%)${contour ? `; 轮廓: ${contour}` : ''}${clipSegment}${snapshotSegment}] ${text}`,
          );
        } else {
          const px = Math.round((typeof n.normX === 'number' ? n.normX : 0.5) * 100);
          const py = Math.round((typeof n.normY === 'number' ? n.normY : 0.5) * 100);
          summaryLines.push(
            `${idx + 1}. [@${tc} | 点选位置 (${px}%, ${py}%)${clipSegment}${snapshotSegment}] ${text}`,
          );
        }
      });
    }
    return {
      content: [{ type: 'text', text: summaryLines.join('\n') }],
      structuredContent: {
        draftPath: res.draft_path,
        resourceRoot: res.resource_root,
        count,
        notes: res.notes,
      },
    };
  }

  if (name === 'clear_review_notes') {
    const res = await daemon.clearReviewNotes();
    return {
      content: [{ type: 'text', text: 'Cleared all review notes from YACut Review Deck.' }],
      structuredContent: {
        draftPath: res.draft_path,
        count: res.notes.length,
      },
    };
  }

  if (name === 'get_preview_connection') {
    const connection = await daemon.ensureRunning();
    return {
      content: [{ type: 'text', text: `Preview daemon ready on port ${connection.port}.` }],
      structuredContent: {
        wsUrl: connection.wsUrl,
        token: connection.token,
        draftPath: connection.draftPath ?? '',
        resourceRoot: connection.resourceRoot ?? '',
      },
    };
  }

  if (name === 'load_draft') {
    const draftPath = typeof args.draft_path === 'string' ? args.draft_path.trim() : '';
    const resourceRoot =
      typeof args.resource_root === 'string' && args.resource_root.trim()
        ? args.resource_root.trim()
        : undefined;
    const note =
      typeof args.note === 'string' && args.note.trim() ? args.note.trim() : undefined;
    if (!draftPath) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Missing required argument: draft_path' }],
      };
    }

    const { connection, state } = await daemon.loadDraft(draftPath, resourceRoot, note);
    return {
      content: [
        {
          type: 'text',
          text: state?.error
            ? `Failed to load "${draftPath}": ${state.error}`
            : `Loaded "${draftPath}".`,
        },
      ],
      structuredContent: {
        wsUrl: connection.wsUrl,
        token: connection.token,
        draftPath: connection.draftPath ?? draftPath,
        resourceRoot: connection.resourceRoot ?? resourceRoot ?? '',
        state,
      },
    };
  }

  if (name === 'shutdown_preview') {
    await daemon.shutdown();
    return {
      content: [{ type: 'text', text: 'YACut preview daemon shut down.' }],
      structuredContent: { stopped: true },
    };
  }

  return {
    isError: true,
    content: [{ type: 'text', text: `Unknown tool: ${name}` }],
  };
});

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  process.stderr.write(
    `[yacut-preview] Fatal MCP server error: ${err instanceof Error ? err.stack || err.message : String(err)}\n`,
  );
  process.exit(1);
});
