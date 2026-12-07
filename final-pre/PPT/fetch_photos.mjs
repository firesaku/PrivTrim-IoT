// Download CC-licensed photos from Wikimedia Commons (1600-px thumbnails) into photos/, with credits.json.
import fs from "node:fs";
const UA = "DeckBuilder/1.0 (educational slides)";
const FILES = {
  speaker: "File:Amazon Echo Dot 5 mit Uhr.jpg",
  camera: "File:CCTV camera in Poland (1).jpg",
  doorbell: "File:Ring video doorbell.jpg",
  lock: "File:Nest Yale (cropped).jpg",
  lights: "File:Philips Hue hub and 2 bulbs.jpg",
  plug: "File:Wemo Mini Smart Plug (3750).jpg",
  router: "File:ELECOM WRC-300FEBK WPS WiFi router 2.jpg",
  operator: "File:Workspace setup with a computer monitor and desk lamp in an office environment.jpg",
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (h) => (h || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
const credits = fs.existsSync("photos/credits.json") ? JSON.parse(fs.readFileSync("photos/credits.json", "utf8")) : {};
for (const [slug, title] of Object.entries(FILES)) {
  if (fs.existsSync(`photos/${slug}.jpg`) && credits[slug]) { console.log("skip", slug); continue; }
  const u = "https://commons.wikimedia.org/w/api.php?" + new URLSearchParams({ action: "query", format: "json", titles: title, prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "1600" });
  let j;
  for (let a = 0; a < 5; a++) {
    const r = await fetch(u, { headers: { "User-Agent": UA } });
    const t = await r.text();
    try { j = JSON.parse(t); break; } catch { await sleep(4000 * (a + 1)); }
  }
  const page = Object.values(j.query.pages)[0];
  const ii = page.imageinfo?.[0];
  if (!ii) { console.log("MISSING", slug); continue; }
  const m = ii.extmetadata || {};
  const img = await fetch(ii.thumburl || ii.url, { headers: { "User-Agent": UA } });
  if (!img.ok) { console.log("FAILED", slug, img.status); continue; }
  fs.writeFileSync(`photos/${slug}.jpg`, Buffer.from(await img.arrayBuffer()));
  credits[slug] = { title, author: strip(m.Artist?.value), licence: m.LicenseShortName?.value, page: ii.descriptionurl };
  console.log("ok", slug, credits[slug].licence, "·", credits[slug].author);
  await sleep(2500);
}
fs.writeFileSync("photos/credits.json", JSON.stringify(credits, null, 1));
