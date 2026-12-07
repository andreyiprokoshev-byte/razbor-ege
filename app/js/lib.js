// Общие библиотеки и хелперы рендера.
import { html, render, useState, useEffect, useRef, useMemo, useCallback } from 'https://cdn.jsdelivr.net/npm/htm@3/preact/standalone.module.js';
export { html, render, useState, useEffect, useRef, useMemo, useCallback };
import { marked } from 'https://cdn.jsdelivr.net/npm/marked@12/lib/marked.esm.js';

marked.setOptions({ gfm: true, breaks: false });

function katexRender(tex, display) {
  try {
    if (!window.katex) return `<code>${escapeHtml(tex)}</code>`;
    return window.katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: false });
  } catch (e) {
    return `<code>${escapeHtml(tex)}</code>`;
  }
}

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Markdown + KaTeX → HTML-строка. */
export function mdToHtml(src) {
  if (!src) return '';
  const store = [];
  let s = String(src);
  // защищаем код от обработки формул
  const codes = [];
  s = s.replace(/```[\s\S]*?```|`[^`\n]+`/g, (m) => { codes.push(m); return `\u0000C${codes.length - 1}\u0000`; });
  s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => { store.push(katexRender(t.trim(), true)); return `\u0000M${store.length - 1}\u0000`; });
  s = s.replace(/\\\[([\s\S]+?)\\\]/g, (_, t) => { store.push(katexRender(t.trim(), true)); return `\u0000M${store.length - 1}\u0000`; });
  s = s.replace(/(^|[^\\$])\$([^$\n]+?)\$/g, (_, pre, t) => { store.push(katexRender(t, false)); return `${pre}\u0000M${store.length - 1}\u0000`; });
  s = s.replace(/\\\((.+?)\\\)/g, (_, t) => { store.push(katexRender(t, false)); return `\u0000M${store.length - 1}\u0000`; });
  s = s.replace(/\u0000C(\d+)\u0000/g, (_, i) => codes[+i]);
  let out = marked.parse(s);
  out = out.replace(/\u0000M(\d+)\u0000/g, (_, i) => store[+i]);
  return out;
}

export function Md({ src, class: cls = '' }) {
  return html`<div class=${'md ' + cls} dangerouslySetInnerHTML=${{ __html: mdToHtml(src) }}></div>`;
}

export const fmtTime = (sec) => {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return (h ? h + ':' : '') + String(m).padStart(h ? 2 : 1, '0') + ':' + String(s).padStart(2, '0');
};

export const plural = (n, one, few, many) => {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
};

export function fileToBase64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1]);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

/** Сжимает фото до разумного размера, чтобы не гонять 10 МБ в ИИ. */
export async function compressImage(file, maxSide = 1800) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, maxSide / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const data = c.toDataURL('image/jpeg', 0.85);
    return { mime: 'image/jpeg', data: data.split(',')[1], preview: data };
  } finally { URL.revokeObjectURL(url); }
}

export function download(name, text, type = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
