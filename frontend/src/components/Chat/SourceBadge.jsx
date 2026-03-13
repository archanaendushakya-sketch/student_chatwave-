/**
 * SourceBadge — Small teal pill showing the source of a bot answer.
 */

export default function SourceBadge({ source }) {
  const iconMap = {
    pdf: "📄",
    word: "📝",
    excel: "📊",
    image: "🖼️",
    announcement: "📢",
  };

  return (
    <span className="source-badge">
      <span className="source-badge-icon">{iconMap[source.type] || "📌"}</span>
      {source.name}
    </span>
  );
}
