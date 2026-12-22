import { calculateWeightedScore } from "@/lib/scoring";
import { generateId } from "@/lib/utils";
import type {
  AnalysisIssue,
  AnalysisResultPayload,
  BeforeAfterSuggestion,
  CategoryScores,
  InterviewFeedback,
  InterviewQuestion,
  JobMatchComparisonRow,
  JobMatchResult,
  KeywordItem,
  RecruiterHighlight,
  RecruiterReviewResult,
  SectionAnalysisItem,
} from "@/types";

// =============================================================================
// Curated Skill & Terminology Dictionary for Real Evidence Extraction
// =============================================================================
const SKILL_DICTIONARY: Array<{
  term: string;
  category: KeywordItem["category"];
  patterns: RegExp[];
}> = [
  // Programming languages
  { term: "JavaScript", category: "technical", patterns: [/\bjavascript\b/i, /\bjs\b/] },
  { term: "TypeScript", category: "technical", patterns: [/\btypescript\b/i, /\bts\b/] },
  { term: "Python", category: "technical", patterns: [/\bpython\b/i] },
  { term: "Java", category: "technical", patterns: [/\bjava\b(?!script)/i] },
  { term: "C++", category: "technical", patterns: [/\bc\+\+/i] },
  { term: "C#", category: "technical", patterns: [/\bc#/i, /\bc-sharp\b/i] },
  { term: "Go", category: "technical", patterns: [/\bgolang\b/i, /\bgo\s+programming\b/i] },
  { term: "Rust", category: "technical", patterns: [/\brust\b/i] },
  { term: "PHP", category: "technical", patterns: [/\bphp\b/i] },
  { term: "Ruby", category: "technical", patterns: [/\bruby\b/i] },
  { term: "SQL", category: "technical", patterns: [/\bsql\b/i] },
  { term: "HTML", category: "technical", patterns: [/\bhtml5?\b/i] },
  { term: "CSS", category: "technical", patterns: [/\bcss3?\b/i] },
  { term: "Kotlin", category: "technical", patterns: [/\bkotlin\b/i] },
  { term: "Swift", category: "technical", patterns: [/\bswift\b/i] },
  { term: "R", category: "technical", patterns: [/\br\s+programming\b/i, /\brstudio\b/i] },
  { term: "REST APIs", category: "technical", patterns: [/\brest\s*(api|apis|ful)?\b/i] },
  { term: "GraphQL", category: "technical", patterns: [/\bgraphql\b/i] },
  { term: "Microservices", category: "technical", patterns: [/\bmicroservices?\b/i] },
  { term: "Data Structures", category: "technical", patterns: [/\bdata\s+structures?\b/i] },
  { term: "Machine Learning", category: "technical", patterns: [/\bmachine\s+learning\b/i, /\bml\b/] },
  { term: "Deep Learning", category: "technical", patterns: [/\bdeep\s+learning\b/i] },
  { term: "NLP", category: "technical", patterns: [/\bnlp\b/i, /\bnatural\s+language\s+processing\b/i] },
  { term: "Data Analysis", category: "technical", patterns: [/\bdata\s+analy(sis|tics)\b/i] },
  { term: "System Design", category: "technical", patterns: [/\bsystem\s+design\b/i] },
  { term: "OOP", category: "technical", patterns: [/\boop\b/i, /\bobject[- ]oriented\b/i] },

  // Frameworks & Libraries
  { term: "React", category: "frameworks", patterns: [/\breact(\.js|js)?\b/i] },
  { term: "Next.js", category: "frameworks", patterns: [/\bnext(\.js|js)\b/i] },
  { term: "Angular", category: "frameworks", patterns: [/\bangular\b/i] },
  { term: "Vue.js", category: "frameworks", patterns: [/\bvue(\.js|js)?\b/i] },
  { term: "Node.js", category: "frameworks", patterns: [/\bnode(\.js|js)\b/i] },
  { term: "Express.js", category: "frameworks", patterns: [/\bexpress(\.js|js)?\b/i] },
  { term: "Django", category: "frameworks", patterns: [/\bdjango\b/i] },
  { term: "Flask", category: "frameworks", patterns: [/\bflask\b/i] },
  { term: "FastAPI", category: "frameworks", patterns: [/\bfastapi\b/i] },
  { term: "Spring Boot", category: "frameworks", patterns: [/\bspring\s*boot\b/i] },
  { term: "Tailwind CSS", category: "frameworks", patterns: [/\btailwind(\s*css)?\b/i] },
  { term: "Bootstrap", category: "frameworks", patterns: [/\bbootstrap\b/i] },
  { term: "Redux", category: "frameworks", patterns: [/\bredux\b/i] },
  { term: "TensorFlow", category: "frameworks", patterns: [/\btensorflow\b/i] },
  { term: "PyTorch", category: "frameworks", patterns: [/\bpytorch\b/i] },
  { term: "Pandas", category: "frameworks", patterns: [/\bpandas\b/i] },
  { term: "NumPy", category: "frameworks", patterns: [/\bnumpy\b/i] },
  { term: "Scikit-learn", category: "frameworks", patterns: [/\bscikit[- ]learn\b/i, /\bsklearn\b/i] },
  { term: "Flutter", category: "frameworks", patterns: [/\bflutter\b/i] },
  { term: "React Native", category: "frameworks", patterns: [/\breact\s+native\b/i] },

  // Tools, Databases & Cloud
  { term: "Git", category: "tools", patterns: [/\bgit\b(?!hub|lab)/i] },
  { term: "GitHub", category: "tools", patterns: [/\bgithub\b/i] },
  { term: "GitLab", category: "tools", patterns: [/\bgitlab\b/i] },
  { term: "Docker", category: "tools", patterns: [/\bdocker\b/i] },
  { term: "Kubernetes", category: "tools", patterns: [/\bkubernetes\b/i, /\bk8s\b/i] },
  { term: "AWS", category: "tools", patterns: [/\baws\b/i, /\bamazon\s+web\s+services\b/i] },
  { term: "Azure", category: "tools", patterns: [/\bazure\b/i] },
  { term: "Google Cloud (GCP)", category: "tools", patterns: [/\bgcp\b/i, /\bgoogle\s+cloud\b/i] },
  { term: "PostgreSQL", category: "tools", patterns: [/\bpostgres(ql)?\b/i] },
  { term: "MySQL", category: "tools", patterns: [/\bmysql\b/i] },
  { term: "MongoDB", category: "tools", patterns: [/\bmongodb\b/i] },
  { term: "Redis", category: "tools", patterns: [/\bredis\b/i] },
  { term: "Firebase", category: "tools", patterns: [/\bfirebase\b/i] },
  { term: "Supabase", category: "tools", patterns: [/\bsupabase\b/i] },
  { term: "CI/CD", category: "tools", patterns: [/\bci\/cd\b/i, /\bgithub\s+actions\b/i, /\bjenkins\b/i] },
  { term: "Terraform", category: "tools", patterns: [/\bterraform\b/i] },
  { term: "Linux", category: "tools", patterns: [/\blinux\b/i, /\bubuntu\b/i] },
  { term: "Figma", category: "tools", patterns: [/\bfigma\b/i] },
  { term: "Jira", category: "tools", patterns: [/\bjira\b/i] },
  { term: "Excel", category: "tools", patterns: [/\bexcel\b/i, /\bspreadsheets?\b/i] },
  { term: "Power BI", category: "tools", patterns: [/\bpower\s*bi\b/i] },
  { term: "Tableau", category: "tools", patterns: [/\btableau\b/i] },
  { term: "Playwright", category: "tools", patterns: [/\bplaywright\b/i] },
  { term: "Cypress", category: "tools", patterns: [/\bcypress\b/i] },
  { term: "Jest", category: "tools", patterns: [/\bjest\b/i] },
  { term: "Vitest", category: "tools", patterns: [/\bvitest\b/i] },
  { term: "Postman", category: "tools", patterns: [/\bpostman\b/i] },
  { term: "Salesforce", category: "tools", patterns: [/\bsalesforce\b/i] },
  { term: "HubSpot", category: "tools", patterns: [/\bhubspot\b/i] },
  { term: "Google Analytics", category: "tools", patterns: [/\bgoogle\s+analytics\b/i, /\bga4\b/i] },
  { term: "Sentry", category: "tools", patterns: [/\bsentry\b/i] },
  { term: "OpenTelemetry", category: "tools", patterns: [/\bopentelemetry\b/i] },
  { term: "VS Code", category: "tools", patterns: [/\bvs\s*code\b/i] },
  { term: "Vercel", category: "tools", patterns: [/\bvercel\b/i] },
  { term: "Netlify", category: "tools", patterns: [/\bnetlify\b/i] },
  { term: "Stripe", category: "tools", patterns: [/\bstripe\b/i] },

  // Industry / Domain
  { term: "Agile / Scrum", category: "industry", patterns: [/\bagile\b/i, /\bscrum\b/i, /\bkanban\b/i] },
  { term: "UI/UX Design", category: "industry", patterns: [/\bui\/ux\b/i, /\buser\s+experience\b/i, /\buser\s+interface\b/i] },
  { term: "Accessibility (WCAG)", category: "industry", patterns: [/\bwcag\b/i, /\baccessibility\b/i, /\ba11y\b/i] },
  { term: "SEO", category: "industry", patterns: [/\bseo\b/i, /\bsearch\s+engine\s+optimization\b/i] },
  { term: "Design Systems", category: "industry", patterns: [/\bdesign\s+systems?\b/i, /\bcomponent\s+library\b/i] },
  { term: "DevOps", category: "industry", patterns: [/\bdevops\b/i] },
  { term: "Security / OWASP", category: "industry", patterns: [/\bowasp\b/i, /\bcybersecurity\b/i, /\bsecurity\b/i] },
  { term: "Core Web Vitals", category: "industry", patterns: [/\bcore\s+web\s+vitals\b/i, /\blcp\b/i] },
  { term: "Testing / QA", category: "industry", patterns: [/\bunit\s+test(ing|s)?\b/i, /\bautomated\s+test(ing|s)?\b/i, /\bqa\b/i] },
  { term: "Product Management", category: "industry", patterns: [/\bproduct\s+manage(ment|r)\b/i, /\broadmap\b/i] },
  { term: "SaaS", category: "industry", patterns: [/\bsaas\b/i, /\bb2b\b/i] },
  { term: "E-commerce", category: "industry", patterns: [/\be-?commerce\b/i] },
  { term: "Financial Modeling", category: "industry", patterns: [/\bfinancial\s+modeling\b/i, /\bforecasting\b/i] },
  { term: "Content Strategy", category: "industry", patterns: [/\bcontent\s+strategy\b/i, /\bcopywriting\b/i] },
  { term: "Project Management", category: "industry", patterns: [/\bproject\s+management\b/i] },
  { term: "Performance Optimization", category: "industry", patterns: [/\bperformance\s+(optimiz|tuning|profiling)/i] },

  // Soft Skills
  { term: "Leadership", category: "soft", patterns: [/\bled\b/i, /\bleadership\b/i, /\bmentor(ed|ing)?\b/i] },
  { term: "Communication", category: "soft", patterns: [/\bcommunicat(ion|ed|ing)\b/i, /\bpresent(ed|ation)\b/i] },
  { term: "Collaboration", category: "soft", patterns: [/\bcollaborat(ed|ion|ive)\b/i, /\bcross[- ]functional\b/i, /\bpartnered\b/i] },
  { term: "Problem Solving", category: "soft", patterns: [/\bproblem[- ]solving\b/i, /\btroubleshoot(ing|ed)?\b/i, /\bdebugg(ed|ing)\b/i] },
  { term: "Stakeholder Management", category: "soft", patterns: [/\bstakeholders?\b/i] },
  { term: "Documentation", category: "soft", patterns: [/\bdocument(ed|ation)\b/i, /\btechnical\s+writing\b/i] },
  { term: "Time Management", category: "soft", patterns: [/\btime\s+management\b/i, /\bprioritiz(ed|ing)\b/i] },

  // Certifications
  { term: "AWS Certified", category: "certifications", patterns: [/\baws\s+certified\b/i] },
  { term: "PMP", category: "certifications", patterns: [/\bpmp\b/i] },
  { term: "Scrum Master (CSM)", category: "certifications", patterns: [/\bcsm\b/i, /\bcertified\s+scrum\s+master\b/i] },
  { term: "Azure Certified", category: "certifications", patterns: [/\bazure\s+certified\b/i, /\baz-\d{3}\b/i] },
  { term: "Google Cloud Certified", category: "certifications", patterns: [/\bgoogle\s+cloud\s+certified\b/i] },
  { term: "CPA", category: "certifications", patterns: [/\bcpa\b/i] },
  { term: "CFA", category: "certifications", patterns: [/\bcfa\b/i] },
  { term: "CompTIA", category: "certifications", patterns: [/\bcomptia\b/i, /\bsecurity\+\b/i] },
];

const WEAK_OPENERS: Array<{ pattern: RegExp; replacement: string; reason: string }> = [
  {
    pattern: /^(?:[-•*]\s*)?worked\s+on\s+/i,
    replacement: "Developed and delivered ",
    reason: "Replaces passive 'Worked on' phrasing with direct ownership.",
  },
  {
    pattern: /^(?:[-•*]\s*)?helped\s+(?:with\s+|to\s+)?/i,
    replacement: "Contributed to ",
    reason: "Replaces vague 'Helped' with clearer professional phrasing.",
  },
  {
    pattern: /^(?:[-•*]\s*)?responsible\s+for\s+/i,
    replacement: "Managed ",
    reason: "Shifts from job-description language to action-driven wording.",
  },
  {
    pattern: /^(?:[-•*]\s*)?assisted\s+(?:with\s+|in\s+)?/i,
    replacement: "Supported ",
    reason: "Tightens opening phrasing while keeping contribution truthful.",
  },
  {
    pattern: /^(?:[-•*]\s*)?tasked\s+with\s+/i,
    replacement: "Executed ",
    reason: "Opens with the action you took rather than an assignment.",
  },
  {
    pattern: /^(?:[-•*]\s*)?handled\s+/i,
    replacement: "Coordinated ",
    reason: "Replaces informal 'Handled' with a stronger professional verb.",
  },
  {
    pattern: /^(?:[-•*]\s*)?did\s+/i,
    replacement: "Completed ",
    reason: "Replaces generic 'Did' with a more descriptive verb.",
  },
  {
    pattern: /^(?:[-•*]\s*)?made\s+/i,
    replacement: "Created ",
    reason: "Replaces casual 'Made' with clearer professional language.",
  },
];

const BUZZWORDS = [
  "hard worker",
  "hardworking",
  "team player",
  "self-starter",
  "go-getter",
  "detail-oriented",
  "results-driven",
  "results oriented",
  "synergy",
  "think outside the box",
  "passionate about",
  "fast learner",
  "dynamic professional",
  "proven track record",
];

const STRONG_VERBS = new Set([
  "architected", "built", "created", "delivered", "designed", "developed",
  "engineered", "implemented", "launched", "led", "migrated", "optimized",
  "orchestrated", "profiled", "reduced", "refactored", "resolved", "shipped",
  "streamlined", "automated", "analyzed", "coordinated", "established",
  "improved", "increased", "integrated", "maintained", "mentored", "modernized",
  "owned", "partnered", "pioneered", "published", "scaled", "secured", "spearheaded",
  "structured", "tested", "transformed", "validated", "wrote", "managed", "executed",
  "collaborated", "supported", "drove", "directed", "evaluated", "achieved",
]);

const SECTION_PATTERNS: Record<string, RegExp> = {
  "Professional Summary": /^(?:professional\s+)?(?:summary|profile|objective|about(?:\s+me)?|executive\s+summary)\s*:?$/i,
  "Work Experience": /^(?:work\s+|professional\s+|relevant\s+)?(?:experience|employment(?:\s+history)?|career\s+history)\s*:?$/i,
  Education: /^(?:education|academic(?:\s+background)?|qualifications)\s*:?$/i,
  "Technical Skills": /^(?:technical\s+|core\s+|key\s+)?(?:skills|competencies|technologies|tech\s+stack|tools)\s*:?$/i,
  Projects: /^(?:key\s+|selected\s+|personal\s+|academic\s+)?projects\s*:?$/i,
  Certifications: /^(?:certifications?|licenses?(?:\s*&\s*certifications?)?|credentials)\s*:?$/i,
  Achievements: /^(?:achievements?|awards?|honors?|accomplishments?)\s*:?$/i,
  Languages: /^languages?\s*:?$/i,
};

function cleanLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

function detectSections(text: string): {
  found: string[];
  bodies: Record<string, string[]>;
} {
  const lines = cleanLines(text);
  const found: string[] = [];
  const bodies: Record<string, string[]> = {};
  let current = "Header";
  bodies[current] = [];

  for (const line of lines) {
    const stripped = line.replace(/[:\-_]+$/, "").trim();
    let matchedSection: string | null = null;
    if (stripped.length <= 40) {
      for (const [name, rx] of Object.entries(SECTION_PATTERNS)) {
        if (rx.test(stripped)) {
          matchedSection = name;
          break;
        }
      }
    }
    if (matchedSection) {
      current = matchedSection;
      if (!found.includes(current)) found.push(current);
      if (!bodies[current]) bodies[current] = [];
    } else {
      if (!bodies[current]) bodies[current] = [];
      bodies[current].push(line);
    }
  }
  return { found, bodies };
}

function extractBullets(lines: string[]): string[] {
  const bullets: string[] = [];
  for (const line of lines) {
    if (/^[-•*▪◦]\s+\S/.test(line) || /^\d+[.)]\s+\S/.test(line)) {
      bullets.push(line.replace(/^([-•*▪◦]|\d+[.)])\s+/, "").trim());
    } else if (line.length > 48 && /[.!?]$/.test(line)) {
      bullets.push(line);
    }
  }
  return bullets;
}

