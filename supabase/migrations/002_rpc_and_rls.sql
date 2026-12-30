-- UniformSetu Migration 002: Security (RLS), Atomic RPC Functions, Storage, and Realtime

-- 1. Admin authorization helper (checks profiles table; never trusts client claims alone)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_active = TRUE
  );
$$;

-- Helper to get current admin name
CREATE OR REPLACE FUNCTION public.current_admin_name()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT full_name FROM public.profiles WHERE id = auth.uid()),
    'System Admin'
  );
$$;

-- 2. ATOMIC STOCK MOVEMENT RPC
-- Handles: OPENING_STOCK, STOCK_RECEIVED, STOCK_ISSUED, STOCK_RETURNED, DAMAGED_STOCK, STOCK_ADJUSTMENT
CREATE OR REPLACE FUNCTION public.rpc_record_stock_movement(
  p_variant_id UUID,
  p_transaction_type TEXT,
  p_quantity INTEGER,
  p_reference_number TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL,
  p_school_id UUID DEFAULT NULL,
  p_customer_id UUID DEFAULT NULL,
  p_order_id UUID DEFAULT NULL,
  p_reason TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_admin_name TEXT;
  v_existing_movement UUID;
  v_balance public.inventory_balances%ROWTYPE;
  v_variant public.product_variants%ROWTYPE;
  v_product public.products%ROWTYPE;
  v_school_name TEXT;
  v_customer_name TEXT;
  v_prev_avail INTEGER;
  v_new_avail INTEGER;
  v_new_phys INTEGER;
  v_movement_id UUID;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Only active administrators can perform stock operations';
  END IF;

  IF p_quantity IS NULL OR p_quantity = 0 THEN
    RAISE EXCEPTION 'Invalid quantity: Quantity must be non-zero';
  END IF;

  IF p_transaction_type <> 'STOCK_ADJUSTMENT' AND p_quantity < 0 THEN
    RAISE EXCEPTION 'Invalid quantity: Quantity must be positive for %', p_transaction_type;
  END IF;

  -- Idempotency check to prevent duplicate submissions
  IF p_idempotency_key IS NOT NULL AND p_idempotency_key <> '' THEN
    SELECT id INTO v_existing_movement
    FROM public.stock_movements
    WHERE idempotency_key = p_idempotency_key;

    IF v_existing_movement IS NOT NULL THEN
      RETURN jsonb_build_object(
        'status', 'duplicate_ignored',
        'movement_id', v_existing_movement,
        'message', 'Duplicate transaction prevented by idempotency key'
      );
    END IF;
  END IF;

  -- Lock variant and inventory row
  SELECT * INTO v_variant
  FROM public.product_variants
  WHERE id = p_variant_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Variant not found';
  END IF;

  SELECT * INTO v_product
  FROM public.products
  WHERE id = v_variant.product_id;

  -- Ensure inventory balance row exists, then lock FOR UPDATE
  INSERT INTO public.inventory_balances (variant_id, product_id)
  VALUES (p_variant_id, v_variant.product_id)
  ON CONFLICT (variant_id) DO NOTHING;

  SELECT * INTO v_balance
  FROM public.inventory_balances
  WHERE variant_id = p_variant_id
  FOR UPDATE;

  v_prev_avail := v_balance.available_stock;

  -- Apply transaction math
  IF p_transaction_type = 'OPENING_STOCK' THEN
    v_balance.opening_stock := v_balance.opening_stock + p_quantity;
  ELSIF p_transaction_type = 'STOCK_RECEIVED' THEN
    v_balance.received_stock := v_balance.received_stock + p_quantity;
  ELSIF p_transaction_type = 'STOCK_RETURNED' THEN
    v_balance.returned_stock := v_balance.returned_stock + p_quantity;
  ELSIF p_transaction_type = 'STOCK_ISSUED' THEN
    IF v_balance.available_stock < p_quantity THEN
      RAISE EXCEPTION 'Insufficient available stock for SKU % (Available: %, Requested: %)',
        v_variant.sku, v_balance.available_stock, p_quantity;
    END IF;
    v_balance.issued_stock := v_balance.issued_stock + p_quantity;
  ELSIF p_transaction_type = 'DAMAGED_STOCK' THEN
    IF v_balance.available_stock < p_quantity THEN
      RAISE EXCEPTION 'Insufficient available stock to mark damaged for SKU % (Available: %, Requested: %)',
        v_variant.sku, v_balance.available_stock, p_quantity;
    END IF;
    v_balance.damaged_stock := v_balance.damaged_stock + p_quantity;
  ELSIF p_transaction_type = 'STOCK_ADJUSTMENT' THEN
    IF (v_balance.available_stock + p_quantity) < 0 THEN
      RAISE EXCEPTION 'Stock adjustment would result in negative available stock for SKU %', v_variant.sku;
    END IF;
    v_balance.adjustment_stock := v_balance.adjustment_stock + p_quantity;
  ELSE
    RAISE EXCEPTION 'Unsupported transaction type: %', p_transaction_type;
  END IF;

  -- Recompute authoritative physical & available stock from ledger totals
  v_new_phys := v_balance.opening_stock
              + v_balance.received_stock
              + v_balance.returned_stock
              - v_balance.issued_stock
              - v_balance.damaged_stock
              + v_balance.adjustment_stock;

  v_new_avail := v_new_phys - v_balance.reserved_stock;

  IF v_new_phys < 0 OR v_new_avail < 0 THEN
    RAISE EXCEPTION 'Operation rejected: Resulting inventory cannot be negative';
  END IF;

  UPDATE public.inventory_balances
  SET
    opening_stock = v_balance.opening_stock,
    received_stock = v_balance.received_stock,
    returned_stock = v_balance.returned_stock,
    issued_stock = v_balance.issued_stock,
    damaged_stock = v_balance.damaged_stock,
    adjustment_stock = v_balance.adjustment_stock,
    physical_stock = v_new_phys,
    available_stock = v_new_avail,
    updated_at = NOW()
  WHERE variant_id = p_variant_id;

  -- Insert stock movement ledger entry
  INSERT INTO public.stock_movements (
    product_id, variant_id, transaction_type, quantity,
    previous_quantity, new_quantity, reference_number, idempotency_key,
    school_id, customer_id, order_id, reason, notes, admin_user_id
  ) VALUES (
    v_variant.product_id, p_variant_id, p_transaction_type, p_quantity,
    v_prev_avail, v_new_avail, p_reference_number, NULLIF(p_idempotency_key, ''),
    p_school_id, p_customer_id, p_order_id, p_reason, p_notes, v_admin_id
  )
  RETURNING id INTO v_movement_id;

  -- Resolve school/customer label for audit log
  IF p_school_id IS NOT NULL THEN
    SELECT school_name INTO v_school_name FROM public.schools WHERE id = p_school_id;
  END IF;
  IF p_customer_id IS NOT NULL THEN
    SELECT customer_name INTO v_customer_name FROM public.customers WHERE id = p_customer_id;
  END IF;

  v_admin_name := public.current_admin_name();

  -- Append permanent audit log
  INSERT INTO public.audit_logs (
    transaction_id, admin_user_id, admin_name, action_type, entity_type, entity_id,
    product_name, sku, size, color, previous_quantity, quantity_changed, new_quantity,
    school_or_customer, school_id, reason, notes
  ) VALUES (
    v_movement_id, v_admin_id, v_admin_name, p_transaction_type, 'inventory', p_variant_id,
    v_product.name, v_variant.sku, v_variant.size, v_variant.color, v_prev_avail, p_quantity, v_new_avail,
    COALESCE(v_school_name, v_customer_name, 'Central Warehouse'), p_school_id, p_reason, p_notes
  );

  RETURN jsonb_build_object(
    'status', 'success',
    'movement_id', v_movement_id,
    'previous_available', v_prev_avail,
    'new_available', v_new_avail,
    'physical_stock', v_new_phys
  );
END;
$$;

-- 3. ATOMIC PRODUCT + VARIANTS + OPENING STOCK CREATION RPC
CREATE OR REPLACE FUNCTION public.rpc_create_product_with_variants(
  p_product JSONB,
  p_variants JSONB,
  p_images JSONB DEFAULT '[]'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_admin_name TEXT := public.current_admin_name();
  v_product_id UUID;
  v_var JSONB;
  v_img JSONB;
  v_variant_id UUID;
  v_opening INTEGER;
  v_slug TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Only active administrators can create products';
  END IF;

  v_slug := COALESCE(NULLIF(p_product->>'slug', ''), lower(regexp_replace(p_product->>'name', '[^a-zA-Z0-9]+', '-', 'g')) || '-' || substr(gen_random_uuid()::text, 1, 6));

  INSERT INTO public.products (
    name, slug, product_code, sku, category_id, description, product_type,
    brand, fabric, gst_percentage, status, is_featured, is_public, created_by
  ) VALUES (
    p_product->>'name',
    v_slug,
    p_product->>'product_code',
    NULLIF(p_product->>'sku', ''),
    NULLIF(p_product->>'category_id', '')::UUID,
    p_product->>'description',
    COALESCE(NULLIF(p_product->>'product_type', ''), 'School Uniform'),
    COALESCE(NULLIF(p_product->>'brand', ''), 'UniformSetu'),
    p_product->>'fabric',
    COALESCE((p_product->>'gst_percentage')::NUMERIC, 5.00),
    COALESCE(NULLIF(p_product->>'status', ''), 'active'),
    COALESCE((p_product->>'is_featured')::BOOLEAN, FALSE),
    COALESCE((p_product->>'is_public')::BOOLEAN, TRUE),
    v_admin_id
  )
  RETURNING id INTO v_product_id;

  -- Insert product images
  FOR v_img IN SELECT * FROM jsonb_array_elements(COALESCE(p_images, '[]'::jsonb))
  LOOP
    INSERT INTO public.product_images (
      product_id, image_url, storage_path, alt_text, is_primary, sort_order
    ) VALUES (
      v_product_id,
      v_img->>'image_url',
      v_img->>'storage_path',
      COALESCE(v_img->>'alt_text', p_product->>'name'),
      COALESCE((v_img->>'is_primary')::BOOLEAN, FALSE),
      COALESCE((v_img->>'sort_order')::INTEGER, 0)
    );
  END LOOP;

  -- Insert variants & record opening stock via atomic ledger
  FOR v_var IN SELECT * FROM jsonb_array_elements(p_variants)
  LOOP
    INSERT INTO public.product_variants (
      product_id, sku, size, color, fabric,
      purchase_price, selling_price, discount_price, minimum_stock_threshold, is_active
    ) VALUES (
      v_product_id,
      v_var->>'sku',
      v_var->>'size',
      v_var->>'color',
      COALESCE(NULLIF(v_var->>'fabric', ''), p_product->>'fabric'),
      COALESCE((v_var->>'purchase_price')::NUMERIC, 0),
      COALESCE((v_var->>'selling_price')::NUMERIC, 0),
      NULLIF(v_var->>'discount_price', '')::NUMERIC,
      COALESCE((v_var->>'minimum_stock_threshold')::INTEGER, 10),
      COALESCE((v_var->>'is_active')::BOOLEAN, TRUE)
    )
    RETURNING id INTO v_variant_id;

    INSERT INTO public.inventory_balances (variant_id, product_id)
    VALUES (v_variant_id, v_product_id);

    v_opening := COALESCE((v_var->>'opening_stock')::INTEGER, 0);
    IF v_opening > 0 THEN
      PERFORM public.rpc_record_stock_movement(
        p_variant_id := v_variant_id,
        p_transaction_type := 'OPENING_STOCK',
        p_quantity := v_opening,
        p_reference_number := 'INIT-' || (v_var->>'sku'),
        p_idempotency_key := 'OPENING-' || v_variant_id::TEXT,
        p_reason := 'Initial product creation opening stock',
        p_notes := 'Recorded via Product Creation'
      );
    END IF;
  END LOOP;

  INSERT INTO public.audit_logs (
    admin_user_id, admin_name, action_type, entity_type, entity_id,
    product_name, reason, notes
  ) VALUES (
    v_admin_id, v_admin_name, 'PRODUCT_CREATED', 'product', v_product_id,
    p_product->>'name', 'New product added to catalog', 'Product code: ' || (p_product->>'product_code')
  );

  RETURN v_product_id;
END;
$$;

-- 4. RESERVE STOCK FOR ORDER (Atomic, prevents duplicate reservation)
CREATE OR REPLACE FUNCTION public.rpc_reserve_order_stock(p_order_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_item RECORD;
  v_balance public.inventory_balances%ROWTYPE;
  v_admin_id UUID := auth.uid();
  v_admin_name TEXT := public.current_admin_name();
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF v_order.stock_reserved THEN
    RETURN jsonb_build_object('status', 'already_reserved');
  END IF;

  IF v_order.stock_deducted THEN
    RETURN jsonb_build_object('status', 'already_deducted');
  END IF;

  IF v_order.order_status = 'Cancelled' THEN
    RAISE EXCEPTION 'Cannot reserve stock for a cancelled order';
  END IF;

  FOR v_item IN
    SELECT oi.*, pv.sku, pv.size, pv.color, p.name AS product_name
    FROM public.order_items oi
    JOIN public.product_variants pv ON pv.id = oi.variant_id
    JOIN public.products p ON p.id = oi.product_id
    WHERE oi.order_id = p_order_id
  LOOP
    SELECT * INTO v_balance
    FROM public.inventory_balances
    WHERE variant_id = v_item.variant_id
    FOR UPDATE;

    IF v_balance.available_stock < v_item.ordered_qty THEN
      RAISE EXCEPTION 'Insufficient available stock for % (% / %): available %, needed %',
        v_item.product_name, v_item.size, v_item.color, v_balance.available_stock, v_item.ordered_qty;
    END IF;

    UPDATE public.inventory_balances
    SET
      reserved_stock = reserved_stock + v_item.ordered_qty,
      available_stock = physical_stock - (reserved_stock + v_item.ordered_qty),
      updated_at = NOW()
    WHERE variant_id = v_item.variant_id;

    INSERT INTO public.stock_movements (
      product_id, variant_id, transaction_type, quantity,
      previous_quantity, new_quantity, reference_number, idempotency_key,
      school_id, customer_id, order_id, reason, admin_user_id
    ) VALUES (
      v_item.product_id, v_item.variant_id, 'STOCK_RESERVED', v_item.ordered_qty,
      v_balance.available_stock, v_balance.available_stock - v_item.ordered_qty,
      v_order.order_number, 'RES-' || p_order_id::TEXT || '-' || v_item.variant_id::TEXT,
      v_order.school_id, v_order.customer_id, p_order_id, 'Order stock reservation', v_admin_id
    );
  END LOOP;

  UPDATE public.orders
  SET stock_reserved = TRUE, order_status = CASE WHEN order_status = 'Pending' THEN 'Confirmed' ELSE order_status END
  WHERE id = p_order_id;

  INSERT INTO public.audit_logs (
    admin_user_id, admin_name, action_type, entity_type, entity_id,
    school_id, reason, notes
  ) VALUES (
    v_admin_id, v_admin_name, 'ORDER_RESERVED', 'order', p_order_id,
    v_order.school_id, 'Reserved stock for order ' || v_order.order_number, NULL
  );

  RETURN jsonb_build_object('status', 'reserved');
END;
$$;

-- 5. DISPATCH / ISSUE ORDER STOCK EXACTLY ONCE
CREATE OR REPLACE FUNCTION public.rpc_dispatch_order(p_order_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_item RECORD;
  v_balance public.inventory_balances%ROWTYPE;
  v_admin_id UUID := auth.uid();
  v_admin_name TEXT := public.current_admin_name();
  v_prev_avail INTEGER;
  v_new_avail INTEGER;
  v_new_phys INTEGER;
  v_mov_id UUID;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF v_order.order_status = 'Cancelled' THEN
    RAISE EXCEPTION 'Cannot dispatch a cancelled order';
  END IF;

  IF v_order.stock_deducted THEN
    RETURN jsonb_build_object('status', 'already_deducted', 'message', 'Stock already issued for this order');
  END IF;

  FOR v_item IN
    SELECT oi.*, pv.sku, pv.size, pv.color, p.name AS product_name
    FROM public.order_items oi
    JOIN public.product_variants pv ON pv.id = oi.variant_id
    JOIN public.products p ON p.id = oi.product_id
    WHERE oi.order_id = p_order_id
  LOOP
    SELECT * INTO v_balance
    FROM public.inventory_balances
    WHERE variant_id = v_item.variant_id
    FOR UPDATE;

    v_prev_avail := v_balance.available_stock;

    -- If reserved, release reservation as we deduct physical stock
    IF v_order.stock_reserved THEN
      IF v_balance.reserved_stock < v_item.ordered_qty THEN
        RAISE EXCEPTION 'Reserved stock mismatch for SKU %', v_item.sku;
      END IF;
      v_balance.reserved_stock := v_balance.reserved_stock - v_item.ordered_qty;
    ELSE
      IF v_balance.available_stock < v_item.ordered_qty THEN
        RAISE EXCEPTION 'Insufficient available stock for SKU % (Available: %, Needed: %)',
          v_item.sku, v_balance.available_stock, v_item.ordered_qty;
      END IF;
    END IF;

    v_balance.issued_stock := v_balance.issued_stock + v_item.ordered_qty;
    v_new_phys := v_balance.opening_stock + v_balance.received_stock + v_balance.returned_stock
                - v_balance.issued_stock - v_balance.damaged_stock + v_balance.adjustment_stock;
    v_new_avail := v_new_phys - v_balance.reserved_stock;

    IF v_new_phys < 0 OR v_new_avail < 0 THEN
      RAISE EXCEPTION 'Negative stock prevented for SKU %', v_item.sku;
    END IF;

    UPDATE public.inventory_balances
    SET
      reserved_stock = v_balance.reserved_stock,
      issued_stock = v_balance.issued_stock,
      physical_stock = v_new_phys,
      available_stock = v_new_avail,
      updated_at = NOW()
    WHERE variant_id = v_item.variant_id;

    UPDATE public.order_items
    SET delivered_qty = v_item.ordered_qty
    WHERE id = v_item.id;

    INSERT INTO public.stock_movements (
      product_id, variant_id, transaction_type, quantity,
      previous_quantity, new_quantity, reference_number, idempotency_key,
      school_id, customer_id, order_id, reason, admin_user_id
    ) VALUES (
      v_item.product_id, v_item.variant_id, 'STOCK_ISSUED', v_item.ordered_qty,
      v_prev_avail, v_new_avail, v_order.order_number,
      'DISP-' || p_order_id::TEXT || '-' || v_item.variant_id::TEXT,
      v_order.school_id, v_order.customer_id, p_order_id,
      'Order dispatched: ' || v_order.order_number, v_admin_id
    )
    RETURNING id INTO v_mov_id;

    INSERT INTO public.audit_logs (
      transaction_id, admin_user_id, admin_name, action_type, entity_type, entity_id,
      product_name, sku, size, color, previous_quantity, quantity_changed, new_quantity,
      school_id, reason
    ) VALUES (
      v_mov_id, v_admin_id, v_admin_name, 'STOCK_ISSUED', 'order', p_order_id,
      v_item.product_name, v_item.sku, v_item.size, v_item.color,
      v_prev_avail, v_item.ordered_qty, v_new_avail,
      v_order.school_id, 'Order dispatched ' || v_order.order_number
    );
  END LOOP;

  UPDATE public.orders
  SET
    stock_reserved = FALSE,
    stock_deducted = TRUE,
    order_status = 'Dispatched',
    dispatch_status = 'Dispatched'
  WHERE id = p_order_id;

  RETURN jsonb_build_object('status', 'dispatched');
END;
$$;

-- 6. CANCEL ORDER (Prevents duplicate reversals!)
CREATE OR REPLACE FUNCTION public.rpc_cancel_order(p_order_id UUID, p_reason TEXT DEFAULT 'Order cancelled')
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_item RECORD;
  v_balance public.inventory_balances%ROWTYPE;
  v_admin_id UUID := auth.uid();
  v_admin_name TEXT := public.current_admin_name();
  v_prev_avail INTEGER;
  v_new_avail INTEGER;
  v_new_phys INTEGER;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  -- Prevent duplicate cancellations/reversals
  IF v_order.order_status = 'Cancelled' THEN
    RETURN jsonb_build_object('status', 'already_cancelled', 'message', 'Order is already cancelled; no duplicate reversal created');
  END IF;

  FOR v_item IN
    SELECT oi.*, pv.sku, pv.size, pv.color, p.name AS product_name
    FROM public.order_items oi
    JOIN public.product_variants pv ON pv.id = oi.variant_id
    JOIN public.products p ON p.id = oi.product_id
    WHERE oi.order_id = p_order_id
  LOOP
    SELECT * INTO v_balance
    FROM public.inventory_balances
    WHERE variant_id = v_item.variant_id
    FOR UPDATE;

    v_prev_avail := v_balance.available_stock;

    IF v_order.stock_deducted THEN
      -- Reverse previously issued stock via STOCK_RETURNED
      v_balance.returned_stock := v_balance.returned_stock + v_item.ordered_qty;
      v_new_phys := v_balance.opening_stock + v_balance.received_stock + v_balance.returned_stock
                  - v_balance.issued_stock - v_balance.damaged_stock + v_balance.adjustment_stock;
      v_new_avail := v_new_phys - v_balance.reserved_stock;

      UPDATE public.inventory_balances
      SET
        returned_stock = v_balance.returned_stock,
        physical_stock = v_new_phys,
        available_stock = v_new_avail,
        updated_at = NOW()
      WHERE variant_id = v_item.variant_id;

      INSERT INTO public.stock_movements (
        product_id, variant_id, transaction_type, quantity,
        previous_quantity, new_quantity, reference_number, idempotency_key,
        school_id, customer_id, order_id, reason, admin_user_id
      ) VALUES (
        v_item.product_id, v_item.variant_id, 'STOCK_RETURNED', v_item.ordered_qty,
        v_prev_avail, v_new_avail, v_order.order_number,
        'CANCEL-RET-' || p_order_id::TEXT || '-' || v_item.variant_id::TEXT,
        v_order.school_id, v_order.customer_id, p_order_id, p_reason, v_admin_id
      );
    ELSIF v_order.stock_reserved THEN
      -- Release reservation
      v_balance.reserved_stock := GREATEST(0, v_balance.reserved_stock - v_item.ordered_qty);
      v_new_avail := v_balance.physical_stock - v_balance.reserved_stock;

      UPDATE public.inventory_balances
      SET
        reserved_stock = v_balance.reserved_stock,
        available_stock = v_new_avail,
        updated_at = NOW()
      WHERE variant_id = v_item.variant_id;

      INSERT INTO public.stock_movements (
        product_id, variant_id, transaction_type, quantity,
        previous_quantity, new_quantity, reference_number, idempotency_key,
        school_id, customer_id, order_id, reason, admin_user_id
      ) VALUES (
        v_item.product_id, v_item.variant_id, 'STOCK_RELEASED', v_item.ordered_qty,
        v_prev_avail, v_new_avail, v_order.order_number,
        'CANCEL-REL-' || p_order_id::TEXT || '-' || v_item.variant_id::TEXT,
        v_order.school_id, v_order.customer_id, p_order_id, p_reason, v_admin_id
      );
    END IF;
  END LOOP;

  UPDATE public.orders
  SET
    order_status = 'Cancelled',
    stock_reserved = FALSE,
    stock_deducted = FALSE
  WHERE id = p_order_id;

  INSERT INTO public.audit_logs (
    admin_user_id, admin_name, action_type, entity_type, entity_id,
    school_id, reason, notes
  ) VALUES (
    v_admin_id, v_admin_name, 'ORDER_CANCELLED', 'order', p_order_id,
    v_order.school_id, p_reason, 'Order ' || v_order.order_number || ' cancelled'
  );

  RETURN jsonb_build_object('status', 'cancelled');
END;
$$;

-- 7. ENABLE ROW LEVEL SECURITY ON ALL SENSITIVE TABLES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_product_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can view own profile; admins can manage all
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "profiles_admin_all" ON public.profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Categories: Public can read active categories; admins manage all
CREATE POLICY "categories_public_read" ON public.categories
  FOR SELECT USING (is_active = TRUE OR public.is_admin());
CREATE POLICY "categories_admin_write" ON public.categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Products: Public can read active & public products; admins manage all
CREATE POLICY "products_public_read" ON public.products
  FOR SELECT USING ((status = 'active' AND is_public = TRUE) OR public.is_admin());
CREATE POLICY "products_admin_write" ON public.products
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Product Images: Public can read images of active public products; admins manage all
CREATE POLICY "product_images_public_read" ON public.product_images
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND ((p.status = 'active' AND p.is_public = TRUE) OR public.is_admin())
    )
  );
CREATE POLICY "product_images_admin_write" ON public.product_images
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Product Variants: Only admins can read product_variants directly (protects purchase_price);
-- Public storefront reads from public_catalog_variants view
GRANT SELECT ON public.public_catalog_variants TO anon, authenticated;
CREATE POLICY "variants_admin_all" ON public.product_variants
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Private CRM & Inventory Tables: STRICTLY ADMIN ONLY
CREATE POLICY "schools_admin_all" ON public.schools
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "inventory_admin_select" ON public.inventory_balances
  FOR SELECT USING (public.is_admin());

CREATE POLICY "spa_admin_all" ON public.school_product_assignments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "customers_admin_all" ON public.customers
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "orders_admin_all" ON public.orders
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "order_items_admin_all" ON public.order_items
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "payments_admin_all" ON public.payments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Append-only Ledger & Audit Logs: Admin can SELECT and INSERT only (NO UPDATE, NO DELETE)
CREATE POLICY "stock_movements_admin_select" ON public.stock_movements
  FOR SELECT USING (public.is_admin());
CREATE POLICY "stock_movements_admin_insert" ON public.stock_movements
  FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "audit_logs_admin_select" ON public.audit_logs
  FOR SELECT USING (public.is_admin());
CREATE POLICY "audit_logs_admin_insert" ON public.audit_logs
  FOR INSERT WITH CHECK (public.is_admin());

-- 8. SUPABASE STORAGE BUCKET FOR PRODUCT IMAGES
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "product_images_bucket_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

CREATE POLICY "product_images_bucket_admin_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

CREATE POLICY "product_images_bucket_admin_update" ON storage.objects
  FOR UPDATE USING (bucket_id = 'product-images' AND public.is_admin());

CREATE POLICY "product_images_bucket_admin_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'product-images' AND public.is_admin());

-- 9. ENABLE REALTIME PUBLICATION
ALTER PUBLICATION supabase_realtime ADD TABLE
  public.inventory_balances,
  public.stock_movements,
  public.orders,
  public.products,
  public.product_variants,
  public.audit_logs;
