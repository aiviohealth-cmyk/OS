import { useState } from "react";
// @ts-ignore
import html2canvas from "html2canvas";
import { useScreenshot } from "./ScreenshotContext";

interface ScreenshotButtonProps {
  onScreenshot: (dataUrl: string) => void;
}

export const ScreenshotButton: React.FC<ScreenshotButtonProps> = ({
  onScreenshot,
}) => {
  const [isCapturing, setIsCapturing] = useState(false);
  const { isScreenshotMode } = useScreenshot();

  const captureScreenshot = async () => {
    setIsCapturing(true);
    try {
      // Find elements with data-pii attribute and hide them during capture
      const piiElements = document.querySelectorAll("[data-pii]");
      const originalDisplay: [Element, string][] = [];

      for (const element of piiElements) {
        originalDisplay.push([element, element.getAttribute("style") || ""]);
        element.setAttribute("style", "display: none !important;");
      }

      // Capture the entire page
      const canvas = await html2canvas(document.body, {
        useCORS: true,
        scale: 2,
        logging: false,
        backgroundColor: "#ffffff",
      });

      // Restore original display of PII elements
      for (const [element, style] of originalDisplay) {
        if (style) {
          element.setAttribute("style", style);
        } else {
          element.removeAttribute("style");
        }
      }

      // Convert to data URL
      const dataUrl = canvas.toDataURL("image/png");
      onScreenshot(dataUrl);
    } catch (error) {
      console.error("Screenshot capture failed:", error);
    } finally {
      setIsCapturing(false);
    }
  };

  return (
    <button
      type="button"
      onClick={captureScreenshot}
      disabled={isCapturing}
      className="flex items-center px-3 py-1 text-sm text-gray-600 bg-gray-100 rounded hover:bg-gray-200 disabled:opacity-50"
      aria-label={isCapturing ? "Capturing screenshot..." : "Take screenshot"}
    >
      {isCapturing ? (
        "Capturing..."
      ) : (
        <>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-4 h-4 mr-1"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
          Screenshot
        </>
      )}
    </button>
  );
};
