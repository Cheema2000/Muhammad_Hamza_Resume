import fs from "node:fs";
import path from "node:path";
import Chat from "./chat";

// Shows the PDF link only once public/Muhammad_Hamza_Resume.pdf exists.
const hasPdf = fs.existsSync(path.join(process.cwd(), "public", "Muhammad_Hamza_Resume.pdf"));

const facts = [
  ["Now", "Open to new roles · contract at CGI ended Dec 2026"],
  ["Experience", "iOS consultant at CGI (Swift) · Software engineer at Lads Technologies (APIs, Kotlin)"],
  ["Builds", "Claude agent apps with MCP, RAG, Python data pipelines"],
  ["Education", "M.A.Sc. Computer Engineering, Memorial University"],
  ["Certified", "Azure AZ-900 · Claude Code 101 · Claude Platform 101"],
];

export default function Home() {
  return (
    <main className="shell">
      <aside className="profile">
        <p className="eyebrow">Interactive resume</p>
        <h1>Muhammad Hamza</h1>
        <p className="role">Software Engineer · Applied AI, Python &amp; iOS</p>
        <p className="loc">St. John&apos;s, NL, Canada</p>

        <dl className="facts">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>

        <nav className="links">
          <a href="mailto:muhammadhamzacheema786@gmail.com">Email</a>
          <a href="https://github.com/Cheema2000" target="_blank" rel="noreferrer">GitHub</a>
          <a href="https://linkedin.com/in/muhammad-hamza-bsa" target="_blank" rel="noreferrer">LinkedIn</a>
          {hasPdf && <a href="/Muhammad_Hamza_Resume.pdf" target="_blank" rel="noreferrer">Resume PDF</a>}
        </nav>

        <p className="how">
          How it works: your question searches a knowledge base of Muhammad&apos;s experience, and
          Claude answers only from the sections it finds. The sources are shown under every answer.
        </p>
      </aside>

      <Chat />
    </main>
  );
}
