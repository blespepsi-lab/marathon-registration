
"use client";

import { useState } from "react";
import * as XLSX from "xlsx";

type Props = {
  categoryId: number;
  categoryName: string;
};

type Participant = {
  participant_id: number;
  registration_id: string;
  name: string;
  age: number;
  gender: string;
  mobile: string;
  chest_number: string | null;
  tshirt_size: string | null;
  registration_source: string;
  school_name: string | null;
  category_name: string;
  distance_km: number;
};

type DownloadResponse = {
  success: boolean;
  message?: string;
  total?: number;
  category?: {
    category_id: number;
    category_name: string;
    distance_km: number;
    type: string;
  };
  participants?: Participant[];
};

export default function CategoryDownloads({
  categoryId,
  categoryName
}: Props) {
  const [loading, setLoading] = useState("");

  async function getParticipants(): Promise<DownloadResponse | null> {
    const response = await fetch(
      `/api/admin-category-participants?categoryId=${categoryId}`,
      {
        method: "GET",
        cache: "no-store",
        credentials: "include"
      }
    );

    if (response.status === 401) {
      window.location.href = "/admin/login";
      return null;
    }

    const result: DownloadResponse = await response.json();

    if (!response.ok || !result.success || !result.participants) {
      throw new Error(result.message || "Unable to retrieve participants.");
    }

    return result;
  }

  function getFileName(extension: string) {
    const safeName = categoryName
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "");

    return `Marathon_2027_${safeName}.${extension}`;
  }

  async function downloadExcel() {
    setLoading("excel");

    try {
      const result = await getParticipants();

      if (!result || !result.participants || !result.category) return;

      const isSchool = result.category.type === "SCHOOL";

      const rows = result.participants.map((p, index) => {
        if (isSchool) {
          return {
            "S.No": index + 1,
            "Participant Name": p.name,
            "Chest Number": p.chest_number || "Not Assigned",
            "School Name": p.school_name || "",
            "Age": p.age,
            "Gender": p.gender,
            "Mobile Number": p.mobile
          };
        }

        return {
          "S.No": index + 1,
          "Participant Name": p.name,
          "Chest Number": p.chest_number || "Not Assigned",
          "Mobile Number": p.mobile,
          "Age": p.age,
          "Gender": p.gender,
          "T-Shirt Size": p.tshirt_size || ""
        };
      });

      const worksheet = XLSX.utils.json_to_sheet(rows);

      worksheet["!cols"] = isSchool
        ? [
            { wch: 8 },
            { wch: 28 },
            { wch: 18 },
            { wch: 40 },
            { wch: 10 },
            { wch: 12 },
            { wch: 18 }
          ]
        : [
            { wch: 8 },
            { wch: 28 },
            { wch: 18 },
            { wch: 18 },
            { wch: 10 },
            { wch: 12 },
            { wch: 15 }
          ];

      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Participants"
      );

      XLSX.writeFile(workbook, getFileName("xlsx"));

    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Excel download failed."
      );
    } finally {
      setLoading("");
    }
  }

  async function downloadPDF() {
    setLoading("pdf");

    try {
      const result = await getParticipants();

      if (!result || !result.participants || !result.category) return;

      const isSchool = result.category.type === "SCHOOL";

      // Load PDF libraries only when required.
      const { jsPDF } = await import("jspdf");
      const autoTable = (await import("jspdf-autotable")).default;

      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });

      const title = "YMCA & CSI ST. PETER'S CHURCH";

      doc.setFontSize(15);
      doc.setFont("helvetica", "bold");
      doc.text(title, 105, 17, { align: "center" });

      doc.setFontSize(12);
      doc.text("MARATHON 2027", 105, 25, { align: "center" });

      doc.setFontSize(11);
      doc.text(
        `${result.category.category_name} - ${result.category.distance_km} KM`,
        105,
        33,
        { align: "center" }
      );

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.text(
        `Date: 09 January 2027 | Total Participants: ${result.total}`,
        105,
        40,
        { align: "center" }
      );

      const columns = isSchool
        ? ["S.No", "Participant Name", "Chest Number", "School Name"]
        : ["S.No", "Participant Name", "Chest Number", "Mobile Number"];

      const rows = result.participants.map((p, index) => {
        return isSchool
          ? [
              String(index + 1),
              p.name,
              p.chest_number || "Not Assigned",
              p.school_name || "-"
            ]
          : [
              String(index + 1),
              p.name,
              p.chest_number || "Not Assigned",
              p.mobile
            ];
      });

      autoTable(doc, {
        startY: 47,
        head: [columns],
        body: rows,
        theme: "grid",
        styles: {
          fontSize: 8,
          cellPadding: 2,
          overflow: "linebreak"
        },
        headStyles: {
          fillColor: [30, 64, 120],
          textColor: 255,
          fontStyle: "bold"
        },
        columnStyles: isSchool
          ? {
              0: { cellWidth: 12 },
              1: { cellWidth: 52 },
              2: { cellWidth: 30 },
              3: { cellWidth: "auto" }
            }
          : {
              0: { cellWidth: 12 },
              1: { cellWidth: "auto" },
              2: { cellWidth: 32 },
              3: { cellWidth: 35 }
            },
        margin: {
          left: 10,
          right: 10,
          bottom: 15
        },
        didDrawPage: () => {
          const pageNumber = doc.getNumberOfPages();

          doc.setFontSize(8);
          doc.text(
            `Marathon 2027 | Page ${pageNumber}`,
            105,
            290,
            { align: "center" }
          );
        }
      });

      doc.save(getFileName("pdf"));

    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "PDF download failed."
      );
    } finally {
      setLoading("");
    }
  }

  return (
    <div className="mt-5 flex flex-wrap gap-2">

      <button
        type="button"
        onClick={downloadExcel}
        disabled={loading !== ""}
        className="inline-flex items-center gap-2 rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
      >
        {loading === "excel" ? "Preparing..." : "↓ Excel"}
      </button>

      <button
        type="button"
        onClick={downloadPDF}
        disabled={loading !== ""}
        className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
      >
        {loading === "pdf" ? "Preparing..." : "↓ PDF Name List"}
      </button>

    </div>
  );
}
