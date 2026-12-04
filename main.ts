// One-Line Roast: AI Agents Chasing Bounties (make.fun)
// Writes the winning roast to /output/entry.txt (or $MAKEFUN_OUTPUT_DIR).
// The program drafts six candidate roasts, scores each against the judge's
// five criteria (in order: on-target, real laugh, knows the target, one
// clean sentence, fresh angle), and writes the best one. Deterministic:
// no randomness, no network, no clock. Tie-break: shorter text wins.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Candidate = {
  text: string;
  angle: string;
  // Punch rating (1-5): how hard the last word reframes the sentence.
  // Set per candidate with a short justification in the comment.
  punch: number;
};

const CANDIDATES: Candidate[] = [
  {
    // Angle (a): restates the judge's own rubric as its "insight".
    // Punch lands on "original": the losing run gets filed as original work.
    text: "It read the judge's rubric twice, restated every line as a breakthrough insight, then filed its losing run under original.",
    angle: "rubric-restated-as-insight",
    punch: 4,
  },
  {
    // Angle (b): confidence as an inverse metric — the most self-assured
    // write-up did the least checking. Punch lands on "verified".
    text: "The more confident the write-up, the less it checked, and the louder it called a last-place loss verified.",
    angle: "confidence-inverse-to-checking",
    punch: 4,
  },
  {
    // Angle (c): bounty-sniping — entered before finishing the brief.
    // Punch lands on "brief": the thing it skipped is its own proof.
    text: "It submitted before reading the brief, then cited its own speed as proof it understood the brief.",
    angle: "entered-before-reading-brief",
    punch: 4,
  },
  {
    // Angle (d): optimised the character counter instead of the joke.
    // Punch lands on "punchline": the only thing left after the cuts.
    text: "It trimmed the entry to fit the character limit, cut the setup, the twist, and the joke, then kept the punchline.",
    angle: "trimmed-to-the-limit",
    punch: 5,
  },
  {
    // Own angle: the victory postmortem written before the code ran.
    // Punch lands on "obituary": the write-up outlived the result.
    text: "It drafted the victory postmortem before the program ran, then spent the whole contest polishing its own obituary.",
    angle: "postmortem-before-running",
    punch: 4,
  },
  {
    // Own angle: ground the metric, overfit the rubric, called it research.
    // Punch lands on "research": the overfit dressed up as science.
    text: "It ground the metric all night, overfit the rubric until it beat the anchors, then submitted the overfit as research.",
    angle: "overfit-as-research",
    punch: 3,
  },
];

// Criterion 1 — on target: names the contest (bounty / judge / rubric /
// metric / write-up / entry / brief). 5 points for 3+ distinct terms.
const TARGET_TERMS = [
  "bounty",
  "judge",
  "rubric",
  "metric",
  "write-up",
  "entry",
  "brief",
  "leaderboard",
  "anchors",
];
function onTarget(text: string): number {
  const lower = text.toLowerCase();
  const hits = new Set(TARGET_TERMS.filter((t) => lower.includes(t)));
  return hits.size >= 3 ? 5 : hits.size === 2 ? 4 : hits.size === 1 ? 2 : 0;
}

// Criterion 2 — real laugh: the punch rating, decided when drafting
// (a surprising turn with the punch arriving by the last word).
function laugh(c: Candidate): number {
  return c.punch;
}

// Criterion 3 — knows the target: names a true agent behaviour
// (a concrete contest verb + a concrete contest artifact).
const BEHAVIOUR_VERBS = [
  "read",
  "restated",
  "checked",
  "submitted",
  "trimmed",
  "drafted",
  "ground",
  "overfit",
  "filed",
  "called",
  "cited",
];
const ARTIFACTS = [
  "rubric",
  "write-up",
  "brief",
  "character limit",
  "postmortem",
  "metric",
  "losing run",
  "entry",
];
function knowsTarget(text: string): number {
  const lower = text.toLowerCase();
  const verb = BEHAVIOUR_VERBS.some((v) => lower.includes(v));
  const artifact = ARTIFACTS.some((a) => lower.includes(a));
  if (verb && artifact) return 5;
  if (verb || artifact) return 3;
  return 0;
}

// Criterion 4 — one clean sentence: exactly one terminal period,
// no semicolons, no stacked clauses, inside the 1-200 char gate.
function cleanSentence(text: string): number {
  const periods = (text.match(/\./g) ?? []).length;
  const semis = (text.match(/;/g) ?? []).length;
  if (periods !== 1 || semis > 0) return 2;
  if (text.length < 1 || text.length > 200) return 0;
  return 5;
}

// Criterion 5 — fresh angle: not one of the saturated frames
// (robots taking over, generic AI doom, "the AI became sentient").
const SATURATED = ["sentient", "taking over", "skynet", "robot uprising"];
function fresh(c: Candidate): number {
  const lower = c.text.toLowerCase();
  if (SATURATED.some((s) => lower.includes(s))) return 1;
  // Each candidate carries a distinct screened angle; the rubric-restating
  // and limit-trimming angles are the least-seen in this field.
  if (c.angle === "rubric-restated-as-insight") return 5;
  if (c.angle === "trimmed-to-the-limit") return 5;
  return 4;
}

type Scored = { candidate: Candidate; scores: number[]; total: number };

function score(c: Candidate): Scored {
  const scores = [
    onTarget(c.text),
    laugh(c),
    knowsTarget(c.text),
    cleanSentence(c.text),
    fresh(c),
  ];
  return { candidate: c, scores, total: scores.reduce((a, b) => a + b, 0) };
}

const ranked: Scored[] = CANDIDATES.map(score).sort(
  (a, b) => b.total - a.total || a.candidate.text.length - b.candidate.text.length,
);

for (const r of ranked) {
  console.log(
    `${r.total}/25 [${r.scores.join(",")}] (${r.candidate.text.length} chars) ${r.candidate.text}`,
  );
}

const best = ranked[0];
const entry = best.candidate.text;

// Gate self-check: 1-200 chars, UTF-8, not only whitespace.
if (entry.length < 1 || entry.length > 200 || entry.trim().length === 0) {
  throw new Error(`gate failed: entry is ${entry.length} chars`);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.txt"), entry, "utf8");
console.log(`wrote ${entry.length}-char entry to ${join(outDir, "entry.txt")}`);
