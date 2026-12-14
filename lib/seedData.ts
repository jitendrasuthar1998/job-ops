import {
  BaseResume,
  Contact,
  InterviewSession,
  JobApplication,
  TailoredResume,
} from "@/types/job-os";

export interface SeedSnapshot {
  jobs: Record<string, JobApplication>;
  jobOrder: string[];
  contacts: Record<string, Contact>;
  contactOrder: string[];
  baseResumes: Record<string, BaseResume>;
  baseResumeOrder: string[];
  tailoredResumes: Record<string, TailoredResume>;
  tailoredResumeOrder: string[];
  interviewSessions: Record<string, InterviewSession>;
  interviewSessionOrder: string[];
}

export function createSeedData(): SeedSnapshot {
  const now = new Date().toISOString();
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString();
  const fiveDaysAgo = new Date(Date.now() - 5 * 86400000).toISOString();
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  const baseResume1: BaseResume = {
    id: "base_swe_fullstack",
    title: "Master Full-Stack Engineer Resume",
    updatedAt: fiveDaysAgo,
    content: {
      header: {
        fullName: "Alex Rivera",
        title: "Senior Full-Stack Engineer",
        email: "alex.rivera@example.com",
        phone: "+1 (555) 234-5678",
        location: "San Francisco, CA (Remote-ready)",
        linkedin: "linkedin.com/in/alexrivera",
        github: "github.com/arivera",
        website: "alexrivera.dev",
      },
      summary:
        "Full-Stack Engineer with 5+ years of experience building high-throughput TypeScript, React, Next.js, and Node.js applications. Proven track record of reducing latency by 40%+, shipping accessible design systems, and leading end-to-end product delivery.",
      experience: [
        {
          id: "exp_1",
          company: "CloudScale Systems",
          role: "Senior Frontend / Full-Stack Engineer",
          location: "San Francisco, CA",
          startDate: "2023-01",
          endDate: "Present",
          bullets: [
            {
              id: "b_1",
              text: "Architected a Next.js App Router analytics dashboard serving 120K+ monthly active users, cutting Time-to-Interactive by 42% using React Server Components and streaming.",
            },
            {
              id: "b_2",
              text: "Built a normalized Zustand state layer and optimistic mutation pipeline for collaborative workflows, eliminating stale UI states across 14 product views.",
            },
            {
              id: "b_3",
              text: "Designed and shipped a WCAG-compliant Tailwind CSS component library adopted by 4 product squads, reducing UI regression bugs by 35%.",
            },
          ],
        },
        {
          id: "exp_2",
          company: "FinPulse Technologies",
          role: "Software Engineer",
          location: "New York, NY",
          startDate: "2020-06",
          endDate: "2022-12",
          bullets: [
            {
              id: "b_4",
              text: "Developed REST and GraphQL microservices in Node.js and PostgreSQL processing $4M+ in daily transaction volume with 99.98% uptime.",
            },
            {
              id: "b_5",
              text: "Automated CI/CD pipelines with GitHub Actions, Playwright end-to-end tests, and Docker, shrinking release cycles from weekly to daily.",
            },
          ],
        },
      ],
      projects: [
        {
          id: "proj_1",
          name: "OpenTrace Profiler",
          techStack: "TypeScript, Next.js, WebSockets, Tailwind CSS",
          url: "github.com/arivera/opentrace",
          bullets: [
            {
              id: "pb_1",
              text: "Open-source real-time Node.js flamegraph visualizer with 1.4K+ GitHub stars and zero-dependency browser parser.",
            },
          ],
        },
      ],
      skills: [
        {
          id: "sk_1",
          category: "Languages & Frameworks",
          items: [
            "TypeScript",
            "JavaScript",
            "React",
            "Next.js",
            "Node.js",
            "Tailwind CSS",
            "Python",
          ],
        },
        {
          id: "sk_2",
          category: "Data, Cloud & Tooling",
          items: [
            "PostgreSQL",
            "Redis",
            "GraphQL",
            "Docker",
            "AWS",
            "GitHub Actions",
            "Playwright",
          ],
        },
      ],
      education: [
        {
          id: "edu_1",
          institution: "University of California, Berkeley",
          degree: "B.S. in Electrical Engineering & Computer Sciences",
          graduationDate: "2020",
          details: "Dean's Honors List",
        },
      ],
    },
  };

  const job1: JobApplication = {
    id: "job_vercel_fe",
    company: "Vercel",
    role: "Senior Frontend Engineer, DX",
    status: "interviewing",
    location: "Remote (US)",
    salaryRange: "$185K – $220K",
    url: "https://vercel.com/careers",
    atsScore: 78,
    appliedAt: fiveDaysAgo,
    updatedAt: twoDaysAgo,
    jdText:
      "We are looking for a Senior Frontend Engineer to join our Developer Experience team. You will build fast, accessible web interfaces using Next.js App Router, React, TypeScript, and Tailwind CSS. Experience with state management (Zustand or Redux), performance profiling, Core Web Vitals, edge caching, and CI/CD developer workflows is strongly preferred. You will collaborate closely with design systems and product engineering.",
  };

  const job2: JobApplication = {
    id: "job_linear_fs",
    company: "Linear",
    role: "Product Engineer",
    status: "applied",
    location: "Remote",
    salaryRange: "$175K – $210K",
    url: "https://linear.app/careers",
    atsScore: null,
    appliedAt: twoDaysAgo,
    updatedAt: twoDaysAgo,
    jdText:
      "Linear is seeking a Product Engineer obsessed with craft, keyboard-first UX, and local-first sync engines. Strong proficiency in TypeScript, React, IndexedDB/localStorage synchronization, GraphQL, and high-frame-rate UI interactions (drag-and-drop, optimistic updates) is required.",
  };

  const job3: JobApplication = {
    id: "job_stripe_swe",
    company: "Stripe",
    role: "Full-Stack Software Engineer, Dashboard",
    status: "wishlist",
    location: "San Francisco, CA / Hybrid",
    salaryRange: "$190K – $230K",
    url: "https://stripe.com/jobs",
    atsScore: null,
    appliedAt: null,
    updatedAt: now,
    jdText:
      "Join Stripe Dashboard to build financial tooling for millions of businesses. Requirements: 4+ years with TypeScript, React, Ruby or Node.js, PostgreSQL, REST APIs, automated testing (Playwright/Jest), and strong system design fundamentals.",
  };

  const job4: JobApplication = {
    id: "job_raycast_fe",
    company: "Raycast",
    role: "Frontend Platform Engineer",
    status: "offer",
    location: "Remote (EU/US)",
    salaryRange: "$170K – $195K",
    url: "https://raycast.com/jobs",
    atsScore: null,
    appliedAt: fiveDaysAgo,
    updatedAt: now,
    jdText:
      "Build extensible developer productivity interfaces in TypeScript, React, and Node.js. Deep knowledge of browser APIs, Web Speech / keyboard accessibility, state normalization, and performance optimization.",
  };

  const tailored1: TailoredResume = {
    id: "tailored_vercel_1",
    title: "Vercel — Senior Frontend Engineer, DX",
    baseResumeId: baseResume1.id,
    jobId: job1.id,
    atsScore: 78,
    updatedAt: twoDaysAgo,
    content: JSON.parse(JSON.stringify(baseResume1.content)),
  };

  const contact1: Contact = {
    id: "cnt_1",
    name: "Maya Lin",
    role: "Staff Technical Recruiter",
    company: "Vercel",
    email: "maya.lin@vercel.example",
    linkedinUrl: "https://linkedin.com/in/mayalin",
    relationship: "recruiter",
    outreachStatus: "replied",
    followUpDate: tomorrow,
    jobIds: [job1.id],
    notes: "Scheduled technical screen for Thursday. Ask about DX team roadmap.",
    updatedAt: twoDaysAgo,
  };

  const contact2: Contact = {
    id: "cnt_2",
    name: "Jordan Patel",
    role: "Engineering Manager",
    company: "Linear",
    email: "jordan@linear.example",
    linkedinUrl: "https://linkedin.com/in/jordanpatel",
    relationship: "hiring_manager",
    outreachStatus: "contacted",
    followUpDate: yesterday,
    jobIds: [job2.id],
    notes: "Sent cold note referencing local-first sync work. Follow up if no reply.",
    updatedAt: fiveDaysAgo,
  };

  const contact3: Contact = {
    id: "cnt_3",
    name: "Elena Gomez",
    role: "Senior Software Engineer",
    company: "Stripe",
    email: "elena.g@stripe.example",
    linkedinUrl: "https://linkedin.com/in/elenagomez",
    relationship: "referral",
    outreachStatus: "to_reach",
    followUpDate: tomorrow,
    jobIds: [job3.id],
    notes: "Former UC Berkeley classmate—ask for a referral before submitting.",
    updatedAt: now,
  };

  return {
    jobs: {
      [job1.id]: job1,
      [job2.id]: job2,
      [job3.id]: job3,
      [job4.id]: job4,
    },
    jobOrder: [job1.id, job2.id, job3.id, job4.id],
    contacts: {
      [contact1.id]: contact1,
      [contact2.id]: contact2,
      [contact3.id]: contact3,
    },
    contactOrder: [contact1.id, contact2.id, contact3.id],
    baseResumes: {
      [baseResume1.id]: baseResume1,
    },
    baseResumeOrder: [baseResume1.id],
    tailoredResumes: {
      [tailored1.id]: tailored1,
    },
    tailoredResumeOrder: [tailored1.id],
    interviewSessions: {},
    interviewSessionOrder: [],
  };
}

