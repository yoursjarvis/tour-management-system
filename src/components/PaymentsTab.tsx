import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { Button, Card, Input } from "./ui";

interface PaymentsTabProps {
  tourId: Id<"tours">;
}

export function PaymentsTab({ tourId }: PaymentsTabProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    personId: "",
    amount: "",
    paymentMethod: "cash" as "cash" | "upi" | "card" | "bank_transfer",
    purpose: "",
    date: new Date().toISOString().split("T")[0],
  });

  const payments = useQuery(api.payments.getTourPayments, { tourId });
  const people = useQuery(api.people.getTourPeople, { tourId });
  const profile = useQuery(api.users.getCurrentProfile);
  const addPayment = useMutation(api.payments.addPayment);
  const deletePayment = useMutation(api.payments.deletePayment);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addPayment({
        tourId,
        personId: formData.personId as Id<"tourPeople">,
        amount: parseFloat(formData.amount),
        paymentMethod: formData.paymentMethod,
        purpose: formData.purpose,
        date: formData.date,
      });
      toast.success("Payment added successfully!");
      setShowAddForm(false);
      setFormData({
        personId: "",
        amount: "",
        paymentMethod: "cash",
        purpose: "",
        date: new Date().toISOString().split("T")[0],
      });
    } catch {
      toast.error("Failed to add payment");
    }
  };

  const isAdmin = profile?.role === "admin";
  const totalPayments =
    payments?.reduce((sum, payment) => sum + payment.amount, 0) || 0;

  const paymentMethodLabels = {
    cash: "Cash",
    upi: "UPI",
    card: "Card",
    bank_transfer: "Bank Transfer",
  };

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Payments</h2>
            <p className="text-sm text-gray-600">
              Total: ₹{totalPayments.toLocaleString()}
            </p>
          </div>
          {isAdmin && (
            <Button onClick={() => setShowAddForm(!showAddForm)}>
              {showAddForm ? "Cancel" : "Add Payment"}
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
                  Person *
                </label>
                <select
                  value={formData.personId}
                  onChange={(e) =>
                    setFormData({ ...formData, personId: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="">Select a person</option>
                  {people?.map((person) => (
                    <option key={person._id} value={person._id}>
                      {person.name} (Due: ₹{person.dueAmount.toLocaleString()})
                    </option>
                  ))}
                </select>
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
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Purpose *
              </label>
              <Input
                type="text"
                value={formData.purpose}
                onChange={(e: any) =>
                  setFormData({ ...formData, purpose: e.target.value })
                }
                className="w-full"
                placeholder="e.g., Tour advance, Final payment"
                required
              />
            </div>
            <div>
              <Button type="submit" variant="success">
                Add Payment
              </Button>
            </div>
          </form>
        )}
        {/* Mobile: cards */}
        <div className="md:hidden space-y-3">
          {payments?.map((payment: any) => (
            <Card key={payment._id} className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-sm font-medium text-gray-900">
                    {payment.personName}
                  </div>
                  <div className="text-xs text-gray-500">
                    {new Date(payment.date).toLocaleDateString()}
                  </div>
                  <div className="text-xs text-gray-500">{payment.purpose}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-green-600 font-semibold">
                    ₹{payment.amount.toLocaleString()}
                  </div>
                  <div className="text-xs text-gray-500">
                    {payment.paymentMethod.toUpperCase()}
                  </div>
                </div>
              </div>
              {isAdmin && (
                <div className="mt-3 text-right">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      if (
                        !confirm(
                          "Delete this payment? This will reverse the payment."
                        )
                      )
                        return;
                      void deletePayment({ paymentId: payment._id })
                        .then(() => {
                          toast.success("Payment deleted");
                        })
                        .catch(() => toast.error("Failed to delete payment"));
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
                  Person
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Payment Method
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Purpose
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {payments?.map((payment) => (
                <tr key={payment._id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(payment.date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {payment.personName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-semibold">
                    ₹{payment.amount.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {paymentMethodLabels[payment.paymentMethod]}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {payment.purpose}
                  </td>
                  {isAdmin && (
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          if (
                            !confirm(
                              "Delete this payment? This will reverse the payment."
                            )
                          )
                            return;
                          void deletePayment({ paymentId: payment._id })
                            .then(() => {
                              toast.success("Payment deleted");
                            })
                            .catch(() =>
                              toast.error("Failed to delete payment")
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
      </Card>
    </div>
  );
}
