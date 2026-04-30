"use client";

import React, { useState } from "react";
import { Button } from "../atoms/Button";
import { Input } from "../atoms/Input";
import { Card, CardContent, CardHeader } from "../molecules/Card";
import { useStaff } from "@/hooks/useStaff";

interface StaffListProps {
  onStaffSelect?: (staffId: string) => void;
}

const StaffListImpl: React.FC<StaffListProps> = ({ onStaffSelect }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const { staff, filteredStaff, isLoading } = useStaff(searchQuery);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      {/* Header */}
      <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 z-10">
        <h1 className="text-h2 font-bold mb-3">Mitarbeitende</h1>

        {/* Search */}
        <Input
          id="staff-search"
          type="text"
          placeholder="Nach Name oder Qualifikation suchen..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="mb-2"
        />
      </div>

      {/* Content */}
      <div className="px-4 py-4 space-y-4">
        {/* Count */}
        <div className="flex items-center justify-between">
          <p className="text-caption text-slate-600 dark:text-slate-400">
            {filteredStaff.length} von {staff.length} Mitarbeitende
          </p>
        </div>

        {/* Staff List */}
        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-body text-slate-600 dark:text-slate-400">Wird geladen...</p>
          </div>
        ) : filteredStaff.length > 0 ? (
          <div className="space-y-3">
            {filteredStaff.map((member) => (
              <Card key={member.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <h3 className="text-h3 font-semibold">{member.name}</h3>
                    <button
                      type="button"
                      onClick={() => onStaffSelect?.(member.id)}
                      className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Auswählen
                    </button>
                  </div>
                  <p className="text-body text-slate-600 dark:text-slate-400">{member.title}</p>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {member.licensedNurse && (
                      <span className="inline-block px-2 py-1 text-xs font-semibold bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded">
                        Pflegefachkraft
                      </span>
                    )}
                    {member.careAssistant && (
                      <span className="inline-block px-2 py-1 text-xs font-semibold bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded">
                        Pflegehelfer
                      </span>
                    )}
                    {member.qualifications.map((q) => (
                      <span
                        key={q}
                        className="inline-block px-2 py-1 text-xs bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded"
                      >
                        {q}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-body text-slate-600 dark:text-slate-400 mb-3">
              {searchQuery ? "Keine Mitarbeitenden gefunden" : "Keine Mitarbeitenden vorhanden"}
            </p>
            {searchQuery && (
              <Button size="sm" variant="secondary" onClick={() => setSearchQuery("")}>
                Suche zurücksetzen
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

StaffListImpl.displayName = "StaffList";

class StaffListErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 p-4">
          <div className="text-center">
            <h2 className="text-h2 font-bold text-slate-900 dark:text-slate-50 mb-2">
              Ein Fehler ist aufgetreten
            </h2>
            <p className="text-body text-slate-600 dark:text-slate-400">
              Die Mitarbeitendenliste konnte nicht geladen werden.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const StaffListWithErrorBoundary: React.FC<StaffListProps> = (props) => (
  <StaffListErrorBoundary>
    <StaffListImpl {...props} />
  </StaffListErrorBoundary>
);

export { StaffListWithErrorBoundary as StaffList };
