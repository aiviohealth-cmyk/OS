"use client";

import { useState } from "react";
import SelfServiceTab from "./graaaaaa-659/apps/web/src/components/dienstplan/SelfServiceTab";

export default function DienstplanPage() {
  const [activeTab, setActiveTab] = useState("tagesansicht");

  return (
    <main className="p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold mb-6 mt-4 text-gray-800 text-center">
          Dienstplan
        </h1>

        <div className="border-b border-gray-200 mb-6">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab("tagesansicht")}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === "tagesansicht"
                  ? "border-primary-500 text-primary-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Tagesansicht
            </button>
            <button
              onClick={() => setActiveTab("monatsansicht")}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === "monatsansicht"
                  ? "border-primary-500 text-primary-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Monatsansicht
            </button>
            <button
              onClick={() => setActiveTab("self-service")}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === "self-service"
                  ? "border-primary-500 text-primary-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Mitarbeiter Self-Service
            </button>
          </nav>
        </div>

        <div className="bg-white rounded-xl p-6 shadow">
          {activeTab === "self-service" && <SelfServiceTab />}
          {activeTab !== "self-service" && (
            <div className="text-center py-12">
              <p className="text-gray-500">
                Inhalte für{" "}
                {activeTab === "tagesansicht"
                  ? "Tagesansicht"
                  : "Monatsansicht"}{" "}
                werden hier angezeigt.
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
