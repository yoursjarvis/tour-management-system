import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { Badge, Button, Card, Input } from "./ui";

interface PeopleTabProps {
  tourId: Id<"tours">;
}

export function PeopleTab({ tourId }: PeopleTabProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [addType, setAddType] = useState<"existing" | "new">("existing");
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    totalAmount: "",
    linkedUserId: "",
  });

  const people = useQuery(api.people.getTourPeople, { tourId });
  const profile = useQuery(api.users.getCurrentProfile);
  const allUsers = useQuery(api.users.getAllActiveUsers);
  const addPerson = useMutation(api.people.addPerson);
  const updatePersonPayment = useMutation(api.people.updatePersonPayment);
  const deletePerson = useMutation(api.people.deletePerson);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addPerson({
        tourId,
        name: addType === "new" ? formData.name : "",
        phone: addType === "new" ? formData.phone || undefined : undefined,
        totalAmount: parseFloat(formData.totalAmount),
        linkedUserId:
          addType === "existing"
            ? (formData.linkedUserId as Id<"users">)
            : undefined,
      });
      toast.success("Person added successfully!");
      setShowAddForm(false);
      setFormData({ name: "", phone: "", totalAmount: "", linkedUserId: "" });
    } catch {
      toast.error("Failed to add person");
    }
  };

  const handleUpdatePayment = async (
    personId: Id<"tourPeople">,
    paidAmount: number
  ) => {
    try {
      await updatePersonPayment({ personId, paidAmount });
      toast.success("Payment updated successfully!");
    } catch {
      toast.error("Failed to update payment");
    }
  };

  const handleDeletePerson = async (personId: Id<"tourPeople">) => {
    if (
      !confirm(
        "Are you sure you want to delete this person? This is a soft-delete."
      )
    )
      return;
    try {
      await deletePerson({ personId });
      toast.success("Person deleted");
    } catch {
      toast.error("Failed to delete person");
    }
  };

  const isAdmin = profile?.role === "admin";

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">People</h2>
          {isAdmin && (
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              {showAddForm ? "Cancel" : "Add Person"}
            </button>
          )}
        </div>

        {showAddForm && (
          <form
            onSubmit={(e) => {
              void handleSubmit(e);
            }}
            className="mb-6 p-4 bg-gray-50 rounded-lg space-y-4"
          >
            <div className="flex gap-4 mb-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  value="existing"
                  checked={addType === "existing"}
                  onChange={(e) =>
                    setAddType(e.target.value as "existing" | "new")
                  }
                  className="mr-2"
                />
                Select Existing User
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  value="new"
                  checked={addType === "new"}
                  onChange={(e) =>
                    setAddType(e.target.value as "existing" | "new")
                  }
                  className="mr-2"
                />
                Add New Person
              </label>
            </div>

            {addType === "existing" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Select User *
                  </label>
                  <select
                    value={formData.linkedUserId}
                    onChange={(e) =>
                      setFormData({ ...formData, linkedUserId: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="">Select a user</option>
                    {allUsers?.map((user) => (
                      <option key={user._id} value={user.userId}>
                        {user.name || user.username} ({user.username})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Total Amount *
                  </label>
                  <input
                    type="number"
                    value={formData.totalAmount}
                    onChange={(e) =>
                      setFormData({ ...formData, totalAmount: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Total Amount *
                  </label>
                  <input
                    type="number"
                    value={formData.totalAmount}
                    onChange={(e) =>
                      setFormData({ ...formData, totalAmount: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              Add Person
            </button>
          </form>
        )}

        {/* Mobile: cards */}
        <div className="md:hidden space-y-3">
          {people?.map((person: any) => (
            <MobilePersonCard
              key={person._id}
              person={person}
              isAdmin={isAdmin}
              onUpdatePayment={handleUpdatePayment}
              onDelete={handleDeletePerson}
            />
          ))}
        </div>

        {/* Desktop: table */}
        <div className="overflow-x-auto hidden md:block">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Phone
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Paid Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Due Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                {isAdmin && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {people?.map((person) => (
                <PersonRow
                  key={person._id}
                  person={person}
                  isAdmin={isAdmin}
                  onUpdatePayment={handleUpdatePayment}
                  onDelete={handleDeletePerson}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function MobilePersonCard({ person, isAdmin, onUpdatePayment, onDelete }: any) {
  const [isEditing, setIsEditing] = useState(false);
  const [paidAmount, setPaidAmount] = useState(person.paidAmount.toString());

  const handleSave = () => {
    onUpdatePayment(person._id, parseFloat(paidAmount));
    setIsEditing(false);
  };

  return (
    <Card className="p-6">
      <div className="flex justify-between items-start">
        <div>
          <div className="text-base font-semibold text-gray-900 dark:text-gray-100">
            {person.name}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-300 mt-1">
            {person.phone || "-"}
          </div>
        </div>
        <div className="text-right">
          <div className="text-base text-gray-700 dark:text-gray-200">
            ₹{person.totalAmount.toLocaleString()}
          </div>
          <div className="text-sm text-red-600">
            Due: ₹{person.dueAmount.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <div>
          {person.linkedUserId ? (
            <Badge variant="default">User</Badge>
          ) : (
            <Badge variant="destructive">Guest</Badge>
          )}
        </div>
        <div className="flex items-center gap-3">
          {isEditing ? (
            <div className="flex items-center gap-2">
              <Input
                type="number"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                className="w-24"
                max={person.totalAmount}
                min={0}
              />
              <Button onClick={handleSave} variant="default" size="sm">
                Save
              </Button>
              <Button
                onClick={() => {
                  setIsEditing(false);
                  setPaidAmount(person.paidAmount.toString());
                }}
                variant="ghost"
                size="sm"
              >
                Cancel
              </Button>
            </div>
          ) : (
            <>
              <Button
                onClick={() => setIsEditing(true)}
                variant="ghost"
                size="sm"
              >
                Edit Payment
              </Button>
              {isAdmin && (
                <Button
                  onClick={() => onDelete && onDelete(person._id)}
                  variant="destructive"
                  size="sm"
                >
                  Delete
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </Card>
  );
}

function PersonRow({ person, isAdmin, onUpdatePayment, onDelete }: any) {
  const [isEditing, setIsEditing] = useState(false);
  const [paidAmount, setPaidAmount] = useState(person.paidAmount.toString());

  const handleSave = () => {
    onUpdatePayment(person._id, parseFloat(paidAmount));
    setIsEditing(false);
  };

  const getStatusBadge = () => {
    if (person.dueAmount === 0) {
      return (
        <span className="px-2 py-1 text-xs font-semibold bg-green-100 text-green-800 rounded-full">
          Paid
        </span>
      );
    } else if (person.paidAmount > 0) {
      return (
        <span className="px-2 py-1 text-xs font-semibold bg-yellow-100 text-yellow-800 rounded-full">
          Partial
        </span>
      );
    } else {
      return (
        <span className="px-2 py-1 text-xs font-semibold bg-red-100 text-red-800 rounded-full">
          Pending
        </span>
      );
    }
  };

  const getTypeBadge = () => {
    if (person.linkedUserId) {
      return (
        <span className="px-2 py-1 text-xs font-semibold bg-blue-100 text-blue-800 rounded-full">
          User
        </span>
      );
    } else {
      return (
        <span className="px-2 py-1 text-xs font-semibold bg-gray-100 text-gray-800 rounded-full">
          Guest
        </span>
      );
    }
  };

  return (
    <tr>
      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
        {person.name}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
        {person.phone || "-"}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
        ₹{person.totalAmount.toLocaleString()}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">
        {isEditing ? (
          <input
            type="number"
            value={paidAmount}
            onChange={(e) => setPaidAmount(e.target.value)}
            className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
            max={person.totalAmount}
            min="0"
          />
        ) : (
          `₹${person.paidAmount.toLocaleString()}`
        )}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">
        ₹{person.dueAmount.toLocaleString()}
      </td>
      <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge()}</td>
      <td className="px-6 py-4 whitespace-nowrap">{getTypeBadge()}</td>
      {isAdmin && (
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
          {isEditing ? (
            <div className="flex gap-2">
              <button
                onClick={handleSave}
                className="text-green-600 hover:text-green-900"
              >
                Save
              </button>
              <button
                onClick={() => {
                  setIsEditing(false);
                  setPaidAmount(person.paidAmount.toString());
                }}
                className="text-gray-600 hover:text-gray-900"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => setIsEditing(true)}
                className="text-blue-600 hover:text-blue-900"
              >
                Edit Payment
              </button>
              <button
                onClick={() => onDelete && onDelete(person._id)}
                className="text-red-600 hover:text-red-900"
              >
                Delete
              </button>
            </div>
          )}
        </td>
      )}
    </tr>
  );
}
