/**
 * Refresh the citation-count snapshot used by the /stats page.
 *
 *   npm run update:citations
 *
 * For every model with a `paperUrl`, resolve an identifier (arXiv ID or DOI),
 * look the work up in OpenAlex (CC0 scholarly metadata, no API key needed),
 * and write `src/data/citations.ts`. The snapshot is committed so that the
 * static build stays reproducible and never depends on network access.
 *
 * Preprints: OpenAlex often keeps an arXiv preprint and its published
 * version (journal / proceedings) as separate works with separate counts.
 * For each resolved work we therefore also search for works with the exact
 * same (normalised) title and keep the single largest count. Versions are
 * NOT summed, so counts are conservative rather than inflated.
 *
 * This script needs outbound access to api.openalex.org. It is never run by
 * `npm run build`.
 */
import { writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { INITIAL_NODES, type AnyNode, type ModelNode } from "../src/data/landscape";

const here = dirname(fileURLToPath(import.meta.url));
const outPath = join(here, "..", "src", "data", "citations.ts");
const API = "https://api.openalex.org";

// paperUrls whose DOI can't be derived from the URL itself.
const DOI_OVERRIDES: Record<string, string> = {
  "https://pubs.aip.org/aip/jcp/article/148/24/241715/962591": "10.1063/1.5011181",
  "https://pubs.aip.org/aip/jcp/article/148/24/241733/962534": "10.1063/1.5023802",
};

// Per-model overrides, for catalogue paperUrls that don't resolve to the
// model's own paper. Audit the matched titles in src/data/citations.ts after
// every refresh and add an entry here (and fix the catalogue) if one is off.
const MODEL_OVERRIDES: Record<string, string> = {
  // landscape.ts lists arXiv:1902.10301, which is an unrelated paper
  // ("Deep Reinforcement Learning for Adaptive Caching ..."). ACE is
  // Drautz, Phys. Rev. B 99, 014104 (2019).
  ace: "10.1103/PhysRevB.99.014104",
};

type Ident = { kind: "doi"; value: string } | { kind: "arxiv"; value: string };

export function resolveIdentifier(url: string): Ident | null {
  if (DOI_OVERRIDES[url]) return { kind: "doi", value: DOI_OVERRIDES[url] };
  const arxiv = url.match(/arxiv\.org\/(?:abs|pdf|html)\/([0-9]{4}\.[0-9]{4,5})/i);
  if (arxiv) return { kind: "arxiv", value: arxiv[1] };
  const doi = url.match(/(?:doi\.org\/|\/doi\/(?:abs\/|full\/|pdf\/)?)(10\.\d{4,9}\/[^\s?#]+)/i);
  if (doi) return { kind: "doi", value: doi[1].replace(/\/$/, "") };
  const nature = url.match(/nature\.com\/articles\/([a-z0-9.-]+)/i);
  if (nature) return { kind: "doi", value: `10.1038/${nature[1]}` };
  const rsc = url.match(/pubs\.rsc\.org\/.*\/(?:\d{4})\/[a-z]{2}\/([a-z0-9]+)$/i);
  if (rsc) return { kind: "doi", value: `10.1039/${rsc[1].toUpperCase()}` };
  return null;
}

type Work = {
  id: string;
  cited_by_count: number;
  title: string | null;
  publication_year: number | null;
  doi: string | null;
};

const SELECT = "id,cited_by_count,title,publication_year,doi";

async function get<T>(path: string): Promise<T | null> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(`${API}${path}`, {
      headers: { "User-Agent": "mliphub-citation-snapshot" },
    });
    if (res.status === 404) return null;
    if (res.ok) return (await res.json()) as T;
    await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
  }
  throw new Error(`OpenAlex request failed: ${path}`);
}

const norm = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

async function lookup(ident: Ident): Promise<Work | null> {
  const doi = ident.kind === "arxiv" ? `10.48550/arxiv.${ident.value}` : ident.value;
  const primary = await get<Work>(`/works/doi:${encodeURIComponent(doi)}?select=${SELECT}`);
  if (!primary?.title) return primary;

  // Find other versions (preprint <-> published) with an identical title.
  const q = norm(primary.title);
  const search = await get<{ results: Work[] }>(
    `/works?filter=title.search:${encodeURIComponent(q)}&select=${SELECT}&per-page=25`,
  );
  let best = primary;
  for (const w of search?.results ?? []) {
    if (w.title && norm(w.title) === q && w.cited_by_count > best.cited_by_count) best = w;
  }
  return best;
}

async function main() {
  const models = (INITIAL_NODES as AnyNode[]).filter(
    (n): n is ModelNode => n.type === "node",
  );
  const entries: Record<string, { count: number; openAlexId: string; title: string }> = {};
  const unresolved: string[] = [];

  for (const m of models) {
    const ident: Ident | null = MODEL_OVERRIDES[m.id]
      ? { kind: "doi", value: MODEL_OVERRIDES[m.id] }
      : m.paperUrl
        ? resolveIdentifier(m.paperUrl)
        : null;
    if (!ident) {
      unresolved.push(`${m.id} (${m.paperUrl ?? "no paperUrl"})`);
      continue;
    }
    const work = await lookup(ident);
    if (!work) {
      unresolved.push(`${m.id} (not in OpenAlex: ${ident.value})`);
      continue;
    }
    entries[m.id] = {
      count: work.cited_by_count,
      openAlexId: work.id.replace("https://openalex.org/", ""),
      title: work.title ?? "",
    };
    console.log(`${String(work.cited_by_count).padStart(6)}  ${m.id}`);
    await new Promise((r) => setTimeout(r, 120));
  }

  const date = new Date().toISOString().slice(0, 10);
  const body = Object.keys(entries)
    .sort()
    .map((id) => `  ${JSON.stringify(id)}: ${JSON.stringify(entries[id])},`)
    .join("\n");

  writeFileSync(
    outPath,
    `// GENERATED by scripts/update-citations.ts (npm run update:citations).
// Do not hand-edit. Citation counts come from OpenAlex (https://openalex.org,
// CC0); for preprints the largest count among same-title versions is kept.

export type CitationEntry = {
  /** OpenAlex cited_by_count at snapshot time. */
  count: number;
  /** OpenAlex work ID the count was read from. */
  openAlexId: string;
  /** Title of that OpenAlex work (for auditing the match). */
  title: string;
};

export const CITATIONS_SNAPSHOT_DATE = ${JSON.stringify(date)};

export const CITATIONS: Record<string, CitationEntry> = {
${body}
};
`,
  );
  console.log(`\nWrote ${Object.keys(entries).length} entries to ${outPath}`);
  if (unresolved.length) console.log(`No citation data for:\n  ${unresolved.join("\n  ")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
