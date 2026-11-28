"use client";

import { useEffect, useState } from "react";
import { Eye, X } from "lucide-react";

export function SampleReportViewer() {
  const [open, setOpen] = useState(false);
  const [pdfUrl, setPdfUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    let objectUrl = "";
    setLoading(true);
    setLoadError(false);
    fetch("/sample-report.pdf", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Unable to load sample report");
        return response.blob();
      })
      .then((pdf) => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(new Blob([pdf], { type: "application/pdf" }));
        setPdfUrl(objectUrl);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function closeViewer() {
    setOpen(false);
    setPdfUrl("");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-amber px-6 text-sm font-bold text-white shadow-lift transition hover:-translate-y-0.5 hover:bg-amber-deep focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber/30"
      >
        <Eye className="h-4 w-4" aria-hidden="true" />
        View sample report
      </button>
      {open && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeViewer();
          }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="sample-report-title"
            className="flex h-[min(92dvh,1100px)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-ink shadow-2xl"
          >
            <header className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 px-4 py-3 text-white sm:px-6">
              <h2 id="sample-report-title" className="font-semibold">Sample inspection report</h2>
              <button
                type="button"
                onClick={closeViewer}
                aria-label="Close sample report"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </header>
            {loading && <p role="status" className="grid min-h-0 flex-1 place-items-center bg-white text-sm text-steel">Loading sample report…</p>}
            {loadError && <div role="alert" className="grid min-h-0 flex-1 place-items-center bg-white p-6 text-center text-sm text-steel"><p>We couldn’t load the sample report. <a href="/sample-report.pdf" target="_blank" rel="noreferrer" className="font-semibold text-amber underline">Open the PDF in a new tab</a>.</p></div>}
            {pdfUrl && !loading && !loadError && <iframe title="My Car Master sample inspection report PDF" src={`${pdfUrl}#page=1&view=FitH`} className="min-h-0 flex-1 bg-white" />}
          </section>
        </div>
      )}
    </>
  );
}
