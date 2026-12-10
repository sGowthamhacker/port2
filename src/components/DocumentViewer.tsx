import React, { useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { getSafeGoogleDrivePreviewUrl, getSafeMediaUrl } from '../utils/url';

// Set up the worker for PDF.js
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

export function DocumentViewer({ url }: { url: string }) {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [, setError] = useState<string | null>(null);

  if (!url) return <div className="text-zinc-500 text-xs text-center p-4">No document provided</div>;

  const driveUrl = getSafeGoogleDrivePreviewUrl(url);
  if (driveUrl) {
    return (
      <iframe
        src={driveUrl}
        className="w-full h-full bg-zinc-100 border-0"
        title="Document Preview"
        sandbox="allow-scripts allow-same-origin allow-popups"
      />
    );
  }

  const safeUrl = getSafeMediaUrl(url, { allowDataPdf: true });
  if (!safeUrl) {
    return <div className="text-red-400 text-xs text-center p-4">Blocked unsafe document URL</div>;
  }

  // If it's a known image, render the image
  if (safeUrl.startsWith('data:image') || safeUrl.match(/\.(jpg|jpeg|png|gif|webp)(\?|$)/i)) {
    return <img src={safeUrl} alt="Document Preview" className="w-full h-full object-contain force-white-bg" />;
  }

  // Otherwise, assume it's a PDF and use react-pdf
  return (
    <div className="w-full h-full overflow-auto flex flex-col items-center py-4">
      <Document
        file={safeUrl}
        onLoadSuccess={({ numPages }) => setNumPages(numPages)}
        onLoadError={(err) => {
          console.error("PDF Load Error:", err);
          setError(err.message);
        }}
        loading={<div className="text-zinc-500 text-sm animate-pulse my-10">Loading PDF...</div>}
        error={
          <div className="text-red-500 text-sm my-10 px-4 text-center">
            Failed to load PDF. The file might not be accessible due to CORS, or it's not a valid PDF.
            <br/><br/>
            <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="text-orange-500 underline">Open directly instead</a>
          </div>
        }
      >
        {numPages && Array.from(new Array(numPages), (_el, index) => (
          <div key={`page_${index + 1}`} className="mb-4 shadow-[0_0_20px_rgba(0,0,0,0.5)] force-white-bg p-1 rounded-sm">
            <Page
              pageNumber={index + 1}
              renderTextLayer={false}
              renderAnnotationLayer={false}
              width={Math.min(window.innerWidth * 0.9, 800)}
            />
          </div>
        ))}
      </Document>
    </div>
  );
}
