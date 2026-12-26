/* The "Find my ground" card: a small orb, one line, one button.
   Every step of the first mission uses it, so they all look the same. */

export default function GroundCard({ icon, title, children }) {
  return (
    <div style={{ textAlign: "center", padding: "36px 24px 28px", background: "#FFFFFF", borderRadius: 20, boxShadow: "var(--shadow-card)" }}>
      <div
        style={{
          width: 64, height: 64, borderRadius: "50%", margin: "0 auto 18px", fontSize: 28,
          background: "radial-gradient(circle at 32% 28%, #A9C9E8, #3E6B6A 70%)",
          boxShadow: "0 4px 14px -4px rgba(62,107,106,0.55), inset 0 1px 1px rgba(255,255,255,0.4)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}
      >
        {icon}
      </div>
      <p className="bhumi-display" style={{ fontSize: 19, color: "#1C1710", lineHeight: 1.35, margin: "0 auto 10px", maxWidth: 380 }}>{title}</p>
      {children}
    </div>
  );
}

export function GroundLine({ children, style }) {
  return <p style={{ fontSize: 13.5, color: "#8A7F68", lineHeight: 1.6, margin: "0 auto 22px", maxWidth: 360, ...style }}>{children}</p>;
}

export function GroundButton({ children, ...props }) {
  return (
    <button
      type="button"
      {...props}
      style={{
        border: "none", borderRadius: 999, color: "#fff", fontSize: 14.5, fontWeight: 600, padding: "13px 28px", fontFamily: "inherit",
        cursor: props.disabled ? "default" : "pointer", opacity: props.disabled ? 0.45 : 1,
        background: "linear-gradient(135deg, #4E8A47, #2D6B22)",
        boxShadow: "0 6px 16px -4px rgba(45,107,34,0.5)",
      }}
    >
      {children}
    </button>
  );
}
