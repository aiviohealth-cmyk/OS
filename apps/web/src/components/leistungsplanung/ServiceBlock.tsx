"use client";

import { ChevronDown, ChevronUp, Edit2, Lock } from "lucide-react";
import { useState, useEffect } from "react";

export type ServiceBlockState = "default" | "aktiv" | "override" | "fix" | "collapsed" | "edit";

export interface ServiceBlockProps {
  state?: ServiceBlockState;
  title: string;
  subtitle?: string;
  timeRange?: string;
  children: React.ReactNode;
  onStateChange?: (state: ServiceBlockState) => void;
  onEdit?: () => void;
  onToggle?: () => void;
  className?: string;
}

export function ServiceBlock({
  state = "default",
  title,
  subtitle,
  timeRange,
  children,
  onStateChange,
  onEdit,
  onToggle,
  className = "",
}: ServiceBlockProps) {
  const [isExpanded, setIsExpanded] = useState(state !== "collapsed");

  useEffect(() => {
    setIsExpanded(state !== "collapsed");
  }, [state]);

  const handleToggle = () => {
    const newState = isExpanded ? "collapsed" : "default";
    setIsExpanded(!isExpanded);
    onStateChange?.(newState);
    onToggle?.();
  };

  const handleEdit = () => {
    onEdit?.();
    onStateChange?.("edit");
  };

  const getStateStyles = () => {
    switch (state) {
      case "default":
        return "border-gray-200 bg-white";
      case "aktiv":
        return "border-green-500 bg-green-50";
      case "override":
        return "border-orange-500 bg-orange-50";
      case "fix":
        return "border-brand-ink bg-gray-50";
      case "collapsed":
        return "border-gray-200 bg-white";
      case "edit":
        return "border-brand-ink bg-white ring-2 ring-brand-ink/20";
      default:
        return "border-gray-200 bg-white";
    }
  };

  const getStateBadgeStyles = () => {
    switch (state) {
      case "default":
        return "bg-gray-100 text-gray-700";
      case "aktiv":
        return "bg-green-100 text-green-800";
      case "override":
        return "bg-orange-100 text-orange-800";
      case "fix":
        return "bg-brand-ink text-white";
      case "collapsed":
        return "bg-gray-100 text-gray-500";
      case "edit":
        return "bg-brand-ink text-white";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getStateLabel = () => {
    switch (state) {
      case "default":
        return "Standard";
      case "aktiv":
        return "Aktiv";
      case "override":
        return "Überschrieben";
      case "fix":
        return "Fixiert";
      case "collapsed":
        return "Kollabiert";
      case "edit":
        return "Bearbeiten";
      default:
        return "";
    }
  };

  return (
    <section
      className={`rounded-lg border p-4 transition-all duration-200 ${getStateStyles()} ${className}`}
      aria-label={title}
      aria-expanded={isExpanded}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-gray-900 truncate">{title}</h3>
            {state !== "default" && (
              <span
                className={`text-xs px-2 py-0.5 rounded-full ${getStateBadgeStyles()}`}
                aria-label={`Status: ${getStateLabel()}`}
              >
                {getStateLabel()}
              </span>
            )}
          </div>
          {subtitle && <p className="text-sm text-gray-500 truncate">{subtitle}</p>}
          {timeRange && <p className="text-xs text-gray-400 mt-1">{timeRange}</p>}
        </div>

        <div className="flex items-center gap-2 ml-4 flex-shrink-0">
          {state === "fix" && <Lock className="w-4 h-4 text-gray-400" aria-label="Fixiert" />}
          {onEdit && state !== "collapsed" && (
            <button
              type="button"
              onClick={handleEdit}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-gray-100 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2"
              aria-label="Bearbeiten"
              title="Bearbeiten"
            >
              <Edit2 className="w-4 h-4 text-gray-500" />
            </button>
          )}
          <button
            type="button"
            onClick={handleToggle}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-gray-100 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2"
            aria-label={isExpanded ? "Kollabieren" : "Erweitern"}
            title={isExpanded ? "Kollabieren" : "Erweitern"}
          >
            {isExpanded ? (
              <ChevronUp className="w-5 h-5 text-gray-500" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-500" />
            )}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="animate-in fade-in slide-in-from-top-2 duration-200">{children}</div>
      )}
    </section>
  );
}
