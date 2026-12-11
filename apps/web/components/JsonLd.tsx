// One structured-data block (lib/structured-data). Rendered in the page code, so crawlers that run no
// JavaScript read it. `<` is escaped so a title can't close the script tag.
export default function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
