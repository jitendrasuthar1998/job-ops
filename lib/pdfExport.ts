import {
  PDFArray,
  PDFDocument,
  PDFName,
  PDFPage,
  PDFString,
  PDFFont,
  StandardFonts,
  rgb,
} from "pdf-lib";
import {
  formatResumeDate,
  formatResumeDateRange,
  sanitizeResumeText,
  toResumeHref,
} from "@/lib/utils";
import { ResumeContent, ResumeSectionId } from "@/types/job-os";

const PAGE_W = 595.28; // A4 width in pt
const PAGE_H = 841.89; // A4 height in pt
const MARGIN_X = 42;
const MARGIN_TOP = 40;
const MARGIN_BOTTOM = 40;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

const DEFAULT_ORDER: ResumeSectionId[] = [
  "summary",
  "experience",
  "projects",
  "skills",
  "education",
];

const DEFAULT_TITLES: Record<ResumeSectionId, string> = {
  summary: "Professional Summary",
  experience: "Work Experience",
  projects: "Projects",
  skills: "Technical Skills",
  education: "Education",
};

interface StyledToken {
  text: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
}

/**
 * Normalizes any Unicode characters outside WinAnsi encoding so pdf-lib standard
 * fonts never throw encoding errors and LinkedIn/ATS parsers read clean ASCII.
 */
function toWinAnsiSafe(raw: string): string {
  return sanitizeResumeText(raw)
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2022/g, "*")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, " ");
}

function hexToPdfRgb(
  hex: string | undefined,
  fallback: [number, number, number]
) {
  if (!hex) return rgb(fallback[0], fallback[1], fallback[2]);
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return rgb(fallback[0], fallback[1], fallback[2]);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return rgb(fallback[0], fallback[1], fallback[2]);
  }
  return rgb(r, g, b);
}

function parseInlineFormatting(raw: string): StyledToken[] {
  const safe = toWinAnsiSafe(raw);
  if (!safe.includes("**") && !safe.includes("__") && !safe.includes("*")) {
    return [{ text: safe, bold: false, italic: false, underline: false }];
  }

  const parts = safe.split(/(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*)/g);
  const tokens: StyledToken[] = [];

  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      tokens.push({
        text: part.slice(2, -2),
        bold: true,
        italic: false,
        underline: false,
      });
    } else if (part.startsWith("__") && part.endsWith("__") && part.length > 4) {
      tokens.push({
        text: part.slice(2, -2),
        bold: false,
        italic: false,
        underline: true,
      });
    } else if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      tokens.push({
        text: part.slice(1, -1),
        bold: false,
        italic: true,
        underline: false,
      });
    } else {
      tokens.push({
        text: part,
        bold: false,
        italic: false,
        underline: false,
      });
    }
  }

  return tokens;
}

function splitOversizedToken(
  tok: StyledToken,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): StyledToken[] {
  if (font.widthOfTextAtSize(tok.text, fontSize) <= maxWidth) {
    return [tok];
  }
  const result: StyledToken[] = [];
  let buf = "";
  for (const ch of tok.text) {
    const candidate = buf + ch;
    if (buf && font.widthOfTextAtSize(candidate, fontSize) > maxWidth) {
      result.push({ ...tok, text: buf });
      buf = ch;
    } else {
      buf = candidate;
    }
  }
  if (buf) result.push({ ...tok, text: buf });
  return result;
}

