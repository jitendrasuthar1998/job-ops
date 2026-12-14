"use client";

import { useState } from "react";
import { Check, Copy, MessageSquare } from "lucide-react";

const TEMPLATES = [
  {
    id: "cold_recruiter",
    title: "Cold Recruiter / Hiring Manager Intro",
    body: `Hi [Name],

I recently applied for the [Role] position at [Company] and noticed your work leading [Team/Recruiting]. With 5+ years building production TypeScript, React, and Next.js systems (cutting latency by 40%+ at my current team), I'd love to share how my experience aligns with what you're hiring for.

Happy to send over my tailored resume or hop on a quick 10-minute chat!

Best,
[Your Name]`,
  },
  {
    id: "warm_referral",
    title: "Warm Referral Request",
    body: `Hey [Name],

Hope you're doing well! I saw [Company] is hiring for a [Role] and it looks like a strong match for my background in [Key Skill 1] and [Key Skill 2].

If you feel comfortable putting in a referral, I'd really appreciate it—I've attached my tailored resume and a quick 2-line blurb to make it super easy. No pressure at all!

Thanks,
[Your Name]`,
  },
  {
    id: "follow_up",
    title: "Polite Follow-Up (5–7 Days Later)",
    body: `Hi [Name],

Following up on my note from last week regarding the [Role] role at [Company]. I'm still very excited about the team's work on [Specific Project/Product] and wanted to keep this at the top of your inbox.

Let me know if there's any additional context I can share!

Best,
[Your Name]`,
  },
];

export function OutreachTemplates() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function handleCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard API fallback ignored
    }
  }

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-4 w-4 text-indigo-400" />
        <h2 className="text-sm font-semibold text-white">
          Outreach Templates
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {TEMPLATES.map((tpl) => {
          const isCopied = copiedId === tpl.id;
          return (
            <div
              key={tpl.id}
              className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <h3 className="text-xs font-semibold text-indigo-300 mb-2">
                  {tpl.title}
                </h3>
                <pre className="text-[11px] leading-relaxed text-slate-300 whitespace-pre-wrap font-sans">
                  {tpl.body}
                </pre>
              </div>
              <button
                type="button"
                onClick={() => void handleCopy(tpl.id, tpl.body)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 hover:border-indigo-500/50 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors"
              >
                {isCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-slate-400" />
                    Copy Template
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

