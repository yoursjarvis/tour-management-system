import { useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { AdminPanel } from "./AdminPanel";
import { ExpensesTab } from "./ExpensesTab";
import { PaymentsTab } from "./PaymentsTab";
import { PeopleTab } from "./PeopleTab";
import { TourSelector } from "./TourSelector";
import { TourStats } from "./TourStats";

export function Dashboard() {
  const [selectedTourId, setSelectedTourId] = useState<Id<"tours"> | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<
    "dashboard" | "people" | "expenses" | "payments" | "admin"
  >("dashboard");
  const profile = useQuery(api.users.getCurrentProfile);

  const tabs = [
    { id: "dashboard", label: "Dashboard", icon: "📊" },
    { id: "people", label: "People", icon: "👥" },
    { id: "expenses", label: "Expenses", icon: "💰" },
    { id: "payments", label: "Payments", icon: "💳" },
  ];

  if (profile?.role === "admin") {
    tabs.push({ id: "admin", label: "Admin", icon: "⚙️" });
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <TourSelector
          selectedTourId={selectedTourId}
          onTourSelect={setSelectedTourId}
        />
      </div>

      {selectedTourId && (
        <>
          <div className="mb-6">
            <nav className="flex space-x-2 bg-gray-100 p-1 rounded-lg overflow-x-auto no-scrollbar">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-3 md:px-4 py-2 rounded-md text-sm md:text-sm font-medium transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  <span className="text-base md:text-sm">{tab.icon}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="space-y-6">
            {activeTab === "dashboard" && <TourStats tourId={selectedTourId} />}
            {activeTab === "people" && <PeopleTab tourId={selectedTourId} />}
            {activeTab === "expenses" && (
              <ExpensesTab tourId={selectedTourId} />
            )}
            {activeTab === "payments" && (
              <PaymentsTab tourId={selectedTourId} />
            )}
            {activeTab === "admin" && profile?.role === "admin" && (
              <AdminPanel />
            )}
          </div>
        </>
      )}
    </div>
  );
}
