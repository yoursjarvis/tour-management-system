import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const createProfile = mutation({
  args: {
    name: v.string(),
    username: v.string(),
    phone: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Check if this is the first user (admin)
    const existingProfiles = await ctx.db.query("profiles").collect();
    const role = existingProfiles.length === 0 ? "admin" : "user";

    const existingProfile = await ctx.db
      .query("profiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (existingProfile) {
      throw new Error("Profile already exists");
    }

    // Check if username already exists
    const existingUsername = await ctx.db
      .query("profiles")
      .withIndex("by_username", (q) => q.eq("username", args.username))
      .unique();

    if (existingUsername) {
      throw new Error("Username already exists");
    }

    // Check if phone already exists (if provided)
    if (args.phone) {
      const existingPhone = await ctx.db
        .query("profiles")
        .withIndex("by_phone", (q) => q.eq("phone", args.phone))
        .unique();

      if (existingPhone) {
        throw new Error("Phone number already exists");
      }
    }

    return await ctx.db.insert("profiles", {
      userId,
      name: args.name,
      username: args.username,
      phone: args.phone,
      role,
      isActive: true,
      deleted: false,
      deletedAt: undefined,
    });
  },
});

export const getCurrentProfile = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    return await ctx.db
      .query("profiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();
  },
});

export const getAllUsers = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (!profile || profile.role !== "admin") {
      throw new Error("Admin access required");
    }

    const all = await ctx.db.query("profiles").collect();
    return all.filter((p) => !p.deleted);
  },
});

export const getAllActiveUsers = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const active = await ctx.db
      .query("profiles")
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();

    return active.filter((p) => !p.deleted);
  },
});

export const createUser = mutation({
  args: {
    name: v.string(),
    username: v.string(),
    phone: v.optional(v.string()),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (!profile || profile.role !== "admin") {
      throw new Error("Admin access required");
    }

    // Check if username already exists
    const existingUsername = await ctx.db
      .query("profiles")
      .withIndex("by_username", (q) => q.eq("username", args.username))
      .unique();

    if (existingUsername) {
      throw new Error("Username already exists");
    }

    // Check if phone already exists (if provided)
    if (args.phone) {
      const existingPhone = await ctx.db
        .query("profiles")
        .withIndex("by_phone", (q) => q.eq("phone", args.phone))
        .unique();

      if (existingPhone) {
        throw new Error("Phone number already exists");
      }
    }

    // Create user account with username as identifier
    const newUserId = await ctx.db.insert("users", {
      name: args.name,
      // Use username as email for auth compatibility
      email: `${args.username}@tourmanager.local`,
      emailVerificationTime: Date.now(),
    });

    // Create profile
    await ctx.db.insert("profiles", {
      userId: newUserId,
      name: args.name,
      username: args.username,
      phone: args.phone,
      role: "user",
      isActive: true,
      deleted: false,
      deletedAt: undefined,
    });

    return newUserId;
  },
});

export const toggleUserStatus = mutation({
  args: {
    profileId: v.id("profiles"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const adminProfile = await ctx.db
      .query("profiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (!adminProfile || adminProfile.role !== "admin") {
      throw new Error("Admin access required");
    }

    const profile = await ctx.db.get(args.profileId);
    if (!profile) {
      throw new Error("Profile not found");
    }

    await ctx.db.patch(args.profileId, {
      isActive: !profile.isActive,
    });
  },
});

export const changeUserRole = mutation({
  args: {
    profileId: v.id("profiles"),
    newRole: v.union(v.literal("admin"), v.literal("user")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const adminProfile = await ctx.db
      .query("profiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (!adminProfile || adminProfile.role !== "admin") {
      throw new Error("Admin access required");
    }

    const profile = await ctx.db.get(args.profileId);
    if (!profile) {
      throw new Error("Profile not found");
    }

    // Don't allow changing own role
    if (profile.userId === userId) {
      throw new Error("Cannot change your own role");
    }

    await ctx.db.patch(args.profileId, {
      role: args.newRole,
    });
  },
});

export const deleteProfile = mutation({
  args: { profileId: v.id("profiles") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const adminProfile = await ctx.db
      .query("profiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (!adminProfile || adminProfile.role !== "admin") {
      throw new Error("Admin access required");
    }

    const profile = await ctx.db.get(args.profileId);
    if (!profile) throw new Error("Profile not found");

    await ctx.db.patch(args.profileId, {
      deleted: true,
      deletedAt: Date.now(),
      isActive: false,
    });
  },
});

export const grantTourAccess = mutation({
  args: {
    tourId: v.id("tours"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const currentUserId = await getAuthUserId(ctx);
    if (!currentUserId) {
      throw new Error("Not authenticated");
    }

    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user_id", (q) => q.eq("userId", currentUserId))
      .unique();

    if (!profile || profile.role !== "admin") {
      throw new Error("Admin access required");
    }

    // Check if access already exists
    const existingAccess = await ctx.db
      .query("tourAccess")
      .withIndex("by_tour_and_user", (q) =>
        q.eq("tourId", args.tourId).eq("userId", args.userId)
      )
      .unique();

    if (existingAccess) {
      throw new Error("User already has access to this tour");
    }

    await ctx.db.insert("tourAccess", {
      tourId: args.tourId,
      userId: args.userId,
      grantedBy: currentUserId,
    });
  },
});

export const revokeTourAccess = mutation({
  args: {
    tourId: v.id("tours"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const currentUserId = await getAuthUserId(ctx);
    if (!currentUserId) {
      throw new Error("Not authenticated");
    }

    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user_id", (q) => q.eq("userId", currentUserId))
      .unique();

    if (!profile || profile.role !== "admin") {
      throw new Error("Admin access required");
    }

    const existingAccess = await ctx.db
      .query("tourAccess")
      .withIndex("by_tour_and_user", (q) =>
        q.eq("tourId", args.tourId).eq("userId", args.userId)
      )
      .unique();

    if (existingAccess) {
      await ctx.db.delete(existingAccess._id);
    }
  },
});

export const getTourAccessUsers = query({
  args: { tourId: v.id("tours") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (!profile || profile.role !== "admin") {
      throw new Error("Admin access required");
    }

    const accessRecords = await ctx.db
      .query("tourAccess")
      .withIndex("by_tour", (q) => q.eq("tourId", args.tourId))
      .collect();

    const usersWithAccess = await Promise.all(
      accessRecords.map(async (access) => {
        const userProfile = await ctx.db
          .query("profiles")
          .withIndex("by_user_id", (q) => q.eq("userId", access.userId))
          .unique();
        return userProfile;
      })
    );

    return usersWithAccess.filter(Boolean);
  },
});
