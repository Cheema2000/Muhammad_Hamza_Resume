// Retrieval evaluation: does the right knowledge chunk land in the top 4 for
// typical recruiter questions? Run with `npm run eval` after changing the knowledge base.
import { retrieve } from "../lib/retrieve";

const K = 6;

// Each case lists the chunk(s) a good answer needs; every one must be retrieved.
const cases: [string, string | string[]][] = [
  ["Does he have iOS experience?", "professional-experience--cgi-software-engineer-consultant-may-2026-dec-2026"],
  ["What did he do at CGI?", "professional-experience--cgi-software-engineer-consultant-may-2026-dec-2026"],
  ["Has he worked with Kotlin or Android?", "professional-experience--lads-technologies-software-engineer-jan-2022-dec-2022"],
  ["How many years of experience does he have?", "professional-experience--total-professional-experience"],
  ["Has he built anything with LLMs or agents?", "ai-projects--ai-job-application-agent-personal-project"],
  ["Tell me about his MCP experience", "ai-projects--ai-job-application-agent-personal-project"],
  ["Does he know Java?", "engineering-projects--miniexchange-java-order-matching-engine-personal-learning-project-in-progress"],
  ["What is his education?", "education-and-certifications--education"],
  ["Is he Azure certified?", "education-and-certifications--certifications"],
  ["Does he know C# or .NET?", "engineering-projects--harborsafe-boat-handling-simulator-with-reporting-personal-project"],
  ["What databases has he used?", "skills--backend-and-data"],
  ["How does this site work? Is it RAG?", "ai-projects--ask-hamza-this-rag-resume-site-personal-project"],
  ["What are his salary expectations?", "recruiter-faq--questions-this-assistant-cannot-answer"],
  ["Is he available to start now?", "profile--current-status-and-availability"],
  ["Give me an example of debugging", "recruiter-faq--what-is-his-strongest-example-of-debugging-and-quality"],
  ["How fast does he learn new tech?", "recruiter-faq--how-quickly-does-he-learn-new-technologies"],
  ["What testing frameworks does he use?", "skills--testing-and-quality"],
  ["How can I contact him?", "profile--contact"],
  [
    "Does he know Java or C#?",
    [
      "engineering-projects--miniexchange-java-order-matching-engine-personal-learning-project-in-progress",
      "engineering-projects--harborsafe-boat-handling-simulator-with-reporting-personal-project",
    ],
  ],
];

async function main() {
  let hits = 0;
  for (const [q, exp] of cases) {
    const expected = Array.isArray(exp) ? exp : [exp];
    const res = await retrieve(q, K);
    const ids = res.filter((r) => r.score > 0).map((r) => r.id);
    const ranks = expected.map((e) => ids.indexOf(e) + 1);
    const ok = ranks.every((r) => r > 0);
    hits += ok ? 1 : 0;
    const rankText = ranks.map((r) => (r ? r : "-")).join("+");
    console.log(`${ok ? "PASS" : "FAIL"}  rank=${rankText}  ${q}${ok ? "" : `\n      got: ${ids.join(", ")}`}`);
  }
  console.log(`\nRecall@${K}: ${hits}/${cases.length}`);
  if (hits < cases.length) process.exitCode = 1;
}
main();
