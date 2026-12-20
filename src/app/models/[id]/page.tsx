import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, GitCompareArrows, Network } from "lucide-react";
import {
  INITIAL_EDGES,
  effectiveVerificationStatus,
  type ModelNode,
} from "@/data/landscape";
import { getModelNodes } from "@/data/landscape-fill-status";
import { datasetLabel, levelLabel } from "@/data/training";
import { comparisons } from "@/data/alternatives";
import { SITE_URL } from "@/app/discovery";

const models = getModelNodes();
const byId = new Map(models.map((model) => [model.id, model]));
type Props = { params: { id: string } };

export const dynamicParams = false;

export function generateStaticParams() {
  return models.map(({ id }) => ({ id }));
}

function getModel(id: string) {
  return byId.get(id) ?? notFound();
}

export function generateMetadata({ params }: Props): Metadata {
  const model = getModel(params.id);
  const url = `${SITE_URL}/models/${encodeURIComponent(model.id)}`;
  const topic = model.entityType === "architecture" ? "Architecture" : "Training data";
  const title = `${model.label} (${model.year}) | ${topic} and related models`;
  const socialTitle = `${title} – MLIP Hub`;
  const summary = model.desc.startsWith(model.label) ? model.desc : `${model.label} — ${model.desc}`;
  const description = summary.length > 165
    ? summary.slice(0, 162).replace(/\s+\S*$/, "") + "…"
    : summary;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: "MLIP Hub",
      url,
      title: socialTitle,
      description,
    },
    twitter: { card: "summary_large_image", title: socialTitle, description },
  };
}

// Prefer documented connections. Other matches describe shared catalogue
// values only, without implying lineage or interchangeable checkpoints.
function relatedModels(model: ModelNode) {
  const matches = new Map<ModelNode, { reason: string; source?: string }>();
  for (const edge of INITIAL_EDGES) {
    if (edge.edgeConfidence !== "verified" || !edge.edgeSource || !edge.description) continue;
    const id = edge.from === model.id ? edge.to : edge.to === model.id ? edge.from : null;
    const other = id && byId.get(id);
    if (other) matches.set(other, { reason: edge.description, source: edge.edgeSource });
  }
  const criteria = [
    (other: ModelNode) => model.architectureFamily && model.architectureFamily === other.architectureFamily
      ? `Same architecture family · ${model.architectureFamily}`
      : undefined,
    (other: ModelNode) => {
      const dataset = model.trainedDatasets?.find((id) => other.trainedDatasets?.includes(id));
      return dataset && `Shared dataset · ${datasetLabel(dataset)}`;
    },
    (other: ModelNode) => {
      const use = model.useCases?.find((item) => other.useCases?.includes(item));
      return use && `Shared application · ${use}`;
    },
    (other: ModelNode) => {
      const domain = model.coverage?.find((item) => other.coverage?.includes(item));
      return domain && `Shared domain · ${domain}`;
    },
    (other: ModelNode) => {
      const tag = model.tags?.find((item) => other.tags?.includes(item));
      return tag && `Shared tag · ${tag}`;
    },
  ];
  for (const criterion of criteria) {
    if (matches.size >= 3) break;
    for (const other of models) {
      if (other === model || matches.has(other)) continue;
      const reason = criterion(other);
      if (reason) matches.set(other, { reason });
      if (matches.size >= 3) break;
    }
  }
  return Array.from(matches).slice(0, 3);
}

const linkStyle = "font-medium text-blue-700 hover:underline underline-offset-4 dark:text-blue-300";
const headingStyle = "text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100";
const mutedStyle = "text-sm text-slate-600 dark:text-slate-400";

function Fact({ label, value }: { label: string; value?: string | null }) {
  if (!value || value === "—") return null;
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[8rem_1fr] sm:gap-4">
      <dt className={mutedStyle}>{label}</dt>
      <dd className="min-w-0 text-sm leading-relaxed">{value}</dd>
    </div>
  );
}

