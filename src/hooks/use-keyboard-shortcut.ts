'use client';

import * as React from 'react';

/**
 * useKeyboardShortcut — register a global keyboard shortcut.
 *
 * The shortcut fires when the key combo is pressed and the target is not
 * an input/textarea/contenteditable (unless `allowInInputs` is true).
 */
export interface KeyboardShortcutOptions {
  /** Allow triggering while focus is in an input/textarea. Default: false */
  allowInInputs?: boolean;
  /** Prevent the default browser action. Default: true */
  preventDefault?: boolean;
  /** Optional condition that must be true to fire. */
  enabled?: boolean;
}

export function useKeyboardShortcut(
  combo: string,
  callback: (e: KeyboardEvent) => void,
  options: KeyboardShortcutOptions = {},
) {
  const { allowInInputs = false, preventDefault = true, enabled = true } = options;

  React.useEffect(() => {
    if (!enabled) return;
    const keys = parseCombo(combo);

    const handler = (e: KeyboardEvent) => {
      if (!allowInInputs && isEditableTarget(e.target)) return;

      if (matchKeys(e, keys)) {
        if (preventDefault) e.preventDefault();
        callback(e);
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [combo, callback, allowInInputs, preventDefault, enabled]);
}

interface ParsedKey {
  key: string;
  meta?: boolean;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
}

function parseCombo(combo: string): ParsedKey {
  const parts = combo.toLowerCase().split('+').map((s) => s.trim());
  const key: ParsedKey = { key: '' };
  for (const part of parts) {
    if (part === 'cmd' || part === 'meta' || part === 'mod') key.meta = true;
    else if (part === 'ctrl' || part === 'control') key.ctrl = true;
    else if (part === 'shift') key.shift = true;
    else if (part === 'alt' || part === 'option') key.alt = true;
    else key.key = part;
  }
  return key;
}

function matchKeys(e: KeyboardEvent, parsed: ParsedKey): boolean {
  const eKey = e.key.toLowerCase();
  // "mod" = cmd on mac, ctrl on windows/linux
  const wantsMod = parsed.meta || parsed.ctrl;
  const hasMod = parsed.meta ? e.metaKey : parsed.ctrl ? e.ctrlKey : e.metaKey || e.ctrlKey;
  if (wantsMod && !hasMod) return false;
  if (!wantsMod && hasMod) return false;
  if (parsed.shift !== undefined && parsed.shift !== e.shiftKey) return false;
  if (parsed.alt !== undefined && parsed.alt !== e.altKey) return false;
  return eKey === parsed.key;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return false;
}
