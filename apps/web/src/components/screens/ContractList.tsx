"use client";

import React, { useState } from "react";
import { Button } from "../atoms/Button";
import { Input } from "../atoms/Input";
import { Card, CardContent, CardHeader } from "../molecules/Card";
import { useContracts } from "@/hooks/useContracts";

interface ContractListProps {
  onContractSelect?: (contractId: string) => void;
}

const ContractListImpl: React.FC<ContractListProps> = ({
  onContractSelect,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const { contracts, filteredContracts, isLoading } = useContracts(searchQuery);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Aktiv":
        return "bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200";
      case "Auslaufend":
        return "bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200";
      case "Beendet":
        return "bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200";
      default:
        return "bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200";
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      {/* Header */}
      <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 z-10">
        <h1 className="text-h2 font-bold mb-3">Verträge</h1>

        {/* Search */}
        <Input
          id="contract-search"
          type="text"
          placeholder="Nach Patient oder Leistungsart suchen..."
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
            {filteredContracts.length} von {contracts.length} Verträge
          </p>
        </div>

        {/* Contract List */}
        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-body text-slate-600 dark:text-slate-400">
              Wird geladen...
            </p>
          </div>
        ) : filteredContracts.length > 0 ? (
          <div className="space-y-3">
            {filteredContracts.map((contract) => (
              <Card key={contract.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <h3 className="text-h3 font-semibold">
                      {contract.patientName}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onContractSelect?.(contract.id)}
                      className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Öffnen
                    </button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="inline-block px-2 py-1 text-xs font-semibold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded">
                        {contract.sgbType}
                      </span>
                      <span
                        className={`inline-block px-2 py-1 text-xs font-semibold rounded ${getStatusColor(
                          contract.status,
                        )}`}
                      >
                        {contract.status}
                      </span>
                    </div>
                    <div className="text-caption text-slate-600 dark:text-slate-400">
                      <p>
                        Beginn:{" "}
                        {new Date(contract.startDate).toLocaleDateString(
                          "de-DE",
                        )}
                      </p>
                      {contract.endDate && (
                        <p>
                          Ende:{" "}
                          {new Date(contract.endDate).toLocaleDateString(
                            "de-DE",
                          )}
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-body text-slate-600 dark:text-slate-400 mb-3">
              {searchQuery
                ? "Keine Verträge gefunden"
                : "Keine Verträge vorhanden"}
            </p>
            {searchQuery && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setSearchQuery("")}
              >
                Suche zurücksetzen
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

ContractListImpl.displayName = "ContractList";

class ContractListErrorBoundary extends React.Component<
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
              Die Vertragsliste konnte nicht geladen werden.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const ContractListWithErrorBoundary: React.FC<ContractListProps> = (props) => (
  <ContractListErrorBoundary>
    <ContractListImpl {...props} />
  </ContractListErrorBoundary>
);

export { ContractListWithErrorBoundary as ContractList };
