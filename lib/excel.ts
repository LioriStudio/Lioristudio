type ExcelCell =
  | string
  | number
  | null
  | undefined
  | {
      value: string | number | null | undefined;
      type?: "text" | "number" | "money";
    };

function escapeCell(value: string | number | null | undefined) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function cellValue(cell: ExcelCell) {
  return typeof cell === "object" && cell !== null && "value" in cell ? cell.value : cell;
}

function cellClass(cell: ExcelCell) {
  if (typeof cell === "object" && cell !== null && "value" in cell) {
    return cell.type ?? "text";
  }

  return typeof cell === "number" ? "number" : "text";
}

export function excelResponse(fileName: string, headers: string[], rows: Array<Array<ExcelCell>>) {
  const tableRows = [
    `<tr>${headers.map((header) => `<th>${escapeCell(header)}</th>`).join("")}</tr>`,
    ...rows.map((row) =>
      `<tr>${row.map((cell) => `<td class="${cellClass(cell)}">${escapeCell(cellValue(cell))}</td>`).join("")}</tr>`
    )
  ].join("");

  const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      table { border-collapse: collapse; }
      th, td { border: 1px solid #C7A46B; padding: 8px; }
      th { background: #F8F4EC; font-weight: bold; }
      td.text { mso-number-format: "\\@"; }
      td.number { mso-number-format: "General"; }
      td.money { mso-number-format: "0.00"; }
    </style>
  </head>
  <body>
    <table>${tableRows}</table>
  </body>
</html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "application/vnd.ms-excel; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`
    }
  });
}

export function excelAmount(cents: number) {
  return { value: (cents / 100).toFixed(2), type: "money" as const };
}