function findSnippet(text: string, pattern: RegExp): string {
  const lines = cleanLines(text);
  for (const line of lines) {
    if (pattern.test(line)) {
      return line.length > 110 ? `${line.slice(0, 107)}…` : line;
    }
  }
  return "";
}

function extractSkillsFromText(text: string): KeywordItem[] {
  const found: KeywordItem[] = [];
  for (const item of SKILL_DICTIONARY) {
    for (const rx of item.patterns) {
      if (rx.test(text)) {
        found.push({
          term: item.term,
          category: item.category,
          evidence: findSnippet(text, rx),
        });
        break;
      }
    }
  }
  return found;
}

function extractNameGuess(text: string): string {
  const lines = cleanLines(text);
  for (const line of lines.slice(0, 5)) {
    if (
      line.length >= 3 &&
      line.length <= 42 &&
      !/@|http|www|\d{3}[-.)]\s*\d{3}/i.test(line) &&
      /^[A-Za-z][A-Za-z\s.'-]+$/.test(line)
    ) {
      return line;
    }
  }
  return "Candidate";
}

function buildLocalJobMatch(
  resumeText: string,
  jobDescription: string,
  jobTitle?: string
): { jobMatch: JobMatchResult; matched: KeywordItem[]; partial: KeywordItem[]; missing: KeywordItem[] } {
  const jdSkills = extractSkillsFromText(jobDescription);
  const resumeSkills = extractSkillsFromText(resumeText);
  const resumeSkillSet = new Set(resumeSkills.map((s) => s.term));
  const resumeLower = resumeText.toLowerCase();

  const matched: KeywordItem[] = [];
  const partial: KeywordItem[] = [];
  const missing: KeywordItem[] = [];

  for (const skill of jdSkills) {
    if (resumeSkillSet.has(skill.term)) {
      const ev = resumeSkills.find((r) => r.term === skill.term)?.evidence || "";
      matched.push({ ...skill, evidence: ev });
    } else {
      const firstToken = skill.term.toLowerCase().split(/[\s/(]/)[0];
      if (firstToken.length >= 4 && resumeLower.includes(firstToken)) {
        partial.push({ ...skill, evidence: "Related term mentioned; clarify direct usage." });
      } else {
        missing.push(skill);
      }
    }
  }

  // Extract requirement lines from job description
  const jdLines = cleanLines(jobDescription)
    .filter((l) => l.length >= 25 && l.length <= 220)
    .filter(
      (l) =>
        /^[-•*]\s+/.test(l) ||
        /\b(years?|experience|proficien|knowledge|strong|familiar|bachelor|degree|master|skills?|ability|required|preferred|must)\b/i.test(
          l
        )
    )
    .slice(0, 10);

  const comparison: JobMatchComparisonRow[] = jdLines.map((line) => {
    const cleanReq = line.replace(/^[-•*]\s+/, "").trim();
    const reqSkills = extractSkillsFromText(cleanReq);
    const words = cleanReq
      .toLowerCase()
      .replace(/[^a-z0-9+#.\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !["with", "have", "from", "that", "this", "your", "team", "work", "using", "strong", "experience", "years", "ability", "skills", "knowledge", "preferred", "required", "plus", "good"].includes(w));

    const matchedWords = words.filter((w) => resumeLower.includes(w));
    const ratio = words.length > 0 ? matchedWords.length / words.length : 0;

    let status: JobMatchComparisonRow["status"] = "not_evidenced";
    if (reqSkills.length > 0) {
      const reqHit = reqSkills.filter((s) => resumeSkillSet.has(s.term)).length;
      if (reqHit === reqSkills.length) status = "matched";
      else if (reqHit > 0 || ratio >= 0.4) status = "partial";
    } else if (ratio >= 0.55) {
      status = "matched";
    } else if (ratio >= 0.25) {
      status = "partial";
    }

    const evidenceTerm = matchedWords[0] || reqSkills[0]?.term;
    const evidence =
      status !== "not_evidenced" && evidenceTerm
        ? findSnippet(resumeText, new RegExp(evidenceTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"))
        : "";

    return {
      requirement: cleanReq,
      resumeEvidence: evidence,
      status,
      recommendation:
        status === "matched"
          ? "Evidenced in resume."
          : status === "partial"
          ? "Make this connection clearer with concrete context from your actual work."
          : "Only add if you genuinely possess this qualification.",
    };
  });

  // Years of experience check
  const jdYearsMatch = jobDescription.match(/(\d+)\+?\s*years?/i);
  const resumeYearsMatches = resumeText.match(/(\d+)\+?\s*years?/gi) || [];
  let experienceAlignment = 72;
  if (jdYearsMatch) {
    const reqYears = Number(jdYearsMatch[1]);
    const resumeMax = resumeYearsMatches.reduce((max, m) => {
      const n = Number(m.match(/\d+/)?.[0] || 0);
      return Math.max(max, n);
    }, 0);
    if (resumeMax >= reqYears) experienceAlignment = 92;
    else if (resumeMax > 0) experienceAlignment = Math.max(45, Math.round((resumeMax / reqYears) * 85));
    else {
      // Fallback: count date spans like 2020 - 2024
      const years = (resumeText.match(/\b(19|20)\d{2}\b/g) || []).map(Number);
      if (years.length >= 2) {
        const span = new Date().getFullYear() - Math.min(...years);
        experienceAlignment = span >= reqYears ? 86 : Math.max(48, Math.round((span / reqYears) * 80));
      } else {
        experienceAlignment = 58;
      }
    }
  } else if (comparison.length > 0) {
    const hitCount = comparison.filter((c) => c.status === "matched").length;
    const partCount = comparison.filter((c) => c.status === "partial").length;
    experienceAlignment = Math.min(95, Math.round(((hitCount + partCount * 0.5) / comparison.length) * 100));
  }

  const jdNeedsDegree = /\b(bachelor|master|b\.?s\.?|m\.?s\.?|ph\.?d|degree|computer science)\b/i.test(jobDescription);
  const resumeHasDegree = /\b(bachelor|master|b\.?s\.?|b\.?tech|b\.?e\.?|m\.?s\.?|m\.?tech|ph\.?d|mba|degree|university|college|b\.?sc|m\.?sc)\b/i.test(resumeText);
  const educationAlignment = jdNeedsDegree ? (resumeHasDegree ? 90 : 45) : resumeHasDegree ? 85 : null;

  const skillsTotal = jdSkills.length;
  const skillsMatch =
    skillsTotal > 0
      ? Math.round(((matched.length + partial.length * 0.5) / skillsTotal) * 100)
      : Math.min(82, Math.max(45, resumeSkills.length * 8));

  const keywordCoverage =
    skillsTotal > 0 ? Math.round((matched.length / skillsTotal) * 100) : skillsMatch;

  const overallMatchScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        skillsMatch * 0.45 +
          experienceAlignment * 0.3 +
          keywordCoverage * 0.15 +
          (educationAlignment ?? 75) * 0.1
      )
    )
  );

  const matchingQualifications = matched.map(
    (m) => `${m.term}${m.evidence ? ` — evidenced in "${m.evidence}"` : ""}`
  );
  if (resumeHasDegree && jdNeedsDegree) {
    matchingQualifications.push("Relevant academic degree evidenced in Education section.");
  }

  const missingRequirements = missing.map(
    (m) => `${m.term} (${m.category}) is mentioned in the job description but not found in your resume.`
  );

  const transferableSkills = partial.map(
    (p) => `${p.term} — related phrasing detected; clarify concrete experience if applicable.`
  );

  const recommendations: string[] = [];
  if (missing.length > 0) {
    recommendations.push(
      `Review missing role terms (${missing.slice(0, 5).map((m) => m.term).join(", ")}). Add them only if you have real experience with them.`
    );
  }
  if (jobTitle && !resumeLower.includes(jobTitle.toLowerCase())) {
    recommendations.push(
      `Consider tailoring your summary headline toward "${jobTitle}" if it accurately reflects your experience.`
    );
  }
  if (comparison.some((c) => c.status === "partial")) {
    recommendations.push(
      "Expand partial-match bullets to clearly state the tools, scope, and responsibilities you handled."
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      "Strong keyword alignment. Focus next on concise, action-led bullet points and verifying all facts."
    );
  }

  return {
    jobMatch: {
      overallMatchScore,
      skillsMatch,
      experienceAlignment,
      educationAlignment,
      keywordCoverage,
      matchingQualifications:
        matchingQualifications.length > 0
          ? matchingQualifications
          : ["Upload a more detailed job description with specific skills for richer matching."],
      missingRequirements,
      transferableSkills,
      recommendations,
      comparison,
    },
    matched,
    partial,
    missing,
  };
}

// =============================================================================
// Public Local Engine Functions
// =============================================================================

export function analyzeResumeLocally(input: {
  resumeText: string;
  targetRole?: string;
  companyName?: string;
  jobDescription?: string;
}): AnalysisResultPayload {
  const text = input.resumeText.trim();
  const lines = cleanLines(text);
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const { found: sectionsFound, bodies } = detectSections(text);
  const allSkills = extractSkillsFromText(text);

  // Contact signals
  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text);
  const hasPhone = /(?:\+?\d[\d\s\-()]{7,}\d)/.test(text);
  const hasLinkedIn = /linkedin\.com/i.test(text);
  const hasPortfolioOrGithub = /(github\.com|gitlab\.com|https?:\/\/|portfolio|\.dev\b|\.io\b)/i.test(text);

  const experienceLines = bodies["Work Experience"] || [];
  const allBullets = extractBullets(experienceLines.length > 0 ? experienceLines : lines);
  const quantifiedBullets = allBullets.filter((b) =>
    /(\d+%|\$\d|\d+\+|\b\d+\s*(users?|clients?|customers?|teams?|projects?|squads?|engineers?|hours?|days?|months?|people|k\b|m\b))/i.test(
      b
    )
  );
  const strongVerbBullets = allBullets.filter((b) => {
    const first = b.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, "") || "";
    return STRONG_VERBS.has(first);
  });

  const dateMatches = text.match(/\b(19|20)\d{2}\b/g) || [];
  const firstPersonCount = (text.match(/\b(I|me|my|mine)\b/g) || []).length;
  const buzzwordsFound = BUZZWORDS.filter((bw) =>
    new RegExp(`\\b${bw.replace(/\s+/g, "\\s+")}\\b`, "i").test(text)
  );

  // Collect real issues & before/after suggestions directly from user's text
  const issues: AnalysisIssue[] = [];
  const beforeAfter: BeforeAfterSuggestion[] = [];
  const strengths: string[] = [];
  const weaknesses: string[] = [];

  // Contact checks
  if (!hasEmail || !hasPhone) {
    issues.push({
      id: generateId("iss"),
      title: `Missing contact details (${[!hasEmail && "email", !hasPhone && "phone"].filter(Boolean).join(", ")})`,
      severity: "critical",
      section: "Contact Information",
      description: "Recruiters and ATS parsers expect a reachable email address and phone number at the top of your resume.",
      originalText: "",
      suggestedText: "Add your email address and phone number in plain text inside the header.",
      reason: "Ensures hiring teams can contact you and parsers identify candidate details cleanly.",
      resolved: false,
    });
    weaknesses.push("Missing email or phone number in the contact header.");
  } else {
    strengths.push("Contact header includes both an email address and phone number.");
  }

  if (!hasLinkedIn && !hasPortfolioOrGithub) {
    issues.push({
      id: generateId("iss"),
      title: "Add a LinkedIn, GitHub, or portfolio link",
      severity: "minor",
      section: "Contact Information",
      description: "Including a professional profile or portfolio link helps reviewers verify your projects and background quickly.",
      originalText: "",
      suggestedText: "linkedin.com/in/your-profile | github.com/your-handle",
      reason: "Provides optional third-party context without adding clutter.",
      resolved: false,
    });
  } else {
    strengths.push("Includes external professional link(s) for quick verification.");
  }

  // Required sections check
  const coreSections = ["Work Experience", "Education", "Technical Skills"];
  for (const sec of coreSections) {
    if (!sectionsFound.includes(sec)) {
      issues.push({
        id: generateId("iss"),
        title: `Standard "${sec}" heading not detected`,
        severity: sec === "Work Experience" ? "high" : "medium",
        section: sec,
        description: `Common ATS parsers look for clear standard headings like "${sec}". Creative or missing labels can reduce parsing accuracy.`,
        originalText: "",
        suggestedText: `Add a clear section heading labeled "${sec}".`,
        reason: "Improves automated parsing reliability and human scannability.",
        resolved: false,
      });
      weaknesses.push(`No standard "${sec}" section heading detected.`);
    }
  }

  if (!sectionsFound.includes("Professional Summary")) {
    issues.push({
      id: generateId("iss"),
      title: "Consider adding a concise Professional Summary",
      severity: "medium",
      section: "Professional Summary",
      description: "A 2–3 sentence summary at the top immediately frames your focus, years of experience, and target role.",
      originalText: "",
      suggestedText: input.targetRole
        ? `Write 2 concise sentences highlighting your core strengths aligned with ${input.targetRole}.`
        : "Write 2 concise sentences summarizing your experience level, strongest skills, and target role.",
      reason: "Helps reviewers grasp your positioning during a brief first-pass scan.",
      resolved: false,
    });
  } else {
    strengths.push("Includes a clear Professional Summary section.");
  }

  // Weak/passive bullet openers found verbatim in user's document
  let weakCount = 0;
  for (const line of lines) {
    for (const rule of WEAK_OPENERS) {
      if (rule.pattern.test(line) && line.length > 22) {
        weakCount += 1;
        const improved = line
          .replace(/^[-•*]\s*/, "")
          .replace(rule.pattern, rule.replacement)
          .trim();
        if (issues.filter((i) => i.title.includes("Strengthen passive")).length < 4) {
          issues.push({
            id: generateId("iss"),
            title: `Strengthen passive phrasing in bullet`,
            severity: "high",
            section: "Work Experience",
            description: `Opening with passive phrasing weakens perceived ownership. ${rule.reason}`,
            originalText: line.replace(/^[-•*]\s*/, ""),
            suggestedText: improved,
            reason: `${rule.reason} No metrics or facts were invented.`,
            resolved: false,
          });
        }
        if (beforeAfter.length < 3) {
          beforeAfter.push({
            id: generateId("ba"),
            section: "Work Experience",
            label: "Stronger Action Verb",
            original: line.replace(/^[-•*]\s*/, ""),
            improved,
            reason: `${rule.reason} Strictly preserves your original facts.`,
            status: "pending",
          });
        }
        break;
      }
    }
  }

  // Buzzwords check
  if (buzzwordsFound.length > 0) {
    const bwLine = findSnippet(text, new RegExp(buzzwordsFound[0], "i"));
    issues.push({
      id: generateId("iss"),
      title: `Replace generic buzzword(s): ${buzzwordsFound.slice(0, 3).join(", ")}`,
      severity: "medium",
      section: "Content Quality",
      description: "Generic self-descriptors carry less weight than concrete responsibilities or projects that demonstrate those traits.",
      originalText: bwLine,
      suggestedText: "Show this quality through a concrete example, tool, or project outcome from your actual work.",
      reason: "Evidence-backed statements are far more persuasive to reviewers.",
      resolved: false,
    });
    weaknesses.push(`Contains generic buzzwords (${buzzwordsFound.slice(0, 3).join(", ")}).`);
  }

  // First-person pronoun check
  if (firstPersonCount >= 3) {
    issues.push({
      id: generateId("iss"),
      title: "Remove first-person pronouns (I, my, me)",
      severity: "minor",
      section: "Grammar & Clarity",
      description: `Detected ${firstPersonCount} uses of first-person pronouns. Standard resumes omit "I" and "my" and begin bullets directly with verbs.`,
      originalText: findSnippet(text, /\b(I|my|me)\s+[a-z]/i),
      suggestedText: "Start the sentence directly with an action verb (e.g., 'Built…', 'Managed…', 'Designed…').",
      reason: "Keeps tone concise and aligned with professional resume conventions.",
      resolved: false,
    });
  }

  // Word count / density
  if (wordCount < 180) {
    issues.push({
      id: generateId("iss"),
      title: "Resume content is quite brief",
      severity: "high",
      section: "Content Quality",
      description: `Detected only ${wordCount} words. Most effective resumes range from 300 to 800 words to provide sufficient evidence of skills and scope.`,
      originalText: "",
      suggestedText: "Add concise bullet points describing your key responsibilities, tools used, and project outcomes.",
      reason: "Gives both reviewers and ATS tools enough context to evaluate your background.",
      resolved: false,
    });
    weaknesses.push(`Brief document length (${wordCount} words) limits available evidence.`);
  } else if (wordCount > 1100) {
    issues.push({
      id: generateId("iss"),
      title: "Resume may be overly dense",
      severity: "medium",
      section: "Formatting & Structure",
      description: `Detected ${wordCount} words. Consider trimming older or redundant details so the strongest highlights stand out quickly.`,
      originalText: "",
      suggestedText: "Tighten repetitive bullets to 1–2 crisp lines focused on relevant responsibilities.",
      reason: "Shorter, focused resumes are faster to scan.",
      resolved: false,
    });
    weaknesses.push(`High word count (${wordCount} words) may reduce scannability.`);
  } else {
    strengths.push(`Balanced document length (${wordCount} words) suitable for focused scanning.`);
  }

  // Impact & quantification check
  const impactRatio = allBullets.length > 0 ? quantifiedBullets.length / allBullets.length : 0;
  if (allBullets.length >= 3 && impactRatio < 0.25) {
    issues.push({
      id: generateId("iss"),
      title: "Add truthful scope or measurable outcomes where available",
      severity: "high",
      section: "Professional Impact",
      description: `Only ${quantifiedBullets.length} of ${allBullets.length} bullet-like lines include concrete numbers, team sizes, or scope indicators.`,
      originalText: allBullets[0] || "",
      suggestedText: "Where factually accurate, mention team size, user count, project volume, or frequency — never invent metrics.",
      reason: "Concrete scope makes your contributions easier to picture.",
      resolved: false,
    });
    weaknesses.push("Limited measurable scope or outcome details across bullet points.");
  } else if (quantifiedBullets.length >= 2) {
    strengths.push(`Includes ${quantifiedBullets.length} bullet(s) with concrete numbers or scope indicators.`);
  }

  // Strong action verbs strength
  if (strongVerbBullets.length >= 2) {
    strengths.push(`Uses strong action verbs across ${strongVerbBullets.length} resume line(s).`);
  }

  if (allSkills.length >= 6) {
    strengths.push(`Evidences ${allSkills.length} recognizable skills and tools (${allSkills.slice(0, 5).map((s) => s.term).join(", ")}).`);
  } else if (allSkills.length === 0) {
    weaknesses.push("Few standard industry/technical skills detected from dictionary matching.");
  }

  // Job match if JD provided
  const hasJd = Boolean(input.jobDescription && input.jobDescription.trim().length >= 30);
  let jobMatch: JobMatchResult | null = null;
  let matchedKeywords: KeywordItem[] = allSkills;
  let partialKeywords: KeywordItem[] = [];
  let missingKeywords: KeywordItem[] = [];

  if (hasJd) {
    const jm = buildLocalJobMatch(text, input.jobDescription!.trim(), input.targetRole);
    jobMatch = jm.jobMatch;
    matchedKeywords = jm.matched;
    partialKeywords = jm.partial;
    missingKeywords = jm.missing;

    if (missingKeywords.length > 0) {
      issues.push({
        id: generateId("iss"),
        title: `Missing job description keywords (${missingKeywords.length})`,
        severity: missingKeywords.length >= 4 ? "high" : "medium",
        section: "Skills & Keywords",
        description: `The pasted job description references: ${missingKeywords.slice(0, 6).map((k) => k.term).join(", ")}. Only add terms you genuinely have experience with.`,
        originalText: "",
        suggestedText: "Weave any truthful matching skills directly into your Work Experience and Technical Skills sections.",
        reason: "Improves keyword clarity for both reviewers and automated screening tools.",
        resolved: false,
      });
    }
  }

  // Compute deterministic category scores grounded in signals
  const atsScore = Math.max(
    25,
    Math.min(
      98,
      38 +
        (hasEmail ? 12 : 0) +
        (hasPhone ? 10 : 0) +
        (sectionsFound.includes("Work Experience") ? 12 : 0) +
        (sectionsFound.includes("Education") ? 8 : 0) +
        (sectionsFound.includes("Technical Skills") ? 8 : 0) +
        (sectionsFound.includes("Professional Summary") ? 5 : 0) +
        (dateMatches.length >= 2 ? 5 : 0) -
        (wordCount < 140 ? 15 : 0)
    )
  );

  const contentScore = Math.max(
    25,
    Math.min(
      96,
      50 +
        (wordCount >= 220 && wordCount <= 950 ? 18 : wordCount >= 140 ? 8 : -10) +
        Math.min(18, allBullets.length * 2.5) -
        buzzwordsFound.length * 4 -
        Math.min(12, weakCount * 3)
    )
  );

  const formattingScore = Math.max(
    30,
    Math.min(
      96,
      48 +
        sectionsFound.length * 8 +
        (allBullets.length >= 3 ? 10 : 0) +
        (hasLinkedIn || hasPortfolioOrGithub ? 4 : 0) -
        (wordCount > 1200 ? 12 : 0)
    )
  );

  const grammarScore = Math.max(
    35,
    Math.min(
      96,
      86 -
        firstPersonCount * 3 -
        Math.min(18, weakCount * 4) -
        buzzwordsFound.length * 2 +
        (strongVerbBullets.length >= 2 ? 6 : 0)
    )
  );

  const impactScore = Math.max(
    25,
    Math.min(
      95,
      42 +
        Math.round(impactRatio * 38) +
        Math.min(15, strongVerbBullets.length * 3) -
        Math.min(15, weakCount * 3)
    )
  );

  const keywordScore =
    hasJd && jobMatch && typeof jobMatch.skillsMatch === "number"
      ? Math.max(20, Math.min(98, jobMatch.skillsMatch))
      : Math.max(30, Math.min(92, 42 + Math.min(48, allSkills.length * 4.5)));

  const scores: CategoryScores = {
    ats: Math.round(atsScore),
    content: Math.round(contentScore),
    formatting: Math.round(formattingScore),
    grammar: Math.round(grammarScore),
    impact: Math.round(impactScore),
    keywords: Math.round(keywordScore),
  };

  const weighted = calculateWeightedScore(scores);

  // Section-by-section breakdown
  const sectionAnalysis: SectionAnalysisItem[] = [
    {
      name: "Contact Information",
      status: hasEmail && hasPhone ? "strong" : hasEmail || hasPhone ? "needs_work" : "missing",
      score: Math.min(100, (hasEmail ? 40 : 0) + (hasPhone ? 35 : 0) + (hasLinkedIn ? 15 : 0) + (hasPortfolioOrGithub ? 10 : 0)),
      strengths: [
        hasEmail ? "Email address detected." : "",
        hasPhone ? "Phone number detected." : "",
        hasLinkedIn ? "LinkedIn link detected." : "",
        hasPortfolioOrGithub ? "Portfolio / GitHub link detected." : "",
      ].filter(Boolean),
      problems: [!hasEmail ? "No email address detected." : "", !hasPhone ? "No phone number detected." : ""].filter(Boolean),
      suggestions: [!hasLinkedIn ? "Add your LinkedIn URL if active." : ""].filter(Boolean),
    },
    ...["Professional Summary", "Work Experience", "Technical Skills", "Projects", "Education", "Certifications"].map(
      (name): SectionAnalysisItem => {
        const present = sectionsFound.includes(name);
        const bodyLines = bodies[name] || [];
        if (!present) {
          return {
            name,
            status: name === "Certifications" || name === "Projects" ? "needs_work" : "missing",
            score: null,
            strengths: [],
            problems: [`No standard "${name}" heading detected.`],
            suggestions: [`Add a clearly labeled "${name}" section if applicable to your background.`],
          };
        }
        const secBullets = extractBullets(bodyLines);
        const score = Math.min(
          94,
          Math.max(52, 62 + Math.min(20, bodyLines.length * 3) + Math.min(12, secBullets.length * 2))
        );
        return {
          name,
          status: score >= 82 ? "strong" : score >= 70 ? "good" : "needs_work",
          score,
          strengths: [`Section detected with ${bodyLines.length} line(s) of content.`],
          problems: bodyLines.length < 2 ? ["Very little detail found under this heading."] : [],
          suggestions:
            name === "Work Experience" && weakCount > 0
              ? ["Replace passive bullet openers with direct action verbs."]
              : [],
        };
      }
    ),
  ];

  // Recruiter View local simulation
  const recruiterReview = generateRecruiterReviewLocally({
    resumeText: text,
    targetRole: input.targetRole,
  });

  const summary = `Parsed ${wordCount} words across ${sectionsFound.length} recognized section(s) and detected ${allSkills.length} relevant skill(s)/tool(s). ${
    hasJd && jobMatch
      ? `Against the pasted job description, estimated requirement alignment is ${jobMatch.overallMatchScore}% (${matchedKeywords.length} matched skill(s), ${missingKeywords.length} not evidenced). `
      : ""
  }${
    issues.length > 0
      ? `Top focus area: ${issues[0].title}.`
      : "Clean overall structure ready for final polishing."
  }`;

  const recommendations = issues.slice(0, 5).map((i) => i.title);
  if (recommendations.length === 0) {
    recommendations.push("Review formatting spacing and tailor your summary for each specific posting.");
  }

  return {
    summary,
    scores,
    weightsUsed: weighted.weightsUsed,
    overallScore: weighted.overallScore,
    scoreExplanations: {
      ats: `Based on standard headings (${sectionsFound.length} found), contact info completeness, and date parsing (${dateMatches.length} year tokens). Estimate only.`,
      content: `Evaluated ${wordCount} words, ${allBullets.length} bullet lines, passive phrasing (${weakCount}), and buzzwords (${buzzwordsFound.length}).`,
      formatting: `Assessed structural consistency across detected sections and bullet formatting.`,
      grammar: `Checked first-person pronoun usage (${firstPersonCount}), passive openers (${weakCount}), and verb variety.`,
      impact: `Found ${quantifiedBullets.length} of ${allBullets.length || 1} bullets with measurable scope/numbers and ${strongVerbBullets.length} strong verb openers.`,
      keywords: hasJd
        ? `Compared ${matchedKeywords.length + partialKeywords.length + missingKeywords.length} skill/tool terms extracted from your pasted job description.`
        : `Identified ${allSkills.length} recognizable skills, tools, frameworks, and certifications directly from your document.`,
    },
    strengths: strengths.length > 0 ? strengths : ["Readable text extracted cleanly from your document."],
    weaknesses: weaknesses.length > 0 ? weaknesses : ["No major structural gaps detected by automated checks."],
    issues,
    keywords: {
      matched: matchedKeywords,
      partial: partialKeywords,
      missing: missingKeywords,
    },
    sectionAnalysis,
    jobMatch,
    recommendations,
    beforeAfter,
    recruiterReview,
    providerMeta: {
      provider: "local-engine",
      model: "deterministic-nlp-v1",
      analyzedAt: new Date().toISOString(),
    },
  };
}

