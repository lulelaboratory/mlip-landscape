import { SITE_URL } from "../discovery";
import { getModelNodes } from "@/data/landscape-fill-status";

export const dynamic = "force-static";

export function GET() {
  const body = `# MLIP Hub

> MLIP Hub is a curated directory of ${getModelNodes().length} machine learning interatomic potentials (MLIPs), model families and architectures for atomistic simulation. It links research papers, implementations, training data and related models.

The catalogue describes documented capabilities. Similar architectures can have different trained weights, element coverage and licenses. A shared dataset or a lineage link alone does not establish suitability for a particular simulation.

## Choosing a potential

- [MLIP alternatives for molecular dynamics, crystals and molecules](${SITE_URL}/alternatives)
- [Comparison guide in Markdown with primary sources](${SITE_URL}/alternatives.md)
- [Model index with canonical profile links and review status](${SITE_URL}/models.md)
- [What MLIP, MLFF, NNP and universal MLIP mean](${SITE_URL}/learn)
- [Search and filter the MLIP directory](${SITE_URL}/models)
- [Compare up to four models side by side](${SITE_URL}/compare)

## Sources and data

- [Complete machine-readable catalogue including papers, code and lineage edges](${SITE_URL}/data/landscape-latest.json)
- [Editorial policy and verification criteria](${SITE_URL}/policy)
- [How to cite the directory and original research](${SITE_URL}/cite)
- [Interactive map and model lineage](${SITE_URL}/)
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
