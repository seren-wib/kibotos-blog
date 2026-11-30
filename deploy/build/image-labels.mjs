#!/usr/bin/env node
// The two previous images (SDD 4.9.2 step 5). latest-build's own tag is rebuilt from its
// kibotos labels. Its org.kibotos.prev label is the image before that. `latest-build` itself
// is not a tag the next build copies from.
import { readFileSync } from 'node:fs';
import { isDirect } from './direct.mjs';

/**
 * @param {string} config `crane config` JSON
 * @returns {{ codeSha: string, contentHash: string, prev: string }}
 */
export function labelsFromConfig(config) {
  const json = JSON.parse(config);
  const labels = json?.config?.Labels ?? json?.Labels ?? {};
  const text = (key) => (typeof labels[key] === 'string' ? labels[key] : '');
  return {
    codeSha: text('org.kibotos.code-sha'),
    contentHash: text('org.kibotos.content-hash'),
    prev: text('org.kibotos.prev'),
  };
}

/** Seven hex characters, or '' when the label is not a commit sha. */
function sha7(value) {
  if (!/^[0-9a-f]{7,40}$/.test(value)) return '';
  return value.slice(0, 7);
}

/**
 * @param {{ codeSha: string, contentHash: string, prev: string }} labels
 * @returns {{ first: string, second: string }}
 */
export function previousTags(labels) {
  const code = sha7(labels.codeSha);
  const hash = sha7(labels.contentHash);
  const first = code && hash ? `${code}-${hash}` : '';
  const second = /^[0-9a-f]{7}-[0-9a-f]{7}$/.test(labels.prev) ? labels.prev : '';
  return { first, second };
}

if (isDirect(import.meta)) {
  const tags = previousTags(labelsFromConfig(readFileSync(0, 'utf8')));
  console.log(tags.first);
  console.log(tags.second);
}
