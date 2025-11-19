import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { Badge, Button, Card, Input } from "./ui";

export function AdminPanel() {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showTourAccess, setShowTourAccess] = useState<Id<"tours"> | null>(
    null
  );
  const [formData, setFormData] = useState({
    name: "",
    username: "",
    phone: "",
    password: "",
  });

  const users = useQuery(api.users.getAllUsers);
  const tours = useQuery(api.tours.getAllTours);
  const tourAccessUsers = useQuery(
    api.users.getTourAccessUsers,
    showTourAccess ? { tourId: showTourAccess } : "skip"
  );
  const createUser = useMutation(api.users.createUser);
  const toggleUserStatus = useMutation(api.users.toggleUserStatus);
  const changeUserRole = useMutation(api.users.changeUserRole);
  const grantTourAccess = useMutation(api.users.grantTourAccess);
  const revokeTourAccess = useMutation(api.users.revokeTourAccess);
  const deleteProfile = useMutation(api.users.deleteProfile);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createUser({
        name: formData.name,
        username: formData.username,
        phone: formData.phone || undefined,
        password: formData.password,
      });
      toast.success("User created successfully!");
      setShowCreateForm(false);
      setFormData({ name: "", username: "", phone: "", password: "" });
    } catch {
      toast.error("Failed to create user");
    }
  };

  const handleToggleStatus = async (profileId: string) => {
    try {
      await toggleUserStatus({ profileId: profileId as any });
      toast.success("User status updated!");
    } catch {
      toast.error("Failed to update user status");
    }
  };

  const handleChangeRole = async (
    profileId: string,
    newRole: "admin" | "user"
  ) => {
    try {
      await changeUserRole({ profileId: profileId as any, newRole });
      toast.success("User role updated!");
    } catch (error: any) {
      toast.error(error.message || "Failed to update user role");
    }
  };

  const handleGrantAccess = async (
    tourId: Id<"tours">,
    userId: Id<"users">
  ) => {
    try {
      await grantTourAccess({ tourId, userId });
      toast.success("Tour access granted!");
    } catch (error: any) {
      toast.error(error.message || "Failed to grant access");
    }
  };

  const handleRevokeAccess = async (
    tourId: Id<"tours">,
    userId: Id<"users">
  ) => {
    try {
      await revokeTourAccess({ tourId, userId });
      toast.success("Tour access revoked!");
    } catch (error: any) {
      toast.error(error.message || "Failed to revoke access");
    }
  };

  return (
    <div className="space-y-6">
      {/* User Management */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">
            User Management
          </h2>
          <Button onClick={() => setShowCreateForm(!showCreateForm)}>
            {showCreateForm ? "Cancel" : "Create User"}
          </Button>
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
                  Name *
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
                  Username *
                </label>
                <Input
                  type="text"
                  value={formData.username}
                  onChange={(e: any) =>
                    setFormData({ ...formData, username: e.target.value })
                  }
                  className="w-full"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone
                </label>
                <Input
                  type="tel"
                  value={formData.phone}
                  onChange={(e: any) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password *
                </label>
                <Input
                  type="password"
                  value={formData.password}
                  onChange={(e: any) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  className="w-full"
                  required
                />
              </div>
            </div>
            <div>
              <Button type="submit" variant="default">
                Create User
              </Button>
            </div>
          </form>
        )}

        {/* Mobile: user cards */}
        <div className="md:hidden space-y-3">
          {users?.map((user) => (
            <Card key={user._id} className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-sm font-medium text-gray-900">
                    {user.name || user.username}
                  </div>
                  <div className="text-xs text-gray-500">
                    {user.username} • {user.phone || "-"}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs mb-2">
                    <select
                      value={user.role}
                      onChange={(e) => {
                        void handleChangeRole(
                          user._id,
                          e.target.value as "admin" | "user"
                        );
                      }}
                      className="text-xs px-2 py-1 border border-gray-300 rounded"
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between">
                <div>
                  <Badge variant={user.isActive ? "default" : "destructive"}>
                    {user.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => {
                      void handleToggleStatus(user._id);
                    }}
                    className={
                      user.isActive
                        ? "bg-red-100 text-red-700"
                        : "bg-green-100 text-green-700"
                    }
                    size="sm"
                  >
                    {user.isActive ? "Deactivate" : "Activate"}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      if (
                        !confirm(
                          "Delete this user? This will soft-delete their profile."
                        )
                      )
                        return;
                      void deleteProfile({ profileId: user._id })
                        .then(() => toast.success("User deleted"))
                        .catch(() => toast.error("Failed to delete user"));
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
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
                  Username
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Phone
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {users?.map((user) => (
                <tr key={user._id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {user.name || user.username}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {user.username}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {user.phone || "-"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <select
                      value={user.role}
                      onChange={(e) => {
                        void handleChangeRole(
                          user._id,
                          e.target.value as "admin" | "user"
                        );
                      }}
                      className="text-xs px-2 py-1 border border-gray-300 rounded"
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge variant={user.isActive ? "default" : "destructive"}>
                      {user.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <Button
                      size="sm"
                      className="mr-2"
                      onClick={() => {
                        void handleToggleStatus(user._id);
                      }}
                    >
                      {user.isActive ? "Deactivate" : "Activate"}
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        if (
                          !confirm(
                            "Delete this user? This will soft-delete their profile."
                          )
                        )
                          return;
                        void deleteProfile({ profileId: user._id })
                          .then(() => toast.success("User deleted"))
                          .catch(() => toast.error("Failed to delete user"));
                      }}
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tour Access Management */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          Tour Access Management
        </h2>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Select Tour
          </label>
          <select
            value={showTourAccess || ""}
            onChange={(e) =>
              setShowTourAccess((e.target.value as Id<"tours">) || null)
            }
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Select a tour</option>
            {tours?.map((tour) => (
              <option key={tour._id} value={tour._id}>
                {tour.name}
              </option>
            ))}
          </select>
        </div>

        {showTourAccess && (
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-900">
              Users with Access
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-2">
                  Grant Access
                </h4>
                <div className="space-y-2">
                  {users
                    ?.filter(
                      (user) =>
                        !tourAccessUsers?.some(
                          (accessUser) => accessUser?.userId === user.userId
                        )
                    )
                    .map((user) => (
                      <div
                        key={user._id}
                        className="flex items-center justify-between p-2 border rounded"
                      >
                        <span className="text-sm">
                          {user.name || user.username} ({user.username})
                        </span>
                        <Button
                          size="sm"
                          onClick={() => {
                            void handleGrantAccess(showTourAccess, user.userId);
                          }}
                        >
                          Grant Access
                        </Button>
                      </div>
                    ))}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-2">
                  Current Access
                </h4>
                <div className="space-y-2">
                  {tourAccessUsers?.map((user) => (
                    <div
                      key={user?._id}
                      className="flex items-center justify-between p-2 border rounded"
                    >
                      <span className="text-sm">
                        {user?.name || user?.username} ({user?.username})
                      </span>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          if (user)
                            void handleRevokeAccess(
                              showTourAccess,
                              user.userId
                            );
                        }}
                      >
                        Revoke Access
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
