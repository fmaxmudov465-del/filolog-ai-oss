import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  TextRun,
} from "docx";
import type { PdfDocumentPayload, SourceCitation } from "../types/filolog";

const COLORS = {
  ink: "30251D",
  muted: "5F4F42",
  gold: "B08A45",
  burgundy: "713B42",
  forest: "183A32",
  parchment: "FAF7F0",
  factBg: "F4F7F5",
  interpretationBg: "FBF7EE",
  uncertainBg: "FBF4F5",
};

const FONT_BODY = "Calibri";
const FONT_HEADING = "Georgia";

function formatReliabilityLabel(status: SourceCitation["reliability"]): string {
  if (status === "tasdiqlangan") return "Tasdiqlangan";
  if (status === "taxminiy") return "Taxminiy — tekshirish tavsiya etiladi";
  return "AI talqini — manba bilan tasdiqlanmagan";
}

function makeSlug(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[\u2018\u2019\u02BB\u02BC'`]/g, "")
    .replace(/[^a-z0-9\u0400-\u04FF]+/gi, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  return cleaned || "tahlil";
}

export async function exportPayloadToDocx(
  payload: PdfDocumentPayload
): Promise<void> {
  const children: Paragraph[] = [
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: "FILOLOG AI",
          bold: true,
          size: 32,
          font: FONT_HEADING,
          color: COLORS.ink,
        }),
        new TextRun({
          text: `   ·   ${payload.labLabel}`,
          size: 20,
          font: FONT_BODY,
          color: COLORS.burgundy,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 200 },
      border: {
        bottom: {
          style: BorderStyle.SINGLE,
          size: 12,
          color: COLORS.gold,
          space: 6,
        },
      },
      children: [
        new TextRun({
          text: `${payload.subtitle}  |  ${new Date(payload.timestamp).toLocaleString("uz-UZ")}`,
          size: 18,
          font: FONT_BODY,
          color: COLORS.muted,
        }),
      ],
    }),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 120, after: 180 },
      children: [
        new TextRun({
          text: payload.title,
          bold: true,
          size: 36,
          font: FONT_HEADING,
          color: COLORS.ink,
        }),
      ],
    }),
  ];

  if (payload.originalText) {
    children.push(
      new Paragraph({
        spacing: { before: 60, after: 60 },
        shading: { type: ShadingType.CLEAR, fill: COLORS.parchment },
        border: {
          left: {
            style: BorderStyle.SINGLE,
            size: 16,
            color: COLORS.gold,
            space: 8,
          },
        },
        children: [
          new TextRun({
            text: "ASL MATN / TADQIQOT SAVOLI",
            bold: true,
            size: 17,
            font: FONT_BODY,
            color: COLORS.burgundy,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 180 },
        shading: { type: ShadingType.CLEAR, fill: COLORS.parchment },
        border: {
          left: {
            style: BorderStyle.SINGLE,
            size: 16,
            color: COLORS.gold,
            space: 8,
          },
        },
        children: [
          new TextRun({
            text: payload.originalText,
            size: 21,
            font: FONT_BODY,
            color: COLORS.ink,
          }),
        ],
      })
    );
  }

  for (const section of payload.sections) {
    const borderColor =
      section.accent === "fact"
        ? COLORS.forest
        : section.accent === "interpretation"
        ? COLORS.gold
        : section.accent === "uncertain"
        ? COLORS.burgundy
        : COLORS.gold;

    const fill =
      section.accent === "fact"
        ? COLORS.factBg
        : section.accent === "interpretation"
        ? COLORS.interpretationBg
        : section.accent === "uncertain"
        ? COLORS.uncertainBg
        : undefined;

    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 180, after: 80 },
        border: {
          bottom: {
            style: BorderStyle.SINGLE,
            size: 4,
            color: borderColor,
            space: 3,
          },
        },
        children: [
          new TextRun({
            text: section.heading,
            bold: true,
            size: 26,
            font: FONT_HEADING,
            color:
              section.accent === "fact"
                ? COLORS.forest
                : section.accent === "uncertain"
                ? COLORS.burgundy
                : COLORS.ink,
          }),
        ],
      })
    );

    if (section.body) {
      for (const line of section.body.split("\n")) {
        children.push(
          new Paragraph({
            spacing: { after: 70, line: 276 },
            ...(fill ? { shading: { type: ShadingType.CLEAR, fill } } : {}),
            children: [
              new TextRun({
                text: line,
                size: 21,
                font: FONT_BODY,
                color: COLORS.ink,
              }),
            ],
          })
        );
      }
    }

    if (section.items && section.items.length > 0) {
      for (const item of section.items) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 60, line: 276 },
            ...(fill ? { shading: { type: ShadingType.CLEAR, fill } } : {}),
            children: [
              new TextRun({
                text: item,
                size: 21,
                font: FONT_BODY,
                color: COLORS.ink,
              }),
            ],
          })
        );
      }
    }
  }

  if (payload.sources && payload.sources.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 220, after: 100 },
        border: {
          bottom: {
            style: BorderStyle.SINGLE,
            size: 6,
            color: COLORS.forest,
            space: 3,
          },
        },
        children: [
          new TextRun({
            text: "Ilmiy manbalar va ishonchlilik holati",
            bold: true,
            size: 26,
            font: FONT_HEADING,
            color: COLORS.forest,
          }),
        ],
      })
    );

    for (const src of payload.sources) {
      const details = [
        `Manba: ${src.sourceName}`,
        src.author ? `Muallif: ${src.author}` : "",
        src.workTitle && src.workTitle !== src.sourceName
          ? `Asar / lug‘at: ${src.workTitle}`
          : "",
        src.pageOrLink ? `Sahifa / havola: ${src.pageOrLink}` : "",
        `Holat: ${formatReliabilityLabel(src.reliability)}`,
        src.note ? `Izoh: ${src.note}` : "",
      ]
        .filter(Boolean)
        .join("  |  ");

      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 70, line: 264 },
          children: [
            new TextRun({
              text: details,
              size: 19,
              font: FONT_BODY,
              color: COLORS.ink,
            }),
          ],
        })
      );
    }
  }

  if (payload.footerNote) {
    children.push(
      new Paragraph({
        spacing: { before: 200, after: 80 },
        children: [
          new TextRun({
            text: payload.footerNote,
            italics: true,
            size: 18,
            font: FONT_BODY,
            color: COLORS.muted,
          }),
        ],
      })
    );
  }

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 260 },
      border: {
        top: {
          style: BorderStyle.SINGLE,
          size: 6,
          color: COLORS.gold,
          space: 6,
        },
      },
      children: [
        new TextRun({
          text: "FILOLOG AI — Ilm, til va tafakkur bir maskanda.  ·  Muallif: Furqat Maxmudov  ·  © 2026",
          size: 17,
          font: FONT_BODY,
          color: COLORS.muted,
        }),
      ],
    })
  );

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font: FONT_BODY,
            size: 21,
            color: COLORS.ink,
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1080,
              right: 1080,
              bottom: 1080,
              left: 1080,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `filolog-ai-${makeSlug(payload.title)}.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
