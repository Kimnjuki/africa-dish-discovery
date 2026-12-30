import { useEffect, useState } from "react";
import { CONTENT_DATES_ID, CONTENT_DATES_URL } from "@/lib/contentDates.mjs";

export interface ContentDates {
  datePublished?: string;
  dateModified?: string;
}

type Table = Record<string, [string, string]>;

const known = new Map<string, ContentDates>();
let table: Promise<Table> | null = null;

function fromShell(path: string): ContentDates | null {
  const cached = known.get(path);
  if (cached) return cached;
  try {
    const raw = document.getElementById(CONTENT_DATES_ID)?.textContent;
    const data = raw ? JSON.parse(raw) : null;
    if (data?.path) known.set(data.path, { datePublished: data.datePublished, dateModified: data.dateModified });
  } catch {
    /* fall through to the shared table */
  }
  return known.get(path) || null;
}

function loadTable(): Promise<Table> {
  table ||= fetch(CONTENT_DATES_URL)
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}));
  return table;
}

/**
 * Ledger dates for a page. `pending` is true while they load after in-app navigation;
 * `dates` stays null for pages the ledger does not cover.
 */
export function useContentDates(path: string | null | undefined): { dates: ContentDates | null; pending: boolean } {
  const [, setLoaded] = useState<string | null>(null);
  const [missing, setMissing] = useState<string | null>(null);
  const dates = path ? fromShell(path) : null;
  const pending = Boolean(path) && !dates && missing !== path;

  useEffect(() => {
    if (!path || !pending) return;
    let live = true;
    loadTable().then((t) => {
      const row = t[path];
      if (row) known.set(path, { datePublished: row[0] || undefined, dateModified: row[1] || undefined });
      if (!live) return;
      if (row) setLoaded(path);
      else setMissing(path);
    });
    return () => {
      live = false;
    };
  }, [path, pending]);

  return { dates, pending };
}

function setMeta(property: string, content?: string) {
  let el = document.querySelector(`meta[property="${property}"]`);
  if (!content) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute("property", property);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

/** Keeps article:published_time and article:modified_time in step with the page shown. */
export function useArticleDateMeta(dates: ContentDates | null, pending = false) {
  const published = dates?.datePublished;
  const modified = dates?.dateModified;
  useEffect(() => {
    if (pending) return;
    setMeta("article:published_time", published);
    setMeta("article:modified_time", modified);
    return () => {
      setMeta("article:published_time");
      setMeta("article:modified_time");
    };
  }, [published, modified, pending]);
}
