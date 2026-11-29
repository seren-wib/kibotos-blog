'use client';
import { cpp } from '@codemirror/lang-cpp';
import { html } from '@codemirror/lang-html';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { sql } from '@codemirror/lang-sql';
import { HighlightStyle, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState, Prec, type Extension } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { basicSetup } from 'codemirror';
import { useEffect, useRef } from 'react';
import type { PlaygroundLang } from './types';

const SUPPORT: Record<PlaygroundLang, () => Extension> = { sql: () => sql(), html: () => html(), javascript: () => javascript(), python: () => python(), c: () => cpp(), cpp: () => cpp() };
const languageOf = (lang: PlaygroundLang): Extension => [SUPPORT[lang](), indentUnit.of(INDENT[lang])];
const INDENT: Record<PlaygroundLang, string> = { sql: '  ', html: '  ', javascript: '  ', python: '    ', c: '    ', cpp: '    ' };

// Colors are the code block tokens of tokens.css, so the editor follows the theme (SDD 7.11.3).
const highlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.operatorKeyword, tags.modifier, tags.controlKeyword], color: 'var(--code-keyword)' },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], color: 'var(--code-string)' },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: 'var(--code-number)' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.tagName], color: 'var(--code-function)' },
  { tag: [tags.comment, tags.lineComment, tags.blockComment, tags.meta], color: 'var(--code-comment)', fontStyle: 'italic' },
]);

const theme = EditorView.theme({
  '&': { height: '100%', background: 'var(--code-bg)', color: 'var(--code-ink)', fontSize: 'var(--post-code-size)' },
  '&.cm-focused': { outline: 'var(--border-width) solid var(--select)' },
  '.cm-scroller': { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', lineHeight: '1.6' },
  '.cm-gutters': { background: 'var(--code-bg)', color: 'var(--code-comment)', border: 'none' },
  '.cm-activeLine, .cm-activeLineGutter': { background: 'transparent' },
  '.cm-cursor': { borderLeftColor: 'var(--code-ink)' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': { background: 'var(--code-tab) !important' },
});

type Props = {
  lang: PlaygroundLang;
  value: string;
  onChange: (value: string) => void;
  /** Ctrl+Enter or Cmd+Enter. */
  onRun: () => void;
  label: string;
};

/**
 * The CodeMirror 6 editor of the playground (SDD 7.11.3): monospace with line numbers. Loaded with
 * `next/dynamic` when the playground window opens, never on the home page (FR-100). Tab is left to
 * focus moves, so the editor is no keyboard trap.
 */
export function CodeEditor({ lang, value, onChange, onRun, label }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const language = useRef(new Compartment());
  const callbacks = useRef({ onChange, onRun });
  useEffect(() => {
    callbacks.current = { onChange, onRun };
  });

  useEffect(() => {
    if (!host.current) return;
    const editor = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: value,
        extensions: [
          basicSetup,
          Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => (callbacks.current.onRun(), true) }])),
          language.current.of(languageOf(lang)),
          syntaxHighlighting(highlight),
          theme,
          EditorView.contentAttributes.of({ 'aria-label': label }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) callbacks.current.onChange(u.state.doc.toString());
          }),
        ],
      }),
    });
    view.current = editor;
    return () => {
      editor.destroy();
      view.current = null;
    };
    // `value` and `lang` are only the start; the effects below push later changes in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label]);

  useEffect(() => {
    view.current?.dispatch({
      effects: language.current.reconfigure(languageOf(lang)),
    });
  }, [lang]);

  useEffect(() => {
    const editor = view.current;
    if (editor && editor.state.doc.toString() !== value) {
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } });
    }
  }, [value]);

  return <div ref={host} className="playground-editor" />;
}
