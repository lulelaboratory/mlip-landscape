export const SITE_URL = "https://www.mliphub.com";

export function markdown(text: string, canonical: string) {
  return new Response(text.trim() + "\n", {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Link: `<${SITE_URL}${canonical}>; rel="canonical", <${SITE_URL}/llms.txt>; rel="describedby"`,
    },
  });
}
