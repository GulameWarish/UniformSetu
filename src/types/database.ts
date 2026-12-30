export type UserRole = 'admin' | 'staff';

export type ProductStatus = 'active' | 'inactive' | 'archived';

export type StockTransactionType =
  | 'OPENING_STOCK'
  | 'STOCK_RECEIVED'
  | 'STOCK_ISSUED'
  | 'STOCK_RETURNED'
  | 'DAMAGED_STOCK'
  | 'STOCK_ADJUSTMENT'
  | 'STOCK_RESERVED'
  | 'STOCK_RELEASED';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Ready'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled';

export type PaymentStatus = 'Unpaid' | 'Partial' | 'Paid' | 'Refunded';

export type DispatchStatus = 'Not Dispatched' | 'Packed' | 'Dispatched' | 'Delivered' | 'Returned';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface School {
  id: string;
  school_name: string;
  school_code: string;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  contact_person: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  storage_path: string | null;
  alt_text: string | null;
  is_primary: boolean;
  sort_order: number;
  created_at: string;
}

export interface InventoryBalance {
  id: string;
  variant_id: string;
  product_id: string;
  opening_stock: number;
  received_stock: number;
  returned_stock: number;
  issued_stock: number;
  damaged_stock: number;
  adjustment_stock: number;
  reserved_stock: number;
  physical_stock: number;
  available_stock: number;
  updated_at: string;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string;
  size: string;
  color: string;
  fabric: string | null;
  purchase_price: number;
  selling_price: number;
  discount_price: number | null;
  minimum_stock_threshold: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  inventory_balances?: InventoryBalance | InventoryBalance[];
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  product_code: string;
  sku: string | null;
  category_id: string | null;
  description: string | null;
  product_type: string;
  brand: string;
  fabric: string | null;
  gst_percentage: number;
  status: ProductStatus;
  is_featured: boolean;
  is_public: boolean;
  created_at: string;
  updated_at: string;
  categories?: Category | null;
  product_images?: ProductImage[];
  product_variants?: ProductVariant[];
}

export interface PublicCatalogVariant {
  id: string;
  product_id: string;
  sku: string;
  size: string;
  color: string;
  fabric: string | null;
  selling_price: number;
  discount_price: number | null;
  is_active: boolean;
}

export interface PublicProduct {
  id: string;
  name: string;
  slug: string;
  product_code: string;
  category_id: string | null;
  description: string | null;
  product_type: string;
  brand: string;
  fabric: string | null;
  is_featured: boolean;
  categories?: { id: string; name: string; slug: string } | null;
  product_images?: ProductImage[];
  public_catalog_variants?: PublicCatalogVariant[];
}

export interface SchoolProductAssignment {
  id: string;
  school_id: string;
  product_id: string;
  school_price: number | null;
  available_sizes: string[];
  minimum_stock: number;
  notes: string | null;
  is_active: boolean;
  schools?: School;
  products?: Product;
}

export interface Customer {
  id: string;
  customer_name: string;
  phone: string;
  email: string | null;
  address: string | null;
  school_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  schools?: School | null;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  variant_id: string;
  ordered_qty: number;
  delivered_qty: number;
  unit_price: number;
  discount: number;
  total_price: number;
  products?: { name: string; product_code: string };
  product_variants?: { sku: string; size: string; color: string };
}

export interface Order {
  id: string;
  order_number: string;
  customer_id: string | null;
  school_id: string | null;
  order_status: OrderStatus;
  payment_status: PaymentStatus;
  dispatch_status: DispatchStatus;
  subtotal: number;
  discount: number;
  total_amount: number;
  stock_reserved: boolean;
  stock_deducted: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
  customers?: Customer | null;
  schools?: School | null;
  order_items?: OrderItem[];
}

export interface StockMovement {
  id: string;
  product_id: string;
  variant_id: string;
  transaction_type: StockTransactionType;
  quantity: number;
  previous_quantity: number;
  new_quantity: number;
  reference_number: string | null;
  idempotency_key: string | null;
  school_id: string | null;
  customer_id: string | null;
  order_id: string | null;
  reason: string | null;
  notes: string | null;
  admin_user_id: string | null;
  created_at: string;
  products?: { name: string; product_code: string };
  product_variants?: { sku: string; size: string; color: string };
  schools?: { school_name: string } | null;
  profiles?: { full_name: string } | null;
}

export interface AuditLog {
  id: string;
  transaction_id: string | null;
  admin_user_id: string | null;
  admin_name: string;
  action_type: string;
  entity_type: string;
  entity_id: string | null;
  product_name: string | null;
  sku: string | null;
  size: string | null;
  color: string | null;
  previous_quantity: number | null;
  quantity_changed: number | null;
  new_quantity: number | null;
  school_or_customer: string | null;
  school_id: string | null;
  reason: string | null;
  notes: string | null;
  created_at: string;
}
