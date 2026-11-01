// =============================================================================
// src/services/exportService.js
// Export des konsolidierten Toolchain-Dokuments
// Pakete: jspdf (installiert), jspdf-autotable, docx, xlsx (npm install nötig)
// =============================================================================

// ── Download-Helper ───────────────────────────────────────────────────────────
const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// =============================================================================
// MARKDOWN – keine externe Library nötig
// =============================================================================
export const exportMarkdown = (
  chains,
  getFieldValue,
  filename = "toolchain",
) => {
  let md = `# Consolidated Toolchain Document\n\n`;
  md += `_Exported on ${new Date().toLocaleString("en-GB")}_\n\n---\n\n`;

  for (let ci = 0; ci < chains.length; ci++) {
    const chain = chains[ci];
    md += `## Connection chain ${ci + 1}\n\n`;
    md += `| Tool | Field | Content |\n`;
    md += `|------|------|--------|\n`;

    const first = chain[0];
    md += `| **${first.inputTool}** | ${first.inputKey} | ${getFieldValue(first.inputDocId, first.inputKey)} |\n`;

    for (const link of chain) {
      md += `| ↓ | _${link.inputKey} → ${link.outputKey}_ | |\n`;
      md += `| **${link.toolName}** | ${link.outputKey} | ${getFieldValue(link.outputDocId, link.outputKey)} |\n`;
    }
    md += `\n`;
  }

  downloadBlob(
    new Blob([md], { type: "text/markdown;charset=utf-8" }),
    `${filename}.md`,
  );
};

