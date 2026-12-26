export default function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="card">
      <div className="empty-box">
        {Icon && <Icon size={28} strokeWidth={1.6} />}
        <div className="empty-title">{title}</div>
        {description && <div className="empty-desc">{description}</div>}
      </div>
    </div>
  );
}
