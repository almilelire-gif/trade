// Comprobación manual de todas las fuentes del catálogo: npm run check-sources
import { CATALOG } from "./catalog";
import { politeFetch } from "./fetcher";
import { parseFeed } from "./parse";

async function main() {
  const rows: string[] = [];
  let ok = 0;
  await Promise.all(
    CATALOG.map(async (s) => {
      try {
        const r = await politeFetch(s.url, { timeoutMs: 15_000 });
        if (r.status < 200 || r.status >= 300) throw new Error(`HTTP ${r.status}`);
        const items = await parseFeed(r.body, s.id);
        const newest = items.map((i) => i.publishedAt).filter(Boolean).sort().pop();
        rows.push(`OK    ${s.id.padEnd(24)} ${String(items.length).padStart(3)} elementos · más reciente: ${newest ?? "—"}`);
        ok++;
      } catch (err) {
        rows.push(`FALLO ${s.id.padEnd(24)} ${(err as Error).message.slice(0, 90)}`);
      }
    }),
  );
  rows.sort().forEach((r) => console.log(r));
  console.log(`\n${ok}/${CATALOG.length} fuentes responden.`);
}

void main();
