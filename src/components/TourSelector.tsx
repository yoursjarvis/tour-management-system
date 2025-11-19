import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { Button, Card, Input } from "./ui";

interface TourSelectorProps {
  selectedTourId: Id<"tours"> | null;
  onTourSelect: (tourId: Id<"tours"> | null) => void;
}

export function TourSelector({
  selectedTourId,
  onTourSelect,
}: TourSelectorProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    startDate: "",
    endDate: "",
    totalBudget: "",
  });

  const tours = useQuery(api.tours.getAllTours);
  const profile = useQuery(api.users.getCurrentProfile);
  const createTour = useMutation(api.tours.createTour);
  const deleteTour = useMutation(api.tours.deleteTour);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const tourId = await createTour({
        name: formData.name,
        description: formData.description || undefined,
        startDate: formData.startDate,
        endDate: formData.endDate,
        totalBudget: parseFloat(formData.totalBudget),
      });
      toast.success("Tour created successfully!");
      setShowCreateForm(false);
      setFormData({
        name: "",
        description: "",
        startDate: "",
        endDate: "",
        totalBudget: "",
      });
      onTourSelect(tourId);
    } catch {
      toast.error("Failed to create tour");
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-900">Select Tour</h2>
        {profile?.role === "admin" && (
          <Button onClick={() => setShowCreateForm(!showCreateForm)}>
            {showCreateForm ? "Cancel" : "Create Tour"}
          </Button>
        )}
      </div>

      {showCreateForm && (
        <form
          onSubmit={(e) => {
            void handleSubmit(e);
          }}
          className="mb-6 p-4 bg-gray-50 rounded-lg space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tour Name *
              </label>
              <Input
                type="text"
                value={formData.name}
                onChange={(e: any) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Total Budget *
              </label>
              <Input
                type="number"
                value={formData.totalBudget}
                onChange={(e: any) =>
                  setFormData({ ...formData, totalBudget: e.target.value })
                }
                className="w-full"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Date *
              </label>
              <Input
                type="date"
                value={formData.startDate}
                onChange={(e: any) =>
                  setFormData({ ...formData, startDate: e.target.value })
                }
                className="w-full"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                End Date *
              </label>
              <Input
                type="date"
                value={formData.endDate}
                onChange={(e: any) =>
                  setFormData({ ...formData, endDate: e.target.value })
                }
                className="w-full"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
              rows={3}
            />
          </div>
          <div>
            <Button type="submit" variant="success">
              Create Tour
            </Button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tours?.map((tour) => (
          <Card
            key={tour._id}
            className={`p-4 cursor-pointer transition-colors ${selectedTourId === tour._id ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-gray-300"}`}
          >
            <div onClick={() => onTourSelect(tour._id)}>
              <h3 className="font-semibold text-gray-900">{tour.name}</h3>
              <p className="text-sm text-gray-600 mt-1">
                {tour.startDate} to {tour.endDate}
              </p>
              <p className="text-sm text-gray-600">
                Budget: ₹{tour.totalBudget.toLocaleString()}
              </p>
            </div>
            {profile?.role === "admin" && (
              <div className="mt-2">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (
                      !confirm(
                        "Delete this tour and its related records? This is a soft-delete."
                      )
                    )
                      return;
                    void deleteTour({ tourId: tour._id })
                      .then(() => {
                        toast.success("Tour deleted");
                        if (selectedTourId === tour._id) onTourSelect(null);
                      })
                      .catch(() => toast.error("Failed to delete tour"));
                  }}
                >
                  Delete Tour
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
