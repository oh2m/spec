const STEPS = [
  {
    title: "Fill in the form",
    text: "Open the File Generator. It starts with an example person, so replace or remove the example details and answers with your own.",
    tab: "generator",
    action: "Open File Generator",
  },
  {
    title: "Download and check",
    text: "Download your .oh2m file, then load it in the Validator to see it decoded into plain questions and answers.",
    tab: "validator",
    action: "Open Validator",
  },
  {
    title: "Share with your AI",
    text: "Give your AI the Layer 1 details and the answers the Validator shows. It can't decode Layer 2 from the file alone. Share only what you're comfortable with.",
  },
];

export default function StartHere({ onOpenTab }) {
  return (
    <section className="card" style={{ marginBottom: "2rem" }} aria-labelledby="start-here">
      <h2 id="start-here" style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "1rem" }}>
        Start here
      </h2>
      <ol style={{ listStyle: "none", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.25rem" }}>
        {STEPS.map((step, i) => (
          <li key={step.title} style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "0.5rem" }}>
            <h3 style={{ fontSize: "0.95rem", fontWeight: 700 }}>
              {i + 1}. {step.title}
            </h3>
            <p style={{ fontSize: "0.875rem", color: "var(--text-muted)" }}>{step.text}</p>
            {step.tab && (
              <button className="btn btn-secondary" style={{ marginTop: "auto", fontSize: "0.8rem", padding: "0.4rem 0.8rem" }} onClick={() => onOpenTab(step.tab)}>
                {step.action}
              </button>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
