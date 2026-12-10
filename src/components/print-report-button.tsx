"use client";

import { FileText } from "lucide-react";

export function PrintReportButton() {
  return (
    <button
      className="button button-outline button-small no-print"
      onClick={() => window.print()}
      type="button"
    >
      Print report <FileText size={15} />
    </button>
  );
}
