import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const addPayment = mutation({
  args: {
    tourId: v.id("tours"),
    personId: v.id("tourPeople"),
    amount: v.number(),
    paymentMethod: v.union(
      v.literal("cash"),
      v.literal("upi"),
      v.literal("card"),
      v.literal("bank_transfer")
    ),
    purpose: v.string(),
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

    // Add payment record
    const paymentId = await ctx.db.insert("payments", {
      ...args,
      createdBy: userId,
      deleted: false,
      deletedAt: undefined,
    });

    // Update person's paid amount
    const person = await ctx.db.get(args.personId);
    if (person && !person.deleted) {
      const newPaidAmount = person.paidAmount + args.amount;
      const newDueAmount = Math.max(0, person.totalAmount - newPaidAmount);

      await ctx.db.patch(args.personId, {
        paidAmount: newPaidAmount,
        dueAmount: newDueAmount,
      });
    }

    return paymentId;
  },
});

export const getTourPayments = query({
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

    const paymentsAll = await ctx.db
      .query("payments")
      .withIndex("by_tour", (q) => q.eq("tourId", args.tourId))
      .order("desc")
      .collect();

    const payments = paymentsAll.filter((p) => !p.deleted);

    // Get person details for each payment
    const paymentsWithPeople = await Promise.all(
      payments.map(async (payment) => {
        const person = await ctx.db.get(payment.personId);
        return {
          ...payment,
          personName:
            person && !person.deleted ? person.name || "Unknown" : "Unknown",
        };
      })
    );

    return paymentsWithPeople;
  },
});

export const deletePayment = mutation({
  args: { paymentId: v.id("payments") },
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

    const payment = await ctx.db.get(args.paymentId);
    if (!payment) throw new Error("Payment not found");

    if (payment.deleted) return; // already deleted

    // Reverse payment effect on person
    const person = await ctx.db.get(payment.personId);
    if (person && !person.deleted) {
      const newPaid = Math.max(0, person.paidAmount - payment.amount);
      const newDue = Math.max(0, person.totalAmount - newPaid);
      await ctx.db.patch(payment.personId, {
        paidAmount: newPaid,
        dueAmount: newDue,
      });
    }

    await ctx.db.patch(args.paymentId, {
      deleted: true,
      deletedAt: Date.now(),
    });
  },
});