export function matchJobLocally(input: {
  resumeText: string;
  jobTitle: string;
  companyName?: string;
  jobDescription: string;
}): JobMatchResult {
  return buildLocalJobMatch(
    input.resumeText,
    input.jobDescription,
    input.jobTitle
  ).jobMatch;
}

export function generateRecruiterReviewLocally(input: {
  resumeText: string;
  targetRole?: string;
}): RecruiterReviewResult {
  const lines = cleanLines(input.resumeText);
  const { found: sectionsFound } = detectSections(input.resumeText);
  const skills = extractSkillsFromText(input.resumeText);
  const highlights: RecruiterHighlight[] = [];

  for (const line of lines) {
    if (highlights.length >= 6) break;
    const first = line.replace(/^[-•*]\s*/, "").split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, "") || "";
    if (STRONG_VERBS.has(first) && line.length > 35 && highlights.filter((h) => h.type === "strength").length < 2) {
      highlights.push({
        quote: line.replace(/^[-•*]\s*/, ""),
        section: "Work Experience",
        type: "strength",
        note: "Strong action-led bullet immediately signals ownership.",
      });
    } else if (WEAK_OPENERS.some((r) => r.pattern.test(line)) && highlights.filter((h) => h.type === "concern").length < 2) {
      highlights.push({
        quote: line.replace(/^[-•*]\s*/, ""),
        section: "Work Experience",
        type: "concern",
        note: "Passive opener softens the impact of this responsibility.",
      });
    }
  }

  const hardToFindInfo: string[] = [];
  if (!sectionsFound.includes("Professional Summary")) {
    hardToFindInfo.push("No top-level summary makes target role positioning slower to identify.");
    highlights.push({
      quote: "Professional Summary missing",
      section: "Header / Summary",
      type: "hard_to_find",
      note: "A 2-line summary helps orient a reviewer in seconds.",
    });
  }
  if (!sectionsFound.includes("Technical Skills")) {
    hardToFindInfo.push("Skills are not grouped in a dedicated scannable section.");
  }
  if (!/(linkedin\.com|github\.com|https?:\/\/)/i.test(input.resumeText)) {
    hardToFindInfo.push("No portfolio, GitHub, or LinkedIn link spotted.");
  }

  const words = input.resumeText.split(/\s+/).filter(Boolean).length;
  const years = (input.resumeText.match(/\b(19|20)\d{2}\b/g) || []).map(Number);
  const yearRange =
    years.length >= 2 ? `${Math.min(...years)}–${Math.max(...years)}` : "Not clearly dated";

  return {
    firstImpressionSummary: `AI Simulation (Local Scan): Extracted ${words} words across ${sectionsFound.length} standard section(s) (${yearRange}). ${
      skills.length > 0
        ? `Most visible skills include ${skills.slice(0, 5).map((s) => s.term).join(", ")}.`
        : "Skills could be made easier to scan in a dedicated section."
    }`,
    noticeableStrengths: [
      skills.length >= 4
        ? `${skills.length} clear skills and tools stand out during scanning.`
        : "Document text is readable and extractable.",
      sectionsFound.includes("Work Experience")
        ? "Work Experience section uses a recognizable heading."
        : "Clean line-by-line text flow.",
    ],
    hardToFindInfo:
      hardToFindInfo.length > 0
        ? hardToFindInfo
        : ["Core sections and contact information are positioned cleanly."],
    areasOfConcern: [
      highlights.some((h) => h.type === "concern")
        ? "Some bullets begin with passive verbs (see highlighted quotes)."
        : "Verify that key achievements are prioritized at the top of each role.",
    ],
    prominentSkills: skills.slice(0, 10).map((s) => s.term),
    careerProgressionClarity:
      years.length >= 2
        ? `Timeline spans ${yearRange}; ensure roles are listed in reverse-chronological order.`
        : "Few clear year markers found; include start and end dates for each role.",
    readabilityAssessment:
      words >= 200 && words <= 900
        ? `Comfortable density (${words} words) for a rapid first-pass review.`
        : `Document length (${words} words) may feel either sparse or dense on first glance.`,
    visualHierarchyRecommendations: [
      "Keep section headings bold, uppercase, and consistently spaced.",
      "Place role title, company, and dates on a clean top line per entry.",
    ],
    suggestedImprovements: [
      "Lead every bullet with a strong action verb aligned to your real contribution.",
      "Group skills into concise lines so reviewers spot core tools in under 5 seconds.",
    ],
    highlights,
  };
}