function wrapStyledTokens(
  tokens: StyledToken[],
  fonts: { regular: PDFFont; bold: PDFFont; italic: PDFFont },
  fontSize: number,
  maxWidth: number
): StyledToken[][] {
  const getFont = (u: StyledToken) =>
    u.bold ? fonts.bold : u.italic ? fonts.italic : fonts.regular;

  // Split tokens into explicit newline-delimited paragraphs first
  const paragraphs: StyledToken[][] = [[]];
  for (const tok of tokens) {
    const segs = tok.text.split(/\r?\n/);
    segs.forEach((seg, i) => {
      if (i > 0) paragraphs.push([]);
      if (seg) paragraphs[paragraphs.length - 1].push({ ...tok, text: seg });
    });
  }

  const lines: StyledToken[][] = [];

  for (const paraTokens of paragraphs) {
    if (paraTokens.length === 0) continue;

    // Split into word/whitespace units preserving style
    const units: StyledToken[] = [];
    for (const tok of paraTokens) {
      const chunks = tok.text.split(/(\s+)/);
      for (const chunk of chunks) {
        if (!chunk) continue;
        const unit: StyledToken = { ...tok, text: chunk };
        if (!/^\s+$/.test(chunk)) {
          units.push(
            ...splitOversizedToken(unit, getFont(unit), fontSize, maxWidth)
          );
        } else {
          units.push(unit);
        }
      }
    }

    let currentLine: StyledToken[] = [];
    let currentWidth = 0;

    for (const unit of units) {
      const isSpace = /^\s+$/.test(unit.text);
      if (isSpace && currentLine.length === 0) continue;

      const unitWidth = getFont(unit).widthOfTextAtSize(unit.text, fontSize);
      if (
        !isSpace &&
        currentLine.length > 0 &&
        currentWidth + unitWidth > maxWidth
      ) {
        // Trim trailing whitespace on currentLine
        while (
          currentLine.length > 0 &&
          /^\s+$/.test(currentLine[currentLine.length - 1].text)
        ) {
          currentLine.pop();
        }
        if (currentLine.length > 0) lines.push(currentLine);
        currentLine = [unit];
        currentWidth = unitWidth;
      } else {
        currentLine.push(unit);
        currentWidth += unitWidth;
      }
    }

    while (
      currentLine.length > 0 &&
      /^\s+$/.test(currentLine[currentLine.length - 1].text)
    ) {
      currentLine.pop();
    }
    if (currentLine.length > 0) lines.push(currentLine);
  }

  return lines;
}

function addUriAnnotation(
  pdfDoc: PDFDocument,
  page: PDFPage,
  rect: [number, number, number, number],
  uri: string
) {
  const linkAnnot = pdfDoc.context.obj({
    Type: PDFName.of("Annot"),
    Subtype: PDFName.of("Link"),
    Rect: rect,
    Border: [0, 0, 0],
    A: pdfDoc.context.obj({
      Type: PDFName.of("Action"),
      S: PDFName.of("URI"),
      URI: PDFString.of(uri),
    }),
  });
  const annotRef = pdfDoc.context.register(linkAnnot);
  const existingAnnots = page.node.lookup(PDFName.of("Annots"));
  if (existingAnnots instanceof PDFArray) {
    existingAnnots.push(annotRef);
  } else {
    page.node.set(PDFName.of("Annots"), pdfDoc.context.obj([annotRef]));
  }
}

