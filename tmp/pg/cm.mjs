export const UA = { "User-Agent": "LadhaQuestImageFix/1.1 (https://www.ladhaquest.com; recipe photo credits)" };
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const strip = (s) => String(s || "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;|&#160;/g, " ").replace(/\s+/g, " ").trim();
export async function q(params, host = "commons.wikimedia.org", tries = 5) {
  for (let t = 0; t < tries; t++) {
    try { const r = await fetch(`https://${host}/w/api.php`, { method: "POST", headers: UA, body: new URLSearchParams({ action: "query", format: "json", formatversion: "2", ...params }), signal: AbortSignal.timeout(30000) });
      if (r.ok) { const j = await r.json(); if (!j.error) return j; } else if (r.status === 429) { await wait(Math.min(60000, (Number(r.headers.get("retry-after")) || 10) * 1000)); continue; } } catch {}
    await wait(2000 * (t + 1));
  }
  return null;
}
export const info = { prop: "imageinfo", iiprop: "url|user|size|extmetadata", iiurlwidth: "1280", iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|ImageDescription" };
export function cand(p) {
  const i = p.imageinfo?.[0]; if (!i || i.width < 600 || i.height < 400 || !/\.(jpe?g|png|webp)$/i.test(p.title) || !/commons\.wikimedia/.test(i.descriptionurl)) return null;
  const m = i.extmetadata || {}; const lic = strip(m.LicenseShortName?.value); if (!/^(CC0|CC BY(-SA)? \d|Public domain)/i.test(lic)) return null;
  let by = strip(m.Artist?.value).replace(/\s*\(\s*talk\s*\)/gi, "").replace(/^User:/i, "").trim(); if (!by || by.length > 60 || /unknown|assumed|no machine/i.test(by)) by = i.user;
  let lu = m.LicenseUrl?.value || (/CC0/.test(lic) ? "https://creativecommons.org/publicdomain/zero/1.0/" : i.descriptionurl); if (lu !== i.descriptionurl) lu = lu.replace("http://", "https://").replace(/\/?(deed\.[a-z-]+)?$/, "/");
  return { title: p.title.replace(/^[^:]+:/, ""), img: i.thumburl || i.url, w: i.width, h: i.height, desc: strip(m.ImageDescription?.value).replace(/This is an image (of|with the theme|from)[^:]*:?/, "").trim().slice(0, 160), credit: { author: by, license: lic, licenseUrl: lu, source: i.descriptionurl } };
}
