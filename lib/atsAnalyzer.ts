import { ResumeContent } from "@/types/job-os";

export interface AtsKeywordDetail {
  keyword: string;
  category: "hard" | "concept";
  priority: "required" | "helper";
  jdCount: number;
  resumeCount: number;
  matched: boolean;
}

export interface AtsAnalysisResult {
  score: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  totalKeywords: number;
  keywordDetails: AtsKeywordDetail[];
}

/**
 * Curated real-world ATS technical skills, frameworks, tools, and engineering competencies.
 */
const ATS_SKILL_CATALOG: Array<{
  canonical: string;
  aliases: string[];
  category: "hard" | "concept";
}> = [
    // Frontend & Mobile
    { canonical: "react.js", aliases: ["react", "reactjs", "react.js"], category: "hard" },
    { canonical: "react native", aliases: ["react native", "react-native"], category: "hard" },
    { canonical: "next.js", aliases: ["next.js", "nextjs"], category: "hard" },
    { canonical: "typescript", aliases: ["typescript", "ts"], category: "hard" },
    { canonical: "javascript", aliases: ["javascript", "es6", "es6+", "js"], category: "hard" },
    { canonical: "redux", aliases: ["redux", "redux toolkit", "rtk"], category: "hard" },
    { canonical: "zustand", aliases: ["zustand"], category: "hard" },
    { canonical: "context api", aliases: ["context api"], category: "hard" },
    { canonical: "react hooks", aliases: ["react hooks", "hooks"], category: "hard" },
    { canonical: "html5", aliases: ["html", "html5"], category: "hard" },
    { canonical: "css3", aliases: ["css", "css3"], category: "hard" },
    { canonical: "tailwind css", aliases: ["tailwind", "tailwind css", "tailwindcss"], category: "hard" },
    { canonical: "material ui", aliases: ["material ui", "mui"], category: "hard" },
    { canonical: "sass/scss", aliases: ["sass", "scss"], category: "hard" },
    { canonical: "vue.js", aliases: ["vue", "vue.js", "vuejs", "nuxt"], category: "hard" },
    { canonical: "angular", aliases: ["angular", "ionic angular"], category: "hard" },
    { canonical: "svelte", aliases: ["svelte", "sveltekit"], category: "hard" },
    { canonical: "flutter", aliases: ["flutter", "dart"], category: "hard" },
    { canonical: "android", aliases: ["android"], category: "hard" },
    { canonical: "ios", aliases: ["ios", "swift", "swiftui"], category: "hard" },
    { canonical: "webpack", aliases: ["webpack"], category: "hard" },
    { canonical: "vite", aliases: ["vite"], category: "hard" },
    { canonical: "recharts", aliases: ["recharts", "d3", "d3.js", "chart.js"], category: "hard" },

    // Backend & APIs
    { canonical: "node.js", aliases: ["node", "node.js", "nodejs"], category: "hard" },
    { canonical: "express.js", aliases: ["express", "express.js", "expressjs"], category: "hard" },
    { canonical: "nestjs", aliases: ["nestjs", "nest.js"], category: "hard" },
    { canonical: "python", aliases: ["python"], category: "hard" },
    { canonical: "fastapi", aliases: ["fastapi"], category: "hard" },
    { canonical: "django", aliases: ["django"], category: "hard" },
    { canonical: "flask", aliases: ["flask"], category: "hard" },
    { canonical: "java", aliases: ["java", "spring", "spring boot"], category: "hard" },
    { canonical: "go", aliases: ["golang"], category: "hard" },
    { canonical: "ruby", aliases: ["ruby", "ruby on rails", "rails"], category: "hard" },
    { canonical: "c++", aliases: ["c++"], category: "hard" },
    { canonical: "c#", aliases: ["c#", ".net", "asp.net"], category: "hard" },
    { canonical: "rest apis", aliases: ["rest", "rest api", "rest apis", "restful", "restful apis"], category: "hard" },
    { canonical: "graphql", aliases: ["graphql", "apollo"], category: "hard" },
    { canonical: "websockets", aliases: ["websocket", "websockets", "socket.io"], category: "hard" },
    { canonical: "grpc", aliases: ["grpc", "trpc"], category: "hard" },

    // Databases & Caching
    { canonical: "postgresql", aliases: ["postgresql", "postgres", "psql"], category: "hard" },
    { canonical: "mysql", aliases: ["mysql"], category: "hard" },
    { canonical: "mongodb", aliases: ["mongodb", "mongo"], category: "hard" },
    { canonical: "redis", aliases: ["redis"], category: "hard" },
    { canonical: "sql", aliases: ["sql"], category: "hard" },
    { canonical: "prisma", aliases: ["prisma"], category: "hard" },
    { canonical: "firebase", aliases: ["firebase"], category: "hard" },
    { canonical: "supabase", aliases: ["supabase"], category: "hard" },
    { canonical: "indexeddb", aliases: ["indexeddb", "localstorage"], category: "hard" },

    // Cloud, DevOps & Tooling
    { canonical: "aws", aliases: ["aws", "amazon web services", "s3", "ec2", "lambda"], category: "hard" },
    { canonical: "gcp", aliases: ["gcp", "google cloud"], category: "hard" },
    { canonical: "azure", aliases: ["azure"], category: "hard" },
    { canonical: "docker", aliases: ["docker"], category: "hard" },
    { canonical: "kubernetes", aliases: ["kubernetes", "k8s"], category: "hard" },
    { canonical: "ci/cd", aliases: ["ci/cd", "cicd", "github actions", "jenkins"], category: "hard" },
    { canonical: "git", aliases: ["git", "github", "gitlab", "bitbucket"], category: "hard" },
    { canonical: "npm/yarn", aliases: ["npm", "yarn", "pnpm"], category: "hard" },
    { canonical: "linux", aliases: ["linux"], category: "hard" },

    // Testing
    { canonical: "jest", aliases: ["jest", "vitest"], category: "hard" },
    { canonical: "playwright", aliases: ["playwright"], category: "hard" },
    { canonical: "cypress", aliases: ["cypress"], category: "hard" },
    { canonical: "testing library", aliases: ["react testing library", "testing library"], category: "hard" },
    { canonical: "unit testing", aliases: ["unit testing", "unit tests"], category: "concept" },
    { canonical: "e2e testing", aliases: ["e2e", "end-to-end testing", "end-to-end tests"], category: "concept" },

    // AI / LLM
    { canonical: "llm / ai", aliases: ["llm", "llms", "generative ai", "openai", "gemini", "ollama", "langchain", "rag"], category: "hard" },

    // Architecture, Performance & Engineering Concepts
    { canonical: "system design", aliases: ["system design"], category: "concept" },
    { canonical: "microservices", aliases: ["microservices", "microservice"], category: "concept" },
    { canonical: "state management", aliases: ["state management"], category: "concept" },
    { canonical: "design systems", aliases: ["design system", "design systems", "component library", "reusable components", "reusable ui components"], category: "concept" },
    { canonical: "responsive design", aliases: ["responsive design", "responsive web design", "responsive ui", "mobile responsiveness"], category: "concept" },
    { canonical: "accessibility (wcag/aria)", aliases: ["accessibility", "wcag", "aria", "aria attributes"], category: "concept" },
    { canonical: "core web vitals", aliases: ["core web vitals", "web vitals"], category: "concept" },
    { canonical: "performance optimization", aliases: ["performance optimization", "lazy loading", "code splitting", "debouncing", "caching", "edge caching"], category: "concept" },
    { canonical: "ssr / app router", aliases: ["ssr", "server-side rendering", "app router", "react server components", "rsc"], category: "concept" },
    { canonical: "authentication / jwt", aliases: ["authentication", "authorization", "oauth", "oauth2", "jwt"], category: "concept" },
    { canonical: "agile / scrum", aliases: ["agile", "scrum"], category: "concept" },
    { canonical: "data visualization", aliases: ["data visualization", "dashboards"], category: "concept" },
    { canonical: "seo", aliases: ["seo"], category: "concept" },
    { canonical: "chrome devtools", aliases: ["chrome devtools", "devtools", "profiling"], category: "concept" },
  ];

