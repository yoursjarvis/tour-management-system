import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { Button, Card, Input } from "./ui";

interface ExpensesTabProps {
  tourId: Id<"tours">;
}

export function ExpensesTab({ tourId }: ExpensesTabProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    description: "",
    amount: "",
    category: "",
    paymentMethod: "cash" as "cash" | "upi" | "card" | "bank_transfer",
    date: new Date().toISOString().split("T")[0],
  });

  const expenses = useQuery(api.expenses.getTourExpenses, { tourId });
  const profile = useQuery(api.users.getCurrentProfile);
  const addExpense = useMutation(api.expenses.addExpense);
  const deleteExpense = useMutation(api.expenses.deleteExpense);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addExpense({
        tourId,
        description: formData.description,
        amount: parseFloat(formData.amount),
        category: formData.category,
        paymentMethod: formData.paymentMethod,
        date: formData.date,
      });
      toast.success("Expense added successfully!");
      setShowAddForm(false);
      setFormData({
        description: "",
        amount: "",
        category: "",
        paymentMethod: "cash",
        date: new Date().toISOString().split("T")[0],
      });
    } catch {
      toast.error("Failed to add expense");
    }
  };

  const isAdmin = profile?.role === "admin";
  const totalExpenses =
    expenses?.reduce((sum, expense) => sum + expense.amount, 0) || 0;

  const paymentMethodLabels = {
    cash: "Cash",
    upi: "UPI",
    card: "Card",
    bank_transfer: "Bank Transfer",
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Expenses</h2>
            <p className="text-sm text-gray-600">
              Total: ₹{totalExpenses.toLocaleString()}
            </p>
          </div>
          {isAdmin && (
            <Button onClick={() => setShowAddForm(!showAddForm)}>
              {showAddForm ? "Cancel" : "Add Expense"}
            </Button>
          )}
        </div>

        {showAddForm && (
          <form
            onSubmit={(e) => {
              void handleSubmit(e);
            }}
            className="mb-6 p-4 bg-gray-50 rounded-lg space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description *
                </label>
                <Input
                  type="text"
                  value={formData.description}
                  onChange={(e: any) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Amount *
                </label>
                <Input
                  type="number"
                  value={formData.amount}
                  onChange={(e: any) =>
                    setFormData({ ...formData, amount: e.target.value })
                  }
                  className="w-full"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category *
                </label>
                <Input
                  type="text"
                  value={formData.category}
                  onChange={(e: any) =>
                    setFormData({ ...formData, category: e.target.value })
                  }
                  className="w-full"
                  placeholder="e.g., Food, Transport, Accommodation"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Method *
                </label>
                <select
                  value={formData.paymentMethod}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      paymentMethod: e.target.value as any,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date *
                </label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e: any) =>
                    setFormData({ ...formData, date: e.target.value })
                  }
                  className="w-full"
                  required
                />
              </div>
            </div>
            <div>
              <Button type="submit" variant="default">
                Add Expense
              </Button>
            </div>
          </form>
        )}

        {/* Mobile: cards */}
        <div className="md:hidden space-y-3">
          {expenses?.map((expense: any) => (
            <Card key={expense._id} className="p-4">
              <div className="flex justify-between">
                <div>
                  <div className="text-sm font-medium text-gray-900">
                    {expense.description}
                  </div>
                  <div className="text-xs text-gray-500">
                    {expense.category} •{" "}
                    {new Date(expense.date).toLocaleDateString()}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-red-600 font-semibold">
                    ₹{expense.amount.toLocaleString()}
                  </div>
                  <div className="text-xs text-gray-500">
                    {expense.paymentMethod.toUpperCase()}
                  </div>
                </div>
              </div>
              {isAdmin && (
                <div className="mt-3 text-right">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      if (!confirm("Delete this expense?")) return;
                      void deleteExpense({ expenseId: expense._id })
                        .then(() => toast.success("Expense deleted"))
                        .catch(() => toast.error("Failed to delete expense"));
                    }}
                  >
                    Delete
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>

        {/* Desktop: table */}
        <div className="overflow-x-auto hidden md:block">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Description
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Payment Method
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {expenses?.map((expense) => (
                <tr key={expense._id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(expense.date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {expense.description}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {expense.category}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600 font-semibold">
                    ₹{expense.amount.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {paymentMethodLabels[expense.paymentMethod]}
                  </td>
                  {isAdmin && (
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          if (!confirm("Delete this expense?")) return;
                          void deleteExpense({ expenseId: expense._id })
                            .then(() => toast.success("Expense deleted"))
                            .catch(() =>
                              toast.error("Failed to delete expense")
                            );
                        }}
                      >
                        Delete
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
