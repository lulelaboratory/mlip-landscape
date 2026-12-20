import { comparisons, guideIntro, guideTitle } from "@/data/alternatives";
import { markdown, SITE_URL } from "../discovery";

export const dynamic = "force-static";

export function GET() {
  const sections = comparisons.map(({ question, answer, options, check, anchor, compareHref }) => {
    const rows = options.map(({ label, href, distinction, source }) =>
      `- [${label}](${SITE_URL}${href}) — ${distinction} [Source](${source})`
    );
    return [
      `## ${question}`, answer, rows.join("\n"),
      "### What to test", check,
      `[Compare all three](${SITE_URL}${compareHref}) · [Guide section](${SITE_URL}/alternatives#${anchor})`,
    ].join("\n\n");
  });
  return markdown([
    `# ${guideTitle}`, `[MLIP Hub](${SITE_URL}/alternatives)`, guideIntro, ...sections,
    `[Model directory](${SITE_URL}/models) · [Selection checklist](${SITE_URL}/learn#compare) · [Citation guidance](${SITE_URL}/cite)`,
  ].join("\n\n"), "/alternatives");
}