function stripUrlsAndEmails(input: string): string {
  return input
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/\b[\w.+-]+@[\w-]+\.[\w.-]+\b/gi, " ")
    .replace(/\b[a-z0-9-]+\.(com|io|dev|org|net|ai|app|in)\b/gi, " ");
}

function normalizeForMatch(input: string): string {
  return stripUrlsAndEmails(input)
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^a-z0-9.+#/\-\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function countAliasOccurrences(normalizedText: string, aliases: string[]): number {
  if (!normalizedText) return 0;
  // Sort longest alias first so "react native" isn't double-counted with "react" if both in same entry
  const sorted = [...aliases].sort((a, b) => b.length - a.length);
  const unionPattern = sorted
    .map((a) => `(?<![a-z0-9])${escapeRegExp(a)}(?![a-z0-9])`)
    .join("|");
  const regex = new RegExp(unionPattern, "gi");
  const matches = normalizedText.match(regex);
  return matches ? matches.length : 0;
}

function classifyPriority(
  rawJd: string,
  aliases: string[],
  category: "hard" | "concept",
  jdCount: number
): "required" | "helper" {
  const sentences = stripUrlsAndEmails(rawJd)
    .toLowerCase()
    .split(/[\n.;!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const requiredCues =
    /\b(required|must have|must|mandatory|essential|strong proficiency|proficiency|proficient|minimum|core|need)\b/;
  const helperCues =
    /\b(preferred|nice to have|nice-to-have|bonus|good to have|plus|optional|helpful|familiarity|advantage)\b/;

  let seenInRequired = false;
  let seenInHelperOnly = false;

  for (const s of sentences) {
    const hasSkill = countAliasOccurrences(normalizeForMatch(s), aliases) > 0;
    if (!hasSkill) continue;
    if (requiredCues.test(s)) {
      seenInRequired = true;
    } else if (helperCues.test(s)) {
      seenInHelperOnly = true;
    }
  }

  if (seenInRequired) return "required";
  if (seenInHelperOnly && jdCount === 1) return "helper";
  if (jdCount >= 2 || category === "hard") return "required";
  return "helper";
}

export function flattenResumeText(content: ResumeContent): string {
  const parts: string[] = [
    content.header.title,
    content.summary,
    ...content.experience.flatMap((e) => [
      e.company,
      e.role,
      ...e.bullets.map((b) => b.text),
    ]),
    ...content.projects.flatMap((p) => [
      p.name,
      p.techStack,
      ...p.bullets.map((b) => b.text),
    ]),
    ...content.skills.flatMap((s) => [s.category, ...s.items]),
    ...content.education.map(
      (ed) => `${ed.institution} ${ed.degree} ${ed.details}`
    ),
  ];
  return normalizeForMatch(parts.join(" "));
}

export function extractJDKeywords(jdText: string, limit = 30): string[] {
  const normalized = normalizeForMatch(jdText);
  if (!normalized) return [];

  return ATS_SKILL_CATALOG.filter(
    (entry) => countAliasOccurrences(normalized, entry.aliases) > 0
  )
    .slice(0, limit)
    .map((e) => e.canonical);
}

export function analyzeResumeAgainstJD(
  content: ResumeContent,
  jdText: string
): AtsAnalysisResult {
  const normalizedJd = normalizeForMatch(jdText);
  if (!normalizedJd) {
    return {
      score: 0,
      matchedKeywords: [],
      missingKeywords: [],
      totalKeywords: 0,
      keywordDetails: [],
    };
  }

  const resumeNormalized = flattenResumeText(content);
  const keywordDetails: AtsKeywordDetail[] = [];

  for (const entry of ATS_SKILL_CATALOG) {
    const jdCount = countAliasOccurrences(normalizedJd, entry.aliases);
    if (jdCount === 0) continue;

    const resumeCount = countAliasOccurrences(resumeNormalized, entry.aliases);
    const priority = classifyPriority(
      jdText,
      entry.aliases,
      entry.category,
      jdCount
    );

    keywordDetails.push({
      keyword: entry.canonical,
      category: entry.category,
      priority,
      jdCount,
      resumeCount,
      matched: resumeCount > 0,
    });
  }

  keywordDetails.sort((a, b) => {
    if (a.priority !== b.priority) {
      return a.priority === "required" ? -1 : 1;
    }
    if (b.jdCount !== a.jdCount) return b.jdCount - a.jdCount;
    return Number(a.matched) - Number(b.matched);
  });

  const limited = keywordDetails.slice(0, 30);
  if (limited.length === 0) {
    return {
      score: 0,
      matchedKeywords: [],
      missingKeywords: [],
      totalKeywords: 0,
      keywordDetails: [],
    };
  }

  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];
  let earnedWeight = 0;
  let totalWeight = 0;

  for (const item of limited) {
    const weight = item.priority === "required" ? 2 : 1;
    totalWeight += weight;

    if (item.matched) {
      matchedKeywords.push(item.keyword);
      // Reward matching JD frequency up to 2x if JD repeats the skill multiple times
      const targetFreq = Math.min(2, item.jdCount);
      const freqFactor = Math.min(1, item.resumeCount / targetFreq);
      earnedWeight += weight * (0.65 + 0.35 * freqFactor);
    } else {
      missingKeywords.push(item.keyword);
    }
  }

  const bulletTexts = [
    ...content.experience.flatMap((e) => e.bullets.map((b) => b.text)),
    ...content.projects.flatMap((p) => p.bullets.map((b) => b.text)),
  ];
  const quantifiedCount = bulletTexts.filter((b) =>
    /\d+%|\d+\+|\$\d+|\d+x/i.test(b)
  ).length;
  const structureBonus =
    (content.summary.trim().length > 30 ? 3 : 0) +
    (content.experience.length > 0 ? 3 : 0) +
    (quantifiedCount >= 2 ? 4 : quantifiedCount === 1 ? 2 : 0);

  const keywordRatio = totalWeight > 0 ? earnedWeight / totalWeight : 0;
  const score = Math.min(100, Math.round(keywordRatio * 90 + structureBonus));

  return {
    score,
    matchedKeywords,
    missingKeywords,
    totalKeywords: limited.length,
    keywordDetails: limited,
  };
}