export async function generateFormattedResumePdf(
  content: ResumeContent
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(
    toWinAnsiSafe(content.header.fullName || "Resume").trim() || "Resume"
  );
  pdfDoc.setCreator("Job Search OS");
  pdfDoc.setProducer("Job Search OS (pdf-lib)");

  const style = {
    template: "modern" as const,
    fontSize: "normal" as const,
    lineSpacing: "normal" as const,
    accentColor: "#2563eb",
    ...content.style,
  };

  const template = style.template ?? "modern";
  const isClassic = template === "classic";
  const isExecutive = template === "executive";
  const isMinimal = template === "minimal";
  const isTechPro = template === "tech_pro";
  const isSerif = isClassic || isTechPro;

  const regular = await pdfDoc.embedFont(
    isSerif ? StandardFonts.TimesRoman : StandardFonts.Helvetica
  );
  const bold = await pdfDoc.embedFont(
    isSerif ? StandardFonts.TimesRomanBold : StandardFonts.HelveticaBold
  );
  const italic = await pdfDoc.embedFont(
    isSerif ? StandardFonts.TimesRomanItalic : StandardFonts.HelveticaOblique
  );
  const fonts = { regular, bold, italic };

  const baseSize =
    style.fontSize === "compact" ? 9 : style.fontSize === "large" ? 11 : 10;
  const lineH =
    baseSize *
    (style.lineSpacing === "tight"
      ? 1.28
      : style.lineSpacing === "relaxed"
      ? 1.56
      : 1.4);

  const accentColor = hexToPdfRgb(style.accentColor, [0.145, 0.388, 0.922]);
  const subColor = hexToPdfRgb(
    style.subHeadingColor ?? style.accentColor,
    [0.145, 0.388, 0.922]
  );
  const textColor = hexToPdfRgb(style.textColor, [0.12, 0.16, 0.22]);
  const darkColor = rgb(0.09, 0.09, 0.11);
  const mutedColor = rgb(0.35, 0.38, 0.43);

  let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - MARGIN_TOP;

  function ensureSpace(neededPt: number) {
    if (y - neededPt < MARGIN_BOTTOM) {
      page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      y = PAGE_H - MARGIN_TOP;
    }
  }

  function drawStyledLine(
    lineTokens: StyledToken[],
    startX: number,
    yPos: number,
    size: number,
    color = textColor
  ) {
    let cursorX = startX;
    for (const tok of lineTokens) {
      const f = tok.bold ? bold : tok.italic ? italic : regular;
      const w = f.widthOfTextAtSize(tok.text, size);
      page.drawText(tok.text, {
        x: cursorX,
        y: yPos,
        size,
        font: f,
        color,
      });
      if (tok.underline && w > 0) {
        page.drawLine({
          start: { x: cursorX, y: yPos - 1.5 },
          end: { x: cursorX + w, y: yPos - 1.5 },
          thickness: 0.6,
          color,
        });
      }
      cursorX += w;
    }
  }

  // 1. Header
  const headerLeftX = isExecutive ? MARGIN_X + 10 : MARGIN_X;
  const headerTopY = y + (isTechPro ? 16 : 14);

  const fullName =
    toWinAnsiSafe(content.header.fullName || "Your Name").trim() || "Your Name";
  const nameSize = isClassic ? 21 : isTechPro ? 22 : 20;
  const nameW = bold.widthOfTextAtSize(fullName, nameSize);
  const nameX = isClassic
    ? Math.max(MARGIN_X, (PAGE_W - nameW) / 2)
    : headerLeftX;

  page.drawText(fullName, {
    x: nameX,
    y,
    size: nameSize,
    font: bold,
    color: darkColor,
  });
  y -= nameSize * 1.1;

  if (content.header.title?.trim()) {
    const titleStr = toWinAnsiSafe(content.header.title).trim();
    const titleSize = baseSize + 1;
    const titleW = bold.widthOfTextAtSize(titleStr, titleSize);
    const titleX = isClassic
      ? Math.max(MARGIN_X, (PAGE_W - titleW) / 2)
      : headerLeftX;
    const titleColor =
      style.subHeadingColor
        ? subColor
        : isClassic || isMinimal
        ? mutedColor
        : subColor;

    page.drawText(titleStr, {
      x: titleX,
      y,
      size: titleSize,
      font: isTechPro ? bold : regular,
      color: titleColor,
    });
    y -= titleSize * 1.3;
  }

  const contactItems = [
    content.header.phone,
    content.header.email,
    content.header.location,
    content.header.linkedin,
    content.header.github,
    content.header.website,
  ]
    .map((v) => toWinAnsiSafe(v).trim())
    .filter(Boolean);

  if (contactItems.length > 0) {
    const contactStr = contactItems.join("   |   ");
    const cSize = baseSize - 0.5;
    const cLines = wrapStyledTokens(
      [{ text: contactStr, bold: false, italic: false, underline: false }],
      fonts,
      cSize,
      CONTENT_W - (isExecutive ? 10 : 0)
    );
    for (const cLine of cLines) {
      const lineStr = cLine.map((t) => t.text).join("");
      const lw = regular.widthOfTextAtSize(lineStr, cSize);
      const cx = isClassic
        ? Math.max(MARGIN_X, (PAGE_W - lw) / 2)
        : headerLeftX;
      drawStyledLine(cLine, cx, y, cSize, mutedColor);
      y -= cSize * 1.35;
    }
  }

  if (isExecutive) {
    page.drawLine({
      start: { x: MARGIN_X + 2, y: headerTopY },
      end: { x: MARGIN_X + 2, y: y + 4 },
      thickness: 3,
      color: accentColor,
    });
    y -= 8;
  } else {
    y -= 2;
    page.drawLine({
      start: { x: MARGIN_X, y },
      end: { x: PAGE_W - MARGIN_X, y },
      thickness: isTechPro ? 0.75 : isMinimal ? 0.75 : 1.5,
      color: isTechPro
        ? rgb(0.82, 0.84, 0.87)
        : isClassic
        ? darkColor
        : isMinimal
        ? rgb(0.63, 0.63, 0.67)
        : accentColor,
    });
    y -= 15;
  }

  // 2. Sections
  const order = content.sectionOrder ?? DEFAULT_ORDER;
  const titles = { ...DEFAULT_TITLES, ...content.sectionTitles };
  const hidden = new Set(content.hiddenSections ?? []);

  function drawSectionHeading(secId: ResumeSectionId) {
    ensureSpace(28);
    const headingText = toWinAnsiSafe(titles[secId] ?? secId).toUpperCase();
    const hSize = baseSize + 0.5;
    const hColor = isClassic || isMinimal ? darkColor : accentColor;

    page.drawText(headingText, {
      x: MARGIN_X,
      y,
      size: hSize,
      font: bold,
      color: hColor,
    });

    if (isTechPro) {
      y -= hSize * 1.35;
    } else {
      y -= 4;
      page.drawLine({
        start: { x: MARGIN_X, y },
        end: { x: PAGE_W - MARGIN_X, y },
        thickness: isClassic ? 1 : 0.8,
        color: isMinimal ? rgb(0.63, 0.63, 0.67) : hColor,
      });
      y -= 12;
    }
  }

  for (const secId of order) {
    if (hidden.has(secId)) continue;

    if (secId === "summary" && content.summary.trim()) {
      drawSectionHeading("summary");
      const lines = wrapStyledTokens(
        parseInlineFormatting(content.summary),
        fonts,
        baseSize,
        CONTENT_W
      );
      for (const line of lines) {
        ensureSpace(lineH);
        drawStyledLine(line, MARGIN_X, y, baseSize, textColor);
        y -= lineH;
      }
      y -= 6;
    }

    if (secId === "skills" && content.skills.length > 0) {
      drawSectionHeading("skills");
      for (const sk of content.skills) {
        const cat = toWinAnsiSafe(sk.category).trim();
        const itemsStr = toWinAnsiSafe(
          sk.items.map((s) => s.trim()).filter(Boolean).join(", ")
        );
        ensureSpace(lineH * 2);
        if (cat) {
          const catLines = wrapStyledTokens(
            [{ text: cat, bold: true, italic: false, underline: false }],
            fonts,
            baseSize,
            CONTENT_W
          );
          for (const line of catLines) {
            ensureSpace(lineH);
            drawStyledLine(line, MARGIN_X, y, baseSize, darkColor);
            y -= lineH;
          }
        }
        if (itemsStr) {
          const itemLines = wrapStyledTokens(
            parseInlineFormatting(itemsStr),
            fonts,
            baseSize,
            CONTENT_W
          );
          for (const line of itemLines) {
            ensureSpace(lineH);
            drawStyledLine(line, MARGIN_X, y, baseSize, textColor);
            y -= lineH;
          }
        }
        y -= 4;
      }
      y -= 4;
    }

    if (secId === "experience" && content.experience.length > 0) {
      drawSectionHeading("experience");
      for (const exp of content.experience) {
        ensureSpace(lineH * 2.5);
        const roleStr = toWinAnsiSafe(exp.role).trim();
        const dateStr = toWinAnsiSafe(
          exp.endDate
            ? formatResumeDateRange(exp.startDate, exp.endDate)
            : formatResumeDate(exp.startDate)
        ).trim();

        page.drawText(roleStr, {
          x: MARGIN_X,
          y,
          size: baseSize + 0.5,
          font: bold,
          color: darkColor,
        });
        if (dateStr) {
          const dSize = baseSize - 0.5;
          const dw = regular.widthOfTextAtSize(dateStr, dSize);
          page.drawText(dateStr, {
            x: PAGE_W - MARGIN_X - dw,
            y,
            size: dSize,
            font: regular,
            color: mutedColor,
          });
        }
        y -= lineH;

        const companyStr = toWinAnsiSafe(exp.company).trim();
        const locStr = toWinAnsiSafe(exp.location).trim();
        const companyColor =
          isTechPro &&
          (!style.subHeadingColor ||
            style.subHeadingColor === "#2563eb")
            ? darkColor
            : style.subHeadingColor
            ? subColor
            : mutedColor;

        page.drawText(companyStr, {
          x: MARGIN_X,
          y,
          size: baseSize,
          font: bold,
          color: companyColor,
        });
        if (locStr) {
          const lSize = baseSize - 0.5;
          const lw = regular.widthOfTextAtSize(locStr, lSize);
          page.drawText(locStr, {
            x: PAGE_W - MARGIN_X - lw,
            y,
            size: lSize,
            font: regular,
            color: mutedColor,
          });
        }
        y -= lineH;

        for (const bullet of exp.bullets) {
          if (!bullet.text.trim()) continue;
          const bLines = wrapStyledTokens(
            parseInlineFormatting(bullet.text),
            fonts,
            baseSize,
            CONTENT_W - 14
          );
          bLines.forEach((line, idx) => {
            ensureSpace(lineH);
            if (idx === 0) {
              page.drawCircle({
                x: MARGIN_X + 6,
                y: y + baseSize * 0.32,
                size: 1.6,
                color: textColor,
              });
            }
            drawStyledLine(line, MARGIN_X + 14, y, baseSize, textColor);
            y -= lineH;
          });
        }
        y -= 5;
      }
      y -= 3;
    }

    if (secId === "projects" && content.projects.length > 0) {
      drawSectionHeading("projects");
      for (const proj of content.projects) {
        ensureSpace(lineH * 2.5);
        const nameStr = toWinAnsiSafe(proj.name).trim();
        page.drawText(nameStr, {
          x: MARGIN_X,
          y,
          size: baseSize + 0.5,
          font: bold,
          color: darkColor,
        });

        const href = toResumeHref(proj.url, "url");
        const displayUrl = toWinAnsiSafe(proj.url).trim();
        if (displayUrl) {
          const uSize = baseSize - 0.5;
          const uw = regular.widthOfTextAtSize(displayUrl, uSize);
          const ux = PAGE_W - MARGIN_X - uw;
          const linkColor = href ? subColor : mutedColor;

          page.drawText(displayUrl, {
            x: ux,
            y,
            size: uSize,
            font: regular,
            color: linkColor,
          });
          if (href) {
            page.drawLine({
              start: { x: ux, y: y - 1.5 },
              end: { x: ux + uw, y: y - 1.5 },
              thickness: 0.5,
              color: linkColor,
            });
            addUriAnnotation(
              pdfDoc,
              page,
              [ux, y - 3, ux + uw, y + uSize + 1],
              href
            );
          }
        }
        y -= lineH;

        if (proj.techStack?.trim()) {
          const techLines = wrapStyledTokens(
            parseInlineFormatting(proj.techStack.trim()).map((t) => ({
              ...t,
              italic: true,
            })),
            fonts,
            baseSize - 0.5,
            CONTENT_W
          );
          for (const line of techLines) {
            ensureSpace(lineH);
            drawStyledLine(line, MARGIN_X, y, baseSize - 0.5, mutedColor);
            y -= lineH;
          }
        }

        for (const bullet of proj.bullets) {
          if (!bullet.text.trim()) continue;
          const bLines = wrapStyledTokens(
            parseInlineFormatting(bullet.text),
            fonts,
            baseSize,
            CONTENT_W - 14
          );
          bLines.forEach((line, idx) => {
            ensureSpace(lineH);
            if (idx === 0) {
              page.drawCircle({
                x: MARGIN_X + 6,
                y: y + baseSize * 0.32,
                size: 1.6,
                color: textColor,
              });
            }
            drawStyledLine(line, MARGIN_X + 14, y, baseSize, textColor);
            y -= lineH;
          });
        }
        y -= 5;
      }
      y -= 3;
    }

    if (secId === "education" && content.education.length > 0) {
      drawSectionHeading("education");
      for (const edu of content.education) {
        ensureSpace(lineH * 2.2);
        const primary = toWinAnsiSafe(
          isTechPro ? edu.degree : edu.institution
        ).trim();
        const secondary = toWinAnsiSafe(
          isTechPro ? edu.institution : edu.degree
        ).trim();
        const grad = toWinAnsiSafe(
          formatResumeDate(edu.graduationDate)
        ).trim();

        page.drawText(primary, {
          x: MARGIN_X,
          y,
          size: baseSize,
          font: bold,
          color: darkColor,
        });
        if (grad) {
          const gSize = baseSize - 0.5;
          const gw = regular.widthOfTextAtSize(grad, gSize);
          page.drawText(grad, {
            x: PAGE_W - MARGIN_X - gw,
            y,
            size: gSize,
            font: regular,
            color: mutedColor,
          });
        }
        y -= lineH;

        if (secondary) {
          page.drawText(secondary, {
            x: MARGIN_X,
            y,
            size: baseSize,
            font: isTechPro ? bold : regular,
            color: isTechPro ? darkColor : textColor,
          });
          y -= lineH;
        }
        y -= 4;
      }
    }
  }

  return pdfDoc.save({ useObjectStreams: false });
}

export async function downloadResumePdf(
  content: ResumeContent,
  fileName: string
): Promise<number> {
  const bytes = await generateFormattedResumePdf(content);
  const buffer = new Uint8Array(bytes).buffer;
  const blob = new Blob([buffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(fileName || "Resume").replace(/\.pdf$/i, "")}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return bytes.byteLength;
}
