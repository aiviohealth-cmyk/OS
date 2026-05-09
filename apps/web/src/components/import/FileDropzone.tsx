"use client";

import type React from "react";
import { useState } from "react";
import { Button } from "../atoms/Button";

interface FileDropzoneProps {
  onFileSelected: (file: File) => void;
  isUploading: boolean;
  uploadError: Error | null;
  detectedSourceSystem: string | null;
}

const ACCEPTED_TYPES = [".csv", ".xls", ".xlsx"];
const ACCEPTED_MIME = [
  "text/csv",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

const INPUT_ID = "file-dropzone-input";

function isValidFile(file: File): boolean {
  const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
  return ACCEPTED_TYPES.includes(ext) || ACCEPTED_MIME.includes(file.type);
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  onFileSelected,
  isUploading,
  uploadError,
  detectedSourceSystem,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);

  const handleFile = (file: File) => {
    setValidationError(null);
    if (!isValidFile(file)) {
      setValidationError(
        "Ungültiges Format. Bitte .csv, .xls oder .xlsx wählen.",
      );
      return;
    }
    setSelectedFileName(file.name);
    onFileSelected(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => setIsDragOver(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const displayError = validationError ?? uploadError?.message ?? null;

  return (
    <div className="space-y-4">
      {/* Drag-and-drop target wrapping a <label> for click-to-open */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`rounded-xl border-2 border-dashed transition-colors ${
          isDragOver
            ? "border-primary-500 bg-primary-500/10"
            : "border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/50"
        } ${isUploading ? "pointer-events-none opacity-60" : ""}`}
      >
        <label
          htmlFor={INPUT_ID}
          className="flex flex-col items-center justify-center gap-3 min-h-[160px] cursor-pointer select-none px-4 hover:bg-primary-500/5 rounded-xl transition-colors"
        >
          {/* Cloud upload icon */}
          <svg
            aria-hidden="true"
            className="h-10 w-10 text-slate-400 dark:text-slate-500"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 16.5v-9m0 0-3 3m3-3 3 3M6.75 19.5a4.5 4.5 0 0 1-1.41-8.775 5.25 5.25 0 0 1 10.233-2.33 3 3 0 0 1 3.758 3.848A3.752 3.752 0 0 1 18 19.5H6.75Z"
            />
          </svg>

          {isUploading ? (
            <p className="text-body text-slate-600 dark:text-slate-400 font-medium">
              Wird hochgeladen…
            </p>
          ) : selectedFileName ? (
            <div className="text-center">
              <p className="text-body font-medium text-slate-900 dark:text-slate-50 break-all">
                {selectedFileName}
              </p>
              <p className="text-caption text-slate-500 dark:text-slate-400 mt-1">
                Andere Datei wählen
              </p>
            </div>
          ) : (
            <div className="text-center">
              <p className="text-body font-medium text-slate-700 dark:text-slate-300">
                Datei hier ablegen
              </p>
              <p className="text-caption text-slate-500 dark:text-slate-400 mt-1">
                oder klicken zum Auswählen
              </p>
              <p className="text-caption text-slate-400 dark:text-slate-500 mt-1">
                CSV, XLS, XLSX
              </p>
            </div>
          )}
        </label>

        <input
          id={INPUT_ID}
          type="file"
          accept={ACCEPTED_TYPES.join(",")}
          className="sr-only"
          onChange={handleInputChange}
        />
      </div>

      {/* Detected source system */}
      {detectedSourceSystem && (
        <div className="flex items-center gap-2 px-3 py-2 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg">
          <svg
            aria-hidden="true"
            className="h-4 w-4 text-green-600 dark:text-green-400 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m4.5 12.75 6 6 9-13.5"
            />
          </svg>
          <p className="text-caption text-green-800 dark:text-green-200">
            <span className="font-semibold">{detectedSourceSystem}</span>{" "}
            erkannt
          </p>
        </div>
      )}

      {/* Error */}
      {displayError && (
        <p
          role="alert"
          className="text-caption text-error-600 dark:text-error-400 px-1"
        >
          {displayError}
        </p>
      )}

      {/* Explicit button for mobile (redundant with label but clearer affordance) */}
      <Button
        type="button"
        variant="secondary"
        fullWidth
        disabled={isUploading}
        onClick={() => document.getElementById(INPUT_ID)?.click()}
      >
        Datei auswählen
      </Button>
    </div>
  );
};

FileDropzone.displayName = "FileDropzone";
