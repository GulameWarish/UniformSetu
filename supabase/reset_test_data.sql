-- UniformSetu: Reset Test Data to Zero
-- Run this in Supabase Dashboard -> SQL Editor to clear all test products, stock, orders, and audit logs.
-- Keeps your Admin profiles and uniform Categories intact!

TRUNCATE TABLE
  public.payments,
  public.order_items,
  public.orders,
  public.stock_movements,
  public.audit_logs,
  public.school_product_assignments,
  public.inventory_balances,
  public.product_images,
  public.product_variants,
  public.products,
  public.customers,
  public.schools
RESTART IDENTITY CASCADE;
