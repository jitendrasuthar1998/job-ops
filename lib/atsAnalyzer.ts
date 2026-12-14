import { ResumeContent } from "@/types/job-os";

export interface AtsAnalysisResult {
  score: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  totalKeywords: number;
}

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has", "have",
  "in", "is", "it", "its", "of", "on", "or", "our", "that", "the", "this", "to",
  "we", "with", "you", "your", "will", "can", "may", "must", "should", "would",
  "about", "across", "after", "all", "also", "any", "both", "but", "each",
  "into", "more", "most", "not", "other", "over", "such", "than", "their",
  "them", "then", "there", "these", "they", "through", "under", "up", "use",
  "using", "well", "what", "when", "where", "which", "who", "work", "working",
  // Common HR / JD filler words
  "role", "team", "teams", "company", "looking", "seeking", "join", "build",
  "building", "experience", "years", "year", "strong", "skills", "ability",
  "required", "preferred", "responsibilities", "requirements", "ideal",
  "candidate", "including", "plus", "bonus", "closely", "fast", "high",
  "new", "help", "make", "deep", "knowledge", "proficiency", "proven", "track",
  "record", "excellent", "good", "great", "solid", "passion", "obsessed",
  "end", "remote", "hybrid", "full", "time", "position", "opportunity",
]);

const KNOWN_MULTI_WORD_PHRASES = [
  "next.js",
  "node.js",
  "tailwind css",
  "app router",
  "server components",
  "system design",
  "rest api",
  "rest apis",
  "core web vitals",
  "design systems",
  "ci/cd",
  "github actions",
  "state management",
  "web speech",
  "optimistic updates",
  "edge caching",
  "unit testing",
  "end-to-end",
  "machine learning",
  "data structures",
  "distributed systems",
  "microservices",
];

const KEYWORD_ALIASES: Record<string, string[]> = {
  typescript: ["ts"],
  javascript: ["js"],
  postgresql: ["postgres", "psql"],
  kubernetes: ["k8s"],
  "next.js": ["nextjs"],
  "node.js": ["nodejs"],
  "tailwind css": ["tailwind", "tailwindcss"],
  "rest apis": ["rest api", "restful"],
  "rest api": ["rest apis", "restful"],
  "ci/cd": ["cicd", "github actions"],
  "design systems": ["design system"],
};

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^a-z0-9.+#/\-\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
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
    ...content.education.map((ed) => `${ed.institution} ${ed.degree} ${ed.details}`),
  ];
  return normalizeText(parts.join(" "));
}

export function extractJDKeywords(jdText: string, limit = 28): string[] {
  const normalized = normalizeText(jdText);
  if (!normalized) return [];

  const counts = new Map<string, number>();

  // 1. Boost known multi-word phrases
  for (const phrase of KNOWN_MULTI_WORD_PHRASES) {
    if (normalized.includes(phrase)) {
      counts.set(phrase, (counts.get(phrase) ?? 0) + 3);
    }
  }

  // 2. Tokenize unigrams
  const tokens = normalized
    .split(" ")
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ""))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t) && !/^\d+$/.test(t));

  for (const token of tokens) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, limit)
    .map(([kw]) => kw);
}

function hasKeywordMatch(resumeNormalized: string, keyword: string): boolean {
  if (resumeNormalized.includes(keyword)) return true;
  const aliases = KEYWORD_ALIASES[keyword];
  if (aliases) {
    return aliases.some((alias) => resumeNormalized.includes(alias));
  }
  return false;
}

export function analyzeResumeAgainstJD(
  content: ResumeContent,
  jdText: string
): AtsAnalysisResult {
  const keywords = extractJDKeywords(jdText);
  if (keywords.length === 0) {
    return {
      score: 0,
      matchedKeywords: [],
      missingKeywords: [],
      totalKeywords: 0,
    };
  }

  const resumeNormalized = flattenResumeText(content);
  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const kw of keywords) {
    if (hasKeywordMatch(resumeNormalized, kw)) {
      matchedKeywords.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  }

  const score = Math.round((matchedKeywords.length / keywords.length) * 100);
  return {
    score,
    matchedKeywords,
    missingKeywords,
    totalKeywords: keywords.length,
  };
}

