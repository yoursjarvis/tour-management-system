import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const applicationTables = {
  // Users table with role management
  profiles: defineTable({
    userId: v.id("users"),
    name: v.optional(v.string()),
    username: v.string(),
    phone: v.optional(v.string()),
    role: v.union(v.literal("admin"), v.literal("user")),
    isActive: v.boolean(),
    // Soft-delete fields
    deleted: v.optional(v.boolean()),
    deletedAt: v.optional(v.number()),
  })
    .index("by_user_id", ["userId"])
    .index("by_username", ["username"])
    .index("by_phone", ["phone"]),

  // Tours table
  tours: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    startDate: v.string(),
    endDate: v.string(),
    totalBudget: v.number(),
    createdBy: v.id("users"),
    isActive: v.boolean(),
    // Soft-delete fields
    deleted: v.optional(v.boolean()),
    deletedAt: v.optional(v.number()),
  }).index("by_created_by", ["createdBy"]),

  // Tour access permissions
  tourAccess: defineTable({
    tourId: v.id("tours"),
    userId: v.id("users"),
    grantedBy: v.id("users"),
  })
    .index("by_tour", ["tourId"])
    .index("by_user", ["userId"])
    .index("by_tour_and_user", ["tourId", "userId"]),

  // People in tours
  tourPeople: defineTable({
    tourId: v.id("tours"),
    name: v.string(),
    phone: v.optional(v.string()),
    totalAmount: v.number(),
    paidAmount: v.number(),
    dueAmount: v.number(),
    createdBy: v.id("users"),
    // Optional link to existing user
    linkedUserId: v.optional(v.id("users")),
    // Soft-delete fields
    deleted: v.optional(v.boolean()),
    deletedAt: v.optional(v.number()),
  })
    .index("by_tour", ["tourId"])
    .index("by_created_by", ["createdBy"])
    .index("by_linked_user", ["linkedUserId"]),

  // Expenses
  expenses: defineTable({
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
    createdBy: v.id("users"),
    // Soft-delete fields
    deleted: v.optional(v.boolean()),
    deletedAt: v.optional(v.number()),
  })
    .index("by_tour", ["tourId"])
    .index("by_created_by", ["createdBy"]),

  // Payments
  payments: defineTable({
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
    createdBy: v.id("users"),
    // Soft-delete fields
    deleted: v.optional(v.boolean()),
    deletedAt: v.optional(v.number()),
  })
    .index("by_tour", ["tourId"])
    .index("by_person", ["personId"])
    .index("by_created_by", ["createdBy"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
