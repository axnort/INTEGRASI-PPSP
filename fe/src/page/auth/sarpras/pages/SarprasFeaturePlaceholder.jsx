import { Link } from "react-router";

export default function SarprasFeaturePlaceholder({ title, description, actions = [] }) {
  return (
    <section className="card shadow-sm border-0 p-4">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions.length > 0 && (
        <div className="page-actions">
          {actions.map((action) => (
            <Link key={action.to} to={action.to} className="action-link">
              {action.label}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
