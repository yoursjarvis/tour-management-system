import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const createTour = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    startDate: v.string(),
    endDate: v.string(),
    totalBudget: v.number(),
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

    const tourId = await ctx.db.insert("tours", {
      ...args,
      createdBy: userId,
      isActive: true,
    });

    // Grant access to the creator
    await ctx.db.insert("tourAccess", {
      tourId,
      userId,
      grantedBy: userId,
    });

    return tourId;
  },
});

export const deleteTour = mutation({
  args: { tourId: v.id("tours") },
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

    const tour = await ctx.db.get(args.tourId);
    if (!tour) throw new Error("Tour not found");

    // Soft-delete the tour
    await ctx.db.patch(args.tourId, {
      isActive: false,
      deleted: true,
      deletedAt: Date.now(),
    });

    // Soft-delete related records
    const people = await ctx.db
      .query("tourPeople")
      .withIndex("by_tour", (q) => q.eq("tourId", args.tourId))
      .collect();

    for (const p of people) {
      await ctx.db.patch(p._id, { deleted: true, deletedAt: Date.now() });
    }

    const expenses = await ctx.db
      .query("expenses")
      .withIndex("by_tour", (q) => q.eq("tourId", args.tourId))
      .collect();

    for (const e of expenses) {
      await ctx.db.patch(e._id, { deleted: true, deletedAt: Date.now() });
    }

    const payments = await ctx.db
      .query("payments")
      .withIndex("by_tour", (q) => q.eq("tourId", args.tourId))
      .collect();

    for (const pay of payments) {
      await ctx.db.patch(pay._id, { deleted: true, deletedAt: Date.now() });
    }

    // Remove tour access entries (hard delete)
    const accesses = await ctx.db
      .query("tourAccess")
      .withIndex("by_tour", (q) => q.eq("tourId", args.tourId))
      .collect();

    for (const a of accesses) {
      await ctx.db.delete(a._id);
    }
  },
});

export const getAllTours = query({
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

    if (!profile) {
      throw new Error("Profile not found");
    }

    // If admin, return all non-deleted active tours
    if (profile.role === "admin") {
      const all = await ctx.db
        .query("tours")
        .filter((q) => q.eq(q.field("isActive"), true))
        .collect();
      return all.filter((t) => !t.deleted);
    }

    // If regular user, return only tours they have access to
    const userAccess = await ctx.db
      .query("tourAccess")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const accessibleTourIds = userAccess.map((access) => access.tourId);

    if (accessibleTourIds.length === 0) {
      return [];
    }

    const tours = await ctx.db.query("tours").collect();
    return tours.filter(
      (tour) =>
        tour.isActive && !tour.deleted && accessibleTourIds.includes(tour._id)
    );
  },
});

export const getTourById = query({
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

    const tour = await ctx.db.get(args.tourId);
    if (!tour) {
      return null;
    }

    // If tour was deleted, treat as not found
    if (tour.deleted) return null;

    // Check access permissions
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

    return tour;
  },
});

export const getTourStats = query({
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

    // Check access permissions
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

    const tour = await ctx.db.get(args.tourId);
    if (!tour) {
      throw new Error("Tour not found");
    }

    const peopleAll = await ctx.db
      .query("tourPeople")
      .withIndex("by_tour", (q) => q.eq("tourId", args.tourId))
      .collect();

    const expensesAll = await ctx.db
      .query("expenses")
      .withIndex("by_tour", (q) => q.eq("tourId", args.tourId))
      .collect();

    const paymentsAll = await ctx.db
      .query("payments")
      .withIndex("by_tour", (q) => q.eq("tourId", args.tourId))
      .collect();

    const people = peopleAll.filter((p) => !p.deleted);
    const expenses = expensesAll.filter((e) => !e.deleted);
    const payments = paymentsAll.filter((p) => !p.deleted);

    const totalExpected = people.reduce(
      (sum, person) => sum + person.totalAmount,
      0
    );
    const totalCollected = people.reduce(
      (sum, person) => sum + person.paidAmount,
      0
    );
    const totalDue = people.reduce((sum, person) => sum + person.dueAmount, 0);
    const totalExpenses = expenses.reduce(
      (sum, expense) => sum + expense.amount,
      0
    );

    return {
      tour,
      totalPeople: people.length,
      totalExpected,
      totalCollected,
      totalDue,
      totalExpenses,
      netAmount: totalCollected - totalExpenses,
      people,
      expenses,
      payments,
    };
  },
});