function Sources({ model }: { model: ModelNode }) {
  const links = new Map<string, string>();
  if (model.paperUrl) links.set(model.paperUrl, "Research paper");
  if (model.githubUrl) links.set(model.githubUrl, "Code or weights");
  if (model.hostedUrl) links.set(model.hostedUrl, "Hosted access");
  for (const url of model.verifiedSources ?? []) {
    if (!links.has(url) && /^https?:\/\//.test(url)) {
      links.set(url, url.replace(/^https?:\/\/(www\.)?/, ""));
    }
  }
  return (
    <aside className="min-w-0 rounded-xl border border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
      <h2 className={headingStyle}>Sources &amp; access</h2>
      <ul className="mt-2 divide-y divide-slate-100 text-sm dark:divide-slate-800">
        {Array.from(links, ([url, label]) => (
          <li key={url}>
            <a className={`${linkStyle} flex items-start justify-between gap-3 py-3`} href={url}>
              {label}
              <ArrowUpRight className="shrink-0" size={17} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
      {model.hostedUrl && <p className={mutedStyle}>Hosted access only. No public weights listed.</p>}
      {model.license && (
        <p className={`${mutedStyle} mt-3`}>License · {model.license}</p>
      )}
      {model.licenseEvidence && <p className={`${mutedStyle} mt-1`}>{model.licenseEvidence}</p>}
    </aside>
  );
}

function Training({ model }: { model: ModelNode }) {
  const records = model.levelsOfTheory;
  const datasets = model.trainedDatasets?.map(datasetLabel).join(", ");
  const notes = model.trainingData?.join(", ");
  return (
    <section>
      <h2 className={headingStyle}>Training data</h2>
      <div className="mt-3 space-y-2 text-sm leading-relaxed">
        {model.entityType === "architecture" && (
          <p className={mutedStyle}>Training data and element coverage depend on the fitted model.</p>
        )}
        {datasets && <p>{datasets}</p>}
        {notes && notes !== datasets && <p>{notes}</p>}
        {!datasets && !notes && !records?.length && model.entityType !== "architecture" && (
          <p className={mutedStyle}>No training data documented in this entry.</p>
        )}
        {!!records?.length && (
          <>
            <h3 className="pt-3 font-semibold">Levels of theory</h3>
            <ul className="space-y-2">
              {records.map((level, i) => (
                <li key={i}>
                  <a href={level.source} className={linkStyle}>
                    {levelLabel(level)} <ArrowUpRight className="inline" size={15} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
            <p className={mutedStyle}>These records link to their sources and await curator review.</p>
          </>
        )}
      </div>
    </section>
  );
}

export default function ModelPage({ params }: Props) {
  const model = getModel(params.id);
  const id = encodeURIComponent(model.id);
  const related = relatedModels(model);
  const example = comparisons.find(({ options }) => options.some((item) => item.id === model.id));
  const status = effectiveVerificationStatus(model).replace(/_/g, " ");
  const url = `${SITE_URL}/models/${id}`;
  const profile = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: `${model.label} (${model.year}) – MLIP Hub`,
    description: model.desc,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    about: { "@type": "Thing", name: model.label },
    citation: model.paperUrl ? { "@type": "CreativeWork", url: model.paperUrl } : undefined,
    relatedLink: related.map(([other]) => `${SITE_URL}/models/${encodeURIComponent(other.id)}`),
  };
  return (
    <article
      aria-labelledby="model-name"
      className="min-h-0 overflow-y-auto [overflow-wrap:anywhere]"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profile).replace(/</g, "\\u003c") }}
      />
      <div className="mx-auto max-w-6xl px-4 pb-24 pt-5 sm:px-6 md:pt-10">
        <nav aria-label="Model navigation" className="mb-6 flex flex-wrap justify-between gap-4 text-sm">
          <ol itemScope itemType="https://schema.org/BreadcrumbList" className="flex flex-wrap items-center gap-2">
            <li itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem" className="flex items-center">
              <Link href="/models" itemProp="item" className={`${linkStyle} inline-flex items-center gap-1.5`}>
                <ArrowLeft size={16} aria-hidden="true" /> <span itemProp="name">MLIP directory</span>
              </Link>
              <meta itemProp="position" content="1" />
            </li>
            <li itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem">
              <span className="mr-2 text-slate-400" aria-hidden="true">/</span>
              <span itemProp="name">{model.label}</span>
              <meta itemProp="position" content="2" />
            </li>
          </ol>
          <Link href="/learn" className={linkStyle}>Learn about MLIPs</Link>
        </nav>

        <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr] lg:gap-12">
          <header className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
              <span className="rounded-md bg-blue-100 px-2.5 py-1 text-blue-900 dark:bg-blue-950 dark:text-blue-200">
                {model.category === "Undisclosed" ? "Architecture undisclosed" : model.category}
              </span>
              {model.entityType && <span className="capitalize">{model.entityType.replace(/_/g, " ")}</span>}
              <span aria-hidden="true">·</span>
              <time>{model.year}</time>
            </div>
            <h1 id="model-name" className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
              {model.label}
            </h1>
            <p className={`${mutedStyle} mt-2`}>{model.author}</p>
            <p className="mt-5 max-w-prose leading-7 text-slate-700 dark:text-slate-200">{model.desc}</p>
            {example && (
              <Link href={`/alternatives#${example.anchor}`} className={`${linkStyle} mt-4 inline-block text-sm`}>
                {example.question}
              </Link>
            )}
            <div className="mt-5 flex flex-wrap gap-3 text-sm font-semibold">
              <Link href={`/?model=${id}`} prefetch={false}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-3 text-white hover:bg-blue-800">
                <Network size={17} aria-hidden="true" /> View on map
              </Link>
              <Link href={`/compare?models=${id}`} prefetch={false}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-3 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800">
                <GitCompareArrows size={17} aria-hidden="true" /> Compare models
              </Link>
            </div>
            <p className={`${mutedStyle} mt-4`}>
              <Link className={linkStyle} href="/policy">Metadata review</Link> · {status}
              {model.verifiedBy === "llm_assisted" && " · AI-assisted"}
              {model.lastVerifiedDate && <> · <time>{model.lastVerifiedDate}</time></>}
            </p>
          </header>
          <Sources model={model} />
        </div>

        <div className="my-8 grid gap-7 border-y border-slate-200 py-7 dark:border-slate-800 lg:grid-cols-2 lg:gap-12">
          <section>
            <h2 className={headingStyle}>Coverage &amp; use</h2>
            <dl className="mt-1 divide-y divide-slate-200 dark:divide-slate-800">
              <Fact label="Family" value={model.architectureFamily} />
              <Fact label="Systems" value={model.coverage?.join(", ")} />
              <Fact label="Applications" value={model.useCases?.join(", ")} />
              <Fact label="Elements" value={model.elementsCovered} />
              <Fact label="Properties" value={model.properties?.map((p) => p.replace(/_/g, " ")).join(", ")} />
              <Fact label="Frameworks" value={model.frameworks?.join(", ")} />
              <Fact label="Maintenance" value={model.maintenance} />
            </dl>
          </section>
          <Training model={model} />
        </div>

        {related.length > 0 && (
          <section>
            <h2 className={headingStyle}>Related models</h2>
            <p className={`${mutedStyle} mt-1`}>
              A shared dataset or architecture does not guarantee the same coverage.{" "}
              <Link href="/alternatives" className={linkStyle}>How to evaluate MLIP alternatives</Link>
            </p>
            <ul className="mt-4 grid gap-4 md:grid-cols-3">
              {related.map(([other, { reason, source }]) => (
                <li key={other.id} className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <h3 className="font-semibold">
                    <Link className={linkStyle} href={`/models/${encodeURIComponent(other.id)}`}>{other.label}</Link>
                    <span className={`${mutedStyle} ml-2 font-normal`}>{other.year}</span>
                  </h3>
                  <p className={`${mutedStyle} mb-4 mt-2 grow leading-relaxed`}>
                    {reason}{" "}
                    {source && <a href={source} className={linkStyle} aria-label={`Source for the connection to ${other.label}`}>Source</a>}
                  </p>
                  <Link className={`${linkStyle} inline-flex items-center gap-2 py-1 text-sm`}
                    href={`/compare?models=${id},${encodeURIComponent(other.id)}`} prefetch={false}>
                    <GitCompareArrows className="shrink-0" size={16} aria-hidden="true" />
                    Compare with {other.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}
