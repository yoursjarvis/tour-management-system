import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const addPerson = mutation({
  args: {
    tourId: v.id("tours"),
    name: v.string(),
    phone: v.optional(v.string()),
    totalAmount: v.number(),
    linkedUserId: v.optional(v.id("users")),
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

    // If linking to existing user, get their details
    let personName = args.name;
    let personPhone = args.phone;

    if (args.linkedUserId) {
      const linkedProfile = await ctx.db
        .query("profiles")
        .withIndex("by_user_id", (q) => q.eq("userId", args.linkedUserId!))
        .unique();

      if (linkedProfile) {
        personName = linkedProfile.name || linkedProfile.username;
        personPhone = linkedProfile.phone;
      }
    }

    return await ctx.db.insert("tourPeople", {
      tourId: args.tourId,
      name: personName,
      phone: personPhone,
      totalAmount: args.totalAmount,
      paidAmount: 0,
      dueAmount: args.totalAmount,
      createdBy: userId,
      linkedUserId: args.linkedUserId,
      deleted: false,
      deletedAt: undefined,
    });
  },
});

export const updatePersonPayment = mutation({
  args: {
    personId: v.id("tourPeople"),
    paidAmount: v.number(),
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

    const person = await ctx.db.get(args.personId);
    if (!person) {
      throw new Error("Person not found");
    }

    if (person.deleted) {
      throw new Error("Person has been deleted");
    }

    const dueAmount = person.totalAmount - args.paidAmount;

    await ctx.db.patch(args.personId, {
      paidAmount: args.paidAmount,
      dueAmount: Math.max(0, dueAmount),
    });
  },
});

export const getTourPeople = query({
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

    if (!profile) {
      throw new Error("Profile not found");
    }

    // Check access permissions for non-admin users
    if (profile.role !== "admin") {
      const hasAccess = await ctx.db
        .query("tourAccess")
        .withIndex("by_tour_and_user", (q) =>
          q.eq("tourId", args.tourId).eq("userId", userId)
        )
        .unique();

      if (!hasAccess) {
        throw new Error("Access denied to this tour");
      }
    }

    const peopleAll = await ctx.db
      .query("tourPeople")
      .withIndex("by_tour", (q) => q.eq("tourId", args.tourId))
      .collect();

    return peopleAll.filter((p) => !p.deleted);
  },
});

export const deletePerson = mutation({
  args: { personId: v.id("tourPeople") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (!profile || profile.role !== "admin") {
      throw new Error("Admin access required");
    }

    const person = await ctx.db.get(args.personId);
    if (!person) throw new Error("Person not found");

    await ctx.db.patch(args.personId, { deleted: true, deletedAt: Date.now() });
  },
});
