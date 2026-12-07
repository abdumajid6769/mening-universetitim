import { ExternalLink } from "lucide-react";

export function ReferenceLink({ label, url }: { label: string; url: string }) {
  const host = new URL(url).hostname;

  return (
    <a className="reference-link" href={url}>
      <span>{label}<small>{host}</small></span>
      <ExternalLink size={17} strokeWidth={1.7} aria-hidden="true" />
    </a>
  );
}
