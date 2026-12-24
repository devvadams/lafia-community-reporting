import {
  CATEGORY_META,
  REPORT_STATUS_META,
  REVIEW_DECISION_META,
  type CommunityReport,
} from "./types";
import { formatCoordinates, formatDateShort } from "./utils";

function buildExportRows(reports: CommunityReport[]) {
  return reports.map((r) => ({
    Reference: r.referenceCode,
    Ward: r.location.administrativeAreaName ?? "Unassigned",
    Category: CATEGORY_META[r.category].label,
    Description: r.description,
    Coordinates: formatCoordinates(r.location.latitude, r.location.longitude),
    Submitted: formatDateShort(r.submittedAt),
    "Review Decision": REVIEW_DECISION_META[r.reviewDecision].label,
    Status: REPORT_STATUS_META[r.status].label,
    "Possible Duplicate Flags": r.duplicateCount,
  }));
}

function getTimestampSlug() {
  return new Date().toISOString().slice(0, 10);
}

export async function exportReportsToExcel(
  reports: CommunityReport[],
  filenamePrefix = "lafia-community-reports"
) {
  const XLSX = await import("xlsx");
  const rows = buildExportRows(reports);
  const worksheet = XLSX.utils.json_to_sheet(rows);

  // Set sensible column widths for clean readability in Excel
  worksheet["!cols"] = [
    { wch: 16 }, // Reference
    { wch: 30 }, // Ward
    { wch: 16 }, // Category
    { wch: 48 }, // Description
    { wch: 22 }, // Coordinates
    { wch: 14 }, // Submitted
    { wch: 16 }, // Review Decision
    { wch: 14 }, // Status
    { wch: 12 }, // Duplicate Flags
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Reports");
  XLSX.writeFile(workbook, `${filenamePrefix}-${getTimestampSlug()}.xlsx`);
}

export async function exportReportsToPdf(
  reports: CommunityReport[],
  filenamePrefix = "lafia-community-reports"
) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const generatedLabel = new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  // Header block using exact brand primary (#2391FF) and ink (#000000)
  doc.setFillColor(35, 145, 255);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 8, "F");

  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("Lafia Community Problem Reporting System", 40, 42);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Administrative Report List (${reports.length} ${
      reports.length === 1 ? "record" : "records"
    })  ·  Generated ${generatedLabel}`,
    40,
    59
  );

  const body = reports.map((r) => [
    r.referenceCode,
    r.location.administrativeAreaName ?? "Unassigned",
    CATEGORY_META[r.category].label,
    r.description.length > 90
      ? `${r.description.slice(0, 87)}...`
      : r.description,
    formatCoordinates(r.location.latitude, r.location.longitude),
    formatDateShort(r.submittedAt),
    REVIEW_DECISION_META[r.reviewDecision].label,
    REPORT_STATUS_META[r.status].label,
  ]);

  autoTable(doc, {
    startY: 76,
    head: [
      [
        "Ref",
        "Ward",
        "Category",
        "Description",
        "Coordinates",
        "Submitted",
        "Review",
        "Status",
      ],
    ],
    body,
    styles: {
      font: "helvetica",
      fontSize: 8,
      cellPadding: 6,
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.5,
      valign: "top",
    },
    headStyles: {
      fillColor: [35, 145, 255],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8,
    },
    alternateRowStyles: {
      fillColor: [246, 248, 251],
    },
    columnStyles: {
      0: { cellWidth: 74 },
      1: { cellWidth: 112 },
      2: { cellWidth: 72 },
      3: { cellWidth: 204 },
      4: { cellWidth: 88 },
      5: { cellWidth: 66 },
      6: { cellWidth: 74 },
      7: { cellWidth: 70 },
    },
    margin: { left: 40, right: 40, bottom: 44 },
    didDrawPage: (data) => {
      const pageHeight = doc.internal.pageSize.getHeight();
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        "Lafia LGA, Nasarawa State · Prototype report export (resident emails excluded).",
        40,
        pageHeight - 20
      );
      doc.text(
        `Page ${data.pageNumber}`,
        doc.internal.pageSize.getWidth() - 40,
        pageHeight - 20,
        { align: "right" }
      );
    },
  });

  doc.save(`${filenamePrefix}-${getTimestampSlug()}.pdf`);
}
