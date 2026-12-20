import { effectiveVerificationStatus } from "@/data/landscape";
import { getModelNodes } from "@/data/landscape-fill-status";
import { markdown, SITE_URL } from "../discovery";

export const dynamic = "force-static";

export function GET() {
  const models = getModelNodes().sort((a, b) => a.label.localeCompare(b.label, "en", { numeric: true }));
  const entries = models.map((model) => {
    const type = model.entityType?.replace(/_/g, " ") ?? "type unspecified";
    const review = effectiveVerificationStatus(model).replace(/_/g, " ");
    const label = model.label.replace(/([\\[\]])/g, "\\$1");
    const url = `${SITE_URL}/models/${encodeURIComponent(model.id)}`;
    return `- [${label}](${url}) (${model.year}) — ${type} · ${model.category} · ${review}`;
  });
  return markdown(`# MLIP Hub model directory

${models.length} entries for machine learning interatomic potentials and related architectures.
Each profile links to the available sources, training details and related models.
The [review status](${SITE_URL}/policy) refers to catalogue metadata. It does not measure model accuracy.

[Model alternatives](${SITE_URL}/alternatives) · [Interactive directory](${SITE_URL}/models) · [Full JSON data](${SITE_URL}/data/landscape-latest.json)

${entries.join("\n")}`, "/models");
}
