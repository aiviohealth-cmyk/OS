import type React from "react";

interface NavigationFABProps {
  targetAddress: string;
  nextAddressPreview?: string;
  isLoading?: boolean;
  onClick: () => void;
}

export const NavigationFAB: React.FC<NavigationFABProps> = ({
  targetAddress,
  nextAddressPreview,
  isLoading = false,
  onClick,
}) => {
  return (
    <div className="fixed bottom-6 right-6 z-40">
      <button
        type="button"
        onClick={onClick}
        disabled={isLoading}
        className={`
          flex items-center gap-2
          w-56 px-4 py-3
          bg-primary-500 hover:bg-primary-600
          text-white font-medium
          rounded-full shadow-lg
          transition-all duration-200
          focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-300
          disabled:opacity-50 disabled:cursor-not-allowed
          active:scale-95
          dark:bg-primary-600 dark:hover:bg-primary-500
        `}
        aria-label={`Navigate to ${targetAddress}`}
      >
        {isLoading ? (
          <>
            <svg
              className="w-5 h-5 animate-spin"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          </>
        ) : (
          <>
            <svg
              className="w-5 h-5 flex-shrink-0"
              fill="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M10 6L16 12l-6 6M4 6l6 6-6 6" />
            </svg>
            <div className="text-left text-sm">
              <div className="text-xs opacity-90">Navigation</div>
              <div className="line-clamp-1 font-semibold">{targetAddress}</div>
            </div>
          </>
        )}
      </button>
      {nextAddressPreview && !isLoading && (
        <p className="text-caption text-slate-600 dark:text-slate-400 mt-2 text-center">
          Nächste: {nextAddressPreview}
        </p>
      )}
    </div>
  );
};

NavigationFAB.displayName = "NavigationFAB";