// =============================================================================
// EXCEL (.xlsx) – via SheetJS (npm install xlsx)
// =============================================================================
export const exportExcel = async (
  chains,
  getFieldValue,
  filename = "toolchain",
) => {
  const XLSX = await import("xlsx");

  const rows = [["Chain", "Tool", "Field", "Content"]];

  for (let ci = 0; ci < chains.length; ci++) {
    const chain = chains[ci];
    const label = `Chain ${ci + 1}`;

    const first = chain[0];
    rows.push([
      label,
      first.inputTool,
      first.inputKey,
      getFieldValue(first.inputDocId, first.inputKey),
    ]);

    for (const link of chain) {
      rows.push([label, `↓ ${link.inputKey} → ${link.outputKey}`, "", ""]);
      rows.push([
        label,
        link.toolName,
        link.outputKey,
        getFieldValue(link.outputDocId, link.outputKey),
      ]);
    }
    rows.push(["", "", "", ""]);
  }

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [{ wch: 12 }, { wch: 18 }, { wch: 22 }, { wch: 60 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Toolchain");
  XLSX.writeFile(wb, `${filename}.xlsx`);
};

// =============================================================================
// WORD (.docx) – via docx (npm install docx)
// =============================================================================
export const exportWord = async (
  chains,
  getFieldValue,
  filename = "toolchain",
) => {
  const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    Table,
    TableRow,
    TableCell,
    HeadingLevel,
    BorderStyle,
    WidthType,
    ShadingType,
  } = await import("docx");

  const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
  const borders = { top: border, bottom: border, left: border, right: border };
  const margins = { top: 80, bottom: 80, left: 120, right: 120 };

  const hCell = (text) =>
    new TableCell({
      borders,
      margins,
      width: { size: 3000, type: WidthType.DXA },
      shading: { fill: "4472C4", type: ShadingType.CLEAR },
      children: [
        new Paragraph({
          children: [
            new TextRun({ text, bold: true, color: "FFFFFF", size: 20 }),
          ],
        }),
      ],
    });

  const dCell = (text, width = 3000, fill = null) =>
    new TableCell({
      borders,
      margins,
      width: { size: width, type: WidthType.DXA },
      shading: fill ? { fill, type: ShadingType.CLEAR } : undefined,
      children: [
        new Paragraph({
          children: [new TextRun({ text: String(text ?? ""), size: 18 })],
        }),
      ],
    });

  const children = [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      children: [new TextRun({ text: "Consolidated Toolchain Document" })],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `Exported on ${new Date().toLocaleString("en-GB")}`,
          italics: true,
          color: "888888",
          size: 18,
        }),
      ],
    }),
    new Paragraph({ children: [] }),
  ];

  for (let ci = 0; ci < chains.length; ci++) {
    const chain = chains[ci];
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun({ text: `Connection chain ${ci + 1}` })],
      }),
    );

    const rows = [
      new TableRow({
        tableHeader: true,
        children: [hCell("Tool"), hCell("Field"), hCell("Content")],
      }),
    ];

    const first = chain[0];
    rows.push(
      new TableRow({
        children: [
          dCell(first.inputTool, 2500, "FFF2E8"),
          dCell(first.inputKey, 2500),
          dCell(getFieldValue(first.inputDocId, first.inputKey), 4360),
        ],
      }),
    );

    for (const link of chain) {
      rows.push(
        new TableRow({
          children: [
            new TableCell({
              borders,
              columnSpan: 3,
              margins,
              shading: { fill: "EEF2FF", type: ShadingType.CLEAR },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: `↓  ${link.inputKey} → ${link.outputKey}`,
                      italics: true,
                      color: "6366F1",
                      size: 16,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      );
      rows.push(
        new TableRow({
          children: [
            dCell(link.toolName, 2500, "EFF6FF"),
            dCell(link.outputKey, 2500),
            dCell(getFieldValue(link.outputDocId, link.outputKey), 4360),
          ],
        }),
      );
    }

    children.push(
      new Table({
        width: { size: 9360, type: WidthType.DXA },
        columnWidths: [2500, 2500, 4360],
        rows,
      }),
    );
    children.push(new Paragraph({ children: [] }));
  }

  const doc = new Document({
    styles: {
      default: { document: { run: { font: "Arial", size: 22 } } },
      paragraphStyles: [
        {
          id: "Heading1",
          name: "Heading 1",
          basedOn: "Normal",
          next: "Normal",
          run: { size: 36, bold: true, font: "Arial", color: "2E4057" },
          paragraph: { spacing: { before: 240, after: 240 }, outlineLevel: 0 },
        },
        {
          id: "Heading2",
          name: "Heading 2",
          basedOn: "Normal",
          next: "Normal",
          run: { size: 28, bold: true, font: "Arial", color: "4472C4" },
          paragraph: { spacing: { before: 200, after: 120 }, outlineLevel: 1 },
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 }, // A4
            margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
          },
        },
        children,
      },
    ],
  });

  downloadBlob(await Packer.toBlob(doc), `${filename}.docx`);
};

// =============================================================================
// PDF – via jsPDF (installiert) + jspdf-autotable (npm install jspdf-autotable)
// =============================================================================
export const exportPDF = async (
  chains,
  getFieldValue,
  filename = "toolchain",
) => {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(46, 64, 87);
  doc.text("Consolidated Toolchain Document", 15, 20);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(136, 136, 136);
  doc.text(`Exported on ${new Date().toLocaleString("en-GB")}`, 15, 28);

  let y = 35;

  for (let ci = 0; ci < chains.length; ci++) {
    const chain = chains[ci];

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(68, 114, 196);
    doc.text(`Connection chain ${ci + 1}`, 15, y);
    y += 6;

    const body = [];
    const first = chain[0];
    body.push([
      {
        content: first.inputTool,
        styles: { fontStyle: "bold", fillColor: [255, 242, 232] },
      },
      { content: first.inputKey },
      { content: getFieldValue(first.inputDocId, first.inputKey) },
    ]);
    for (const link of chain) {
      body.push([
        {
          content: `↓ ${link.inputKey} → ${link.outputKey}`,
          colSpan: 3,
          styles: {
            fontStyle: "italic",
            textColor: [99, 102, 241],
            fillColor: [238, 242, 255],
            fontSize: 8,
          },
        },
      ]);
      body.push([
        {
          content: link.toolName,
          styles: { fontStyle: "bold", fillColor: [239, 246, 255] },
        },
        { content: link.outputKey },
        { content: getFieldValue(link.outputDocId, link.outputKey) },
      ]);
    }

    autoTable(doc, {
      startY: y,
      head: [["Tool", "Field", "Content"]],
      body,
      theme: "grid",
      margin: { left: 15, right: 15 },
      styles: { fontSize: 9, cellPadding: 3, overflow: "linebreak" },
      headStyles: {
        fillColor: [68, 114, 196],
        textColor: 255,
        fontStyle: "bold",
      },
      columnStyles: {
        0: { cellWidth: 35 },
        1: { cellWidth: 40 },
        2: { cellWidth: "auto" },
      },
      didDrawPage: () => {
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(
          `Page ${doc.internal.getCurrentPageInfo().pageNumber}`,
          pageW - 15,
          doc.internal.pageSize.getHeight() - 8,
          { align: "right" },
        );
      },
    });

    y = doc.lastAutoTable.finalY + 10;
    if (y > 260 && ci < chains.length - 1) {
      doc.addPage();
      y = 20;
    }
  }

  doc.save(`${filename}.pdf`);
};
