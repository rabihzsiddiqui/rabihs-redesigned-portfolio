interface ActionLinkProps {
  href: string;
  label: string;
}

export default function ActionLink({ href, label }: ActionLinkProps) {
  const isPrimary = label === "LAUNCH";

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`plate ${isPrimary ? "is-primary" : ""}`}
    >
      {label}
    </a>
  );
}
