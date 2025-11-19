import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const addExpense = mutation({
  args: {
    tourId: v.id("tours"),
    description: v.string(),
    amount: v.number(),
    category: v.string(),
    paymentMethod: v.union(
      v.literal("cash"),
      v.literal("upi"),
      v.literal("card"),
      v.literal("bank_transfer")
    ),
    date: v.string(),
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

    return await ctx.db.insert("expenses", {
      ...args,
      createdBy: userId,
      deleted: false,
      deletedAt: undefined,
    });
  },
});

export const getTourExpenses = query({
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

    const expensesAll = await ctx.db
      .query("expenses")
      .withIndex("by_tour", (q) => q.eq("tourId", args.tourId))
      .order("desc")
      .collect();

    return expensesAll.filter((e) => !e.deleted);
  },
});

export const deleteExpense = mutation({
  args: { expenseId: v.id("expenses") },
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

    const expense = await ctx.db.get(args.expenseId);
    if (!expense) throw new Error("Expense not found");

    await ctx.db.patch(args.expenseId, {
      deleted: true,
      deletedAt: Date.now(),
    });
  },
});
