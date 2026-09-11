import type { ReactNode } from "react";

type AuthCardProps = {
  children: ReactNode;
  description: string;
  eyebrow: string;
  title: string;
};

export function AuthCard({
  children,
  description,
  eyebrow,
  title,
}: AuthCardProps) {
  return (
    <section className="auth-card">
      <div className="brand-mark" aria-hidden="true">
        M
      </div>
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="auth-description">{description}</p>
      {children}
    </section>
  );
}
