import { Check, Copy, ImagePlus, Sparkles, Terminal, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Locale } from '../i18n';
import { getDeckRuntime } from '../runtime/deck_runtime';
import { selectIsBlankBackgroundOnlyDraft, useDeckStore } from '../store/deck_store';

interface BlankDraftGuideCopy {
  title: string;
  addMediaBtn: string;
  promptsHeading: string;
  prompts: readonly [string, string];
  copiedLabel: string;
  copyTitle: string;
  canvasHint: string;
  dismissTitle: string;
}

function getBlankDraftGuideCopy(locale: Locale): BlankDraftGuideCopy {
  if (locale === 'zh-CN') {
    return {
      title: '空白草稿已就绪',
      addMediaBtn: '添加素材到草稿',
      promptsHeading: '或在对话框对 /yacut 说（点击复制）',
      prompts: [
        '/yacut 在当前草稿里加一个科技感标题开场和字幕',
        '/yacut 用当前工作区 media/ 里的音频生成一个中英双语 Coding Video',
      ],
      copiedLabel: '已复制',
      copyTitle: '点击复制指令',
      canvasHint: '提示：也可直接点击或框选画布告诉 AI 在这里放什么，再点「✨ 马上修改」',
      dismissTitle: '收起引导',
    };
  }
  if (locale === 'zh-TW') {
    return {
      title: '空白草稿已就緒',
      addMediaBtn: '新增素材到草稿',
      promptsHeading: '或在對話框對 /yacut 說（點擊複製）',
      prompts: [
        '/yacut 在目前草稿裡加一個科技感標題開場和字幕',
        '/yacut 用目前工作區 media/ 裡的音訊產生一個中英雙語 Coding Video',
      ],
      copiedLabel: '已複製',
      copyTitle: '點擊複製指令',
      canvasHint: '提示：也可直接點擊或框選畫布告訴 AI 在這裡放什麼，再點「✨ 馬上修改」',
      dismissTitle: '收起引導',
    };
  }
  return {
    title: 'Blank Draft Ready',
    addMediaBtn: 'Add Media to Draft',
    promptsHeading: 'Or tell /yacut in chat (click to copy)',
    prompts: [
      '/yacut Add a modern animated title intro and subtitles to this draft',
      '/yacut Generate a procedural Coding Video from audio in media/',
    ],
    copiedLabel: 'Copied',
    copyTitle: 'Click to copy prompt',
    canvasHint:
      'Tip: Click or drag directly on the canvas to tell AI what to place there, then click ✨ Apply Now.',
    dismissTitle: 'Dismiss guide',
  };
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}

export function BlankDraftGuide() {
  const isBlankBackgroundOnly = useDeckStore(selectIsBlankBackgroundOnlyDraft);
  const switcherOpen = useDeckStore((s) => s.switcherOpen);
  const draftPath = useDeckStore((s) => s.serverState?.draft_path ?? '');
  const locale = useDeckStore((s) => s.locale);

  const [dismissedDraftPath, setDismissedDraftPath] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const handleCopyPrompt = useCallback(async (prompt: string, idx: number) => {
    const ok = await copyText(prompt);
    if (!ok) return;
    setCopiedIndex(idx);
    if (copiedTimerRef.current !== null) {
      window.clearTimeout(copiedTimerRef.current);
    }
    copiedTimerRef.current = window.setTimeout(() => {
      setCopiedIndex(null);
      copiedTimerRef.current = null;
    }, 1800);
  }, []);

  const handleAddMedia = useCallback(() => {
    getDeckRuntime().draftAppendMedia('append_to_draft');
  }, []);

  const handleDismiss = useCallback(() => {
    setDismissedDraftPath(draftPath || '__dismissed__');
  }, [draftPath]);

  const isDismissedForCurrent =
    dismissedDraftPath !== null && dismissedDraftPath === (draftPath || '__dismissed__');

  if (!isBlankBackgroundOnly || switcherOpen || isDismissedForCurrent) {
    return null;
  }

  const copy = getBlankDraftGuideCopy(locale);

  return (
    <section
      id="blank-draft-guide"
      data-stage-ui="true"
      aria-label={copy.title}
      className="absolute top-6 left-1/2 z-20 w-[min(520px,calc(100%-24px))] max-w-[520px] -translate-x-1/2 rounded-2xl border border-border-primary/80 bg-bg-secondary/85 p-3.5 text-text-primary shadow-2xl backdrop-blur-xl"
    >
      {/* Header + top-right dismiss button */}
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="truncate text-[13px] font-semibold tracking-tight text-text-primary">
            {copy.title}
          </span>
        </div>

        <button
          id="blank-draft-guide-dismiss"
          type="button"
          aria-label={copy.dismissTitle}
          title={copy.dismissTitle}
          onClick={handleDismiss}
          className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-tertiary transition-colors hover:bg-bg-tertiary hover:text-text-primary"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Action A: Primary Add Media to Draft button */}
      <button
        id="blank-draft-add-media-btn"
        type="button"
        onClick={handleAddMedia}
        className="mb-3 inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent px-3.5 text-[13px] font-semibold text-white shadow-sm transition-all hover:brightness-110 active:scale-[0.99]"
      >
        <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{copy.addMediaBtn}</span>
      </button>

      {/* Action B: 2 clickable copyable /yacut starter prompt chips */}
      <div className="mb-2.5">
        <div className="mb-1.5 text-[11px] font-medium text-text-secondary">
          {copy.promptsHeading}
        </div>
        <div className="flex flex-col gap-1.5">
          {copy.prompts.map((prompt, idx) => {
            const isCopied = copiedIndex === idx;
            return (
              <button
                key={prompt}
                type="button"
                title={copy.copyTitle}
                onClick={() => void handleCopyPrompt(prompt, idx)}
                className={[
                  'group flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[11.5px] transition-colors',
                  isCopied
                    ? 'border-success/50 bg-success/10 text-text-primary'
                    : 'border-border-secondary bg-bg-tertiary/70 text-text-secondary hover:border-accent/50 hover:bg-bg-tertiary hover:text-text-primary',
                ].join(' ')}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <Terminal
                    className="h-3 w-3 shrink-0 text-accent/80 group-hover:text-accent"
                    aria-hidden="true"
                  />
                  <span className="truncate font-mono">{prompt}</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[10.5px] font-medium text-text-tertiary group-hover:text-text-secondary">
                  {isCopied ? (
                    <>
                      <Check className="h-3 w-3 text-success" aria-hidden="true" />
                      <span className="text-success">{copy.copiedLabel}</span>
                    </>
                  ) : (
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Canvas Annotation Hint */}
      <p className="m-0 flex items-center gap-1.5 border-t border-border-secondary/70 pt-2 text-[11px] leading-snug text-text-tertiary">
        <span className="truncate" title={copy.canvasHint}>
          {copy.canvasHint}
        </span>
      </p>
    </section>
  );
}