export function rewriteTextLocally(input: {
  text: string;
  action: string;
}): { rewritten: string; explanation: string; alternatives: string[] } {
  let revised = input.text.trim();
  const notes: string[] = [];

  for (const rule of WEAK_OPENERS) {
    if (rule.pattern.test(revised)) {
      revised = revised.replace(rule.pattern, rule.replacement);
      notes.push(rule.reason);
      break;
    }
  }

  revised = revised
    .replace(/\bI\s+/g, "")
    .replace(/\bvery\s+/gi, "")
    .replace(/\breally\s+/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (revised.length > 0) {
    revised = revised.charAt(0).toUpperCase() + revised.slice(1);
    if (!/[.!?]$/.test(revised) && revised.length > 25) revised += ".";
  }

  if (input.action === "concise") {
    revised = revised
      .replace(/\bin order to\b/gi, "to")
      .replace(/\bdue to the fact that\b/gi, "because")
      .replace(/\ba wide variety of\b/gi, "various");
    notes.push("Tightened wordy phrasing while preserving all factual content.");
  }

  if (input.action === "action_verbs" && !STRONG_VERBS.has(revised.split(/\s+/)[0].toLowerCase().replace(/[^a-z]/g, ""))) {
    notes.push("Consider opening with a verb that accurately reflects your role (e.g., Built, Designed, Coordinated, Analyzed).");
  }

  return {
    rewritten: revised,
    explanation:
      notes.join(" ") ||
      "Cleaned capitalization, punctuation, and filler words locally. Configure GEMINI_API_KEY or OPENAI_API_KEY for full AI rewrites.",
    alternatives: [],
  };
}

export function generateCoverLetterLocally(input: {
  resumeText: string;
  companyName: string;
  jobTitle: string;
  hiringManager?: string;
  tone: string;
  additionalInfo?: string;
}): { content: string; notes: string[] } {
  const name = extractNameGuess(input.resumeText);
  const skills = extractSkillsFromText(input.resumeText).slice(0, 6).map((s) => s.term);
  const { bodies } = detectSections(input.resumeText);
  const bullets = extractBullets(bodies["Work Experience"] || []).slice(0, 2);
  const greeting = input.hiringManager?.trim()
    ? `Dear ${input.hiringManager.trim()},`
    : "Dear Hiring Team,";

  const skillSentence =
    skills.length > 0
      ? `My hands-on background spans ${skills.join(", ")}, which I apply to build dependable, well-structured work.`
      : "My background emphasizes clear execution, collaboration, and continuous learning.";

  const expParagraph =
    bullets.length > 0
      ? `In my recent experience, key highlights include: ${bullets
          .map((b) => b.replace(/[.]+$/, ""))
          .join("; ")}. ${input.additionalInfo?.trim() ? input.additionalInfo.trim() : ""}`.trim()
      : input.additionalInfo?.trim() ||
        "I bring a thoughtful, detail-conscious approach and would be glad to share relevant examples from my portfolio and past projects.";

  const content = `${greeting}

I am writing to apply for the ${input.jobTitle} position at ${input.companyName}. ${skillSentence}

${expParagraph}

I would welcome the opportunity to discuss how my experience and approach align with what your team at ${input.companyName} is building. Thank you for your time and consideration.

Sincerely,
${name}`;

  return {
    content,
    notes: [
      "Drafted locally from your actual resume text and extracted skills. Review and personalize before sending.",
      "Add GEMINI_API_KEY or OPENAI_API_KEY in .env.local for deeper AI-written drafts.",
    ],
  };
}

export function generateInterviewQuestionsLocally(input: {
  resumeText: string;
  jobTitle: string;
}): InterviewQuestion[] {
  const skills = extractSkillsFromText(input.resumeText).slice(0, 4);
  const { bodies } = detectSections(input.resumeText);
  const bullets = extractBullets(bodies["Work Experience"] || []);
  const firstBullet = bullets[0] || "";
  const primarySkill = skills[0]?.term || "your core technical stack";
  const secondSkill = skills[1]?.term || "problem-solving";

  const questions: InterviewQuestion[] = [
    {
      id: "q1",
      category: "resume_based",
      question: firstBullet
        ? `Walk me through this experience from your resume: "${firstBullet.slice(0, 110)}${firstBullet.length > 110 ? "…" : ""}" What was your exact role and the hardest decision you made?`
        : `Which project on your resume best prepares you for the ${input.jobTitle} role, and why?`,
      whyAsked: "Verifies real ownership, depth of contribution, and decision-making.",
      answerStructure: "Context → Your specific actions → Key tradeoff → Outcome/Lesson",
      resumeEvidence: firstBullet || "Extracted from your submitted resume.",
      tips: ["Focus on what you personally built or decided.", "Be honest about scope and collaboration."],
      exampleAnswer: "Outline the initial problem, explain your concrete steps, and close with what you learned.",
    },
    {
      id: "q2",
      category: "technical",
      question: `How have you applied ${primarySkill} in a real project, and what pitfalls would you warn a newer teammate about?`,
      whyAsked: "Tests practical mastery beyond textbook definitions.",
      answerStructure: "Real scenario → Best practice → Pitfall encountered → Resolution",
      resumeEvidence: skills[0]?.evidence || `Skill mentioned: ${primarySkill}`,
      tips: ["Use a concrete example rather than abstract theory.", "Mention how you tested or validated your work."],
      exampleAnswer: `Reference a specific situation where ${primarySkill} mattered and describe the tradeoff you chose.`,
    },
    {
      id: "q3",
      category: "role_specific",
      question: `For a ${input.jobTitle} role, how would you combine ${primarySkill} with ${secondSkill} during your first 60 days?`,
      whyAsked: "Checks role readiness and practical prioritization.",
      answerStructure: "Learn context → Quick reliable win → Longer-term improvement",
      resumeEvidence: `${primarySkill}${skills[1] ? ` & ${secondSkill}` : ""} found in resume.`,
      tips: ["Show curiosity about existing workflows before proposing big changes."],
      exampleAnswer: "Describe learning the team's goals first, pairing on a scoped task, and documenting improvements.",
    },
    {
      id: "q4",
      category: "behavioral",
      question: "Tell me about a time a project plan changed unexpectedly or a deadline tightened. How did you respond?",
      whyAsked: "Assesses adaptability, communication, and calm prioritization.",
      answerStructure: "STAR: Situation → Task → Action → Result",
      resumeEvidence: "General behavioral prompt tailored to role seniority.",
      tips: ["Keep the situation brief and spend most time on your actions and communication."],
      exampleAnswer: "Explain how you re-prioritized scope, aligned stakeholders early, and delivered reliably.",
    },
    {
      id: "q5",
      category: "situational",
      question: "Imagine a stakeholder asks for a quick change that risks quality or maintainability. How would you handle the conversation?",
      whyAsked: "Evaluates judgment and constructive pushback.",
      answerStructure: "Acknowledge goal → Explain concrete risk → Offer balanced options",
      resumeEvidence: "Assesses cross-functional collaboration.",
      tips: ["Frame tradeoffs around user or business impact rather than personal preference."],
      exampleAnswer: "Propose a pragmatic phased path that solves the urgent need without creating hidden risk.",
    },
  ];

  return questions;
}

export function evaluateAnswerLocally(input: { answer: string }): InterviewFeedback {
  const words = input.answer.trim().split(/\s+/).filter(Boolean).length;
  const hasContext = /\b(when|at|during|project|team|company|situation|task)\b/i.test(input.answer);
  const hasAction = /\b(built|created|led|designed|implemented|analyzed|coordinated|resolved|tested|worked|developed|i\s+[a-z]+ed)\b/i.test(input.answer);
  const hasResult = /\b(result|outcome|improved|reduced|learned|completed|delivered|helped|enabled)\b/i.test(input.answer);

  const clarityScore = Math.max(
    40,
    Math.min(92, (words >= 40 && words <= 240 ? 78 : words >= 20 ? 64 : 46) + (hasContext ? 6 : 0) + (hasAction ? 6 : 0))
  );
  const relevanceScore = Math.max(
    40,
    Math.min(92, 55 + (hasContext ? 10 : 0) + (hasAction ? 14 : 0) + (hasResult ? 12 : 0))
  );

  const strengths: string[] = [];
  const improvements: string[] = [];
  if (hasContext) strengths.push("Sets context clearly at the start of the story.");
  else improvements.push("Add a quick 1-sentence setup explaining the situation or goal.");
  if (hasAction) strengths.push("Highlights concrete actions you personally took.");
  else improvements.push("State the specific steps you took using active verbs.");
  if (hasResult) strengths.push("Includes a clear outcome or takeaway.");
  else improvements.push("Close with the result or what you learned from the experience.");
  if (words < 35) improvements.push("Expand your answer slightly (aim for 60–160 words when speaking).");

  return {
    clarityScore,
    relevanceScore,
    structureFeedback:
      hasContext && hasAction && hasResult
        ? "Good STAR-like flow covering context, action, and outcome."
        : "Aim for a clear Situation → Action → Result flow so interviewers follow your reasoning effortlessly.",
    strengths: strengths.length > 0 ? strengths : ["Direct attempt at addressing the prompt."],
    improvements: improvements.length > 0 ? improvements : ["Tighten pacing and keep examples grounded in real work."],
    suggestedRevision: input.answer.trim(),
  };
}
