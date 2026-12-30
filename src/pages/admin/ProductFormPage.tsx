import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Upload, Star, Loader2, Save } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { compressImageFile, formatCurrency, generateVariantSku } from '../../lib/utils';
import { useToast } from '../../context/ToastContext';
import type { Category } from '../../types/database';

const PRESET_SIZES = ['22', '24', '26', '28', '30', '32', '34', '36', '38', '40'];
const PRESET_COLORS = ['Pink', 'White', 'Navy Blue', 'Black', 'Red', 'Yellow', 'Maroon', 'Green'];

interface VariantRow {
  id?: string;
  size: string;
  color: string;
  fabric: string;
  sku: string;
  purchase_price: number;
  selling_price: number;
  discount_price: string;
  opening_stock: number;
  minimum_stock_threshold: number;
}

interface ImageItem {
  id?: string;
  image_url: string;
  storage_path?: string;
  is_primary: boolean;
}

export function ProductFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [name, setName] = useState('');
  const [productCode, setProductCode] = useState('');
  const [sku, setSku] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [productType, setProductType] = useState('School Uniform');
  const [brand, setBrand] = useState('UniformSetu');
  const [fabric, setFabric] = useState('');
  const [gstPercentage, setGstPercentage] = useState(5);
  const [status, setStatus] = useState<'active' | 'inactive' | 'archived'>('active');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublic, setIsPublic] = useState(true);

  const [images, setImages] = useState<ImageItem[]>([]);
  const [variants, setVariants] = useState<VariantRow[]>([
    {
      size: '28',
      color: 'Navy Blue',
      fabric: '',
      sku: '',
      purchase_price: 180,
      selling_price: 250,
      discount_price: '',
      opening_stock: 0,
      minimum_stock_threshold: 10,
    },
  ]);

  useEffect(() => {
    supabase
      .from('categories')
      .select('*')
      .eq('is_active', true)
      .order('sort_order')
      .then(({ data }) => setCategories((data ?? []) as Category[]));

    if (isEdit && id) {
      supabase
        .from('products')
        .select('*, product_images(*), product_variants(*)')
        .eq('id', id)
        .single()
        .then(({ data, error }) => {
          if (error || !data) {
            showToast('Failed to load product', 'error');
            navigate('/admin/products');
            return;
          }
          setName(data.name);
          setProductCode(data.product_code);
          setSku(data.sku || '');
          setCategoryId(data.category_id || '');
          setDescription(data.description || '');
          setProductType(data.product_type || 'School Uniform');
          setBrand(data.brand || 'UniformSetu');
          setFabric(data.fabric || '');
          setGstPercentage(Number(data.gst_percentage ?? 5));
          setStatus(data.status);
          setIsFeatured(data.is_featured);
          setIsPublic(data.is_public);
          setImages(
            (data.product_images ?? []).map((img: any) => ({
              id: img.id,
              image_url: img.image_url,
              storage_path: img.storage_path,
              is_primary: img.is_primary,
            }))
          );
          setVariants(
            (data.product_variants ?? []).map((v: any) => ({
              id: v.id,
              size: v.size,
              color: v.color,
              fabric: v.fabric || '',
              sku: v.sku,
              purchase_price: Number(v.purchase_price),
              selling_price: Number(v.selling_price),
              discount_price: v.discount_price ? String(v.discount_price) : '',
              opening_stock: 0,
              minimum_stock_threshold: Number(v.minimum_stock_threshold),
            }))
          );
          setLoading(false);
        });
    }
  }, [id, isEdit, navigate, showToast]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploading(true);

    const uploaded: ImageItem[] = [];
    for (const rawFile of files) {
      const compressed = await compressImageFile(rawFile);
      const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${compressed.name}`;
      const { error } = await supabase.storage.from('product-images').upload(path, compressed);
      if (error) {
        showToast(`Upload failed: ${error.message}`, 'error');
        continue;
      }
      const { data: urlData } = supabase.storage.from('product-images').getPublicUrl(path);
      uploaded.push({
        image_url: urlData.publicUrl,
        storage_path: path,
        is_primary: images.length === 0 && uploaded.length === 0,
      });
    }

    setImages((prev) => [...prev, ...uploaded]);
    setUploading(false);
    e.target.value = '';
  };

  const addVariant = () => {
    const nextSize = PRESET_SIZES[variants.length % PRESET_SIZES.length];
    const color = variants[0]?.color || 'Navy Blue';
    setVariants((prev) => [
      ...prev,
      {
        size: nextSize,
        color,
        fabric,
        sku: generateVariantSku(productCode || name, color, nextSize),
        purchase_price: variants[0]?.purchase_price ?? 0,
        selling_price: variants[0]?.selling_price ?? 0,
        discount_price: '',
        opening_stock: 0,
        minimum_stock_threshold: 10,
      },
    ]);
  };

  const updateVariant = (idx: number, field: keyof VariantRow, val: string | number) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== idx) return v;
        const updated = { ...v, [field]: val };
        if ((field === 'size' || field === 'color') && !v.id) {
          updated.sku = generateVariantSku(productCode || name, updated.color, updated.size);
        }
        return updated;
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!variants.length) {
      showToast('Please add at least one product variant', 'error');
      return;
    }
    setSaving(true);

    if (!isEdit) {
      const { error } = await supabase.rpc('rpc_create_product_with_variants', {
        p_product: {
          name: name.trim(),
          product_code: productCode.trim(),
          sku: sku.trim() || null,
          category_id: categoryId || null,
          description: description.trim() || null,
          product_type: productType,
          brand,
          fabric: fabric.trim() || null,
          gst_percentage: gstPercentage,
          status,
          is_featured: isFeatured,
          is_public: isPublic,
        },
        p_variants: variants.map((v) => ({
          ...v,
          sku: v.sku.trim() || generateVariantSku(productCode, v.color, v.size),
          discount_price: v.discount_price ? Number(v.discount_price) : null,
        })),
        p_images: images.map((img, idx) => ({
          image_url: img.image_url,
          storage_path: img.storage_path || null,
          is_primary: img.is_primary,
          sort_order: idx,
        })),
      });

      setSaving(false);
      if (error) {
        showToast(error.message, 'error');
        return;
      }
      showToast('Product created with variants & opening stock!', 'success');
      navigate('/admin/products');
      return;
    }

    // Safe Edit: Updates product metadata & variants WITHOUT resetting existing inventory_balances
    const { error: prodErr } = await supabase
      .from('products')
      .update({
        name: name.trim(),
        product_code: productCode.trim(),
        sku: sku.trim() || null,
        category_id: categoryId || null,
        description: description.trim() || null,
        product_type: productType,
        brand,
        fabric: fabric.trim() || null,
        gst_percentage: gstPercentage,
        status,
        is_featured: isFeatured,
        is_public: isPublic,
      })
      .eq('id', id!);

    if (prodErr) {
      setSaving(false);
      showToast(prodErr.message, 'error');
      return;
    }

    // Sync images
    await supabase.from('product_images').delete().eq('product_id', id!);
    if (images.length > 0) {
      await supabase.from('product_images').insert(
        images.map((img, idx) => ({
          product_id: id!,
          image_url: img.image_url,
          storage_path: img.storage_path || null,
          is_primary: img.is_primary,
          sort_order: idx,
        }))
      );
    }

    // Update existing variants or insert new ones
    for (const v of variants) {
      if (v.id) {
        await supabase
          .from('product_variants')
          .update({
            size: v.size,
            color: v.color,
            fabric: v.fabric || null,
            sku: v.sku,
            purchase_price: v.purchase_price,
            selling_price: v.selling_price,
            discount_price: v.discount_price ? Number(v.discount_price) : null,
            minimum_stock_threshold: v.minimum_stock_threshold,
          })
          .eq('id', v.id);
      } else {
        const { data: newVar } = await supabase
          .from('product_variants')
          .insert({
            product_id: id!,
            sku: v.sku || generateVariantSku(productCode, v.color, v.size),
            size: v.size,
            color: v.color,
            fabric: v.fabric || null,
            purchase_price: v.purchase_price,
            selling_price: v.selling_price,
            discount_price: v.discount_price ? Number(v.discount_price) : null,
            minimum_stock_threshold: v.minimum_stock_threshold,
          })
          .select()
          .single();

        if (newVar && v.opening_stock > 0) {
          await supabase.rpc('rpc_record_stock_movement', {
            p_variant_id: newVar.id,
            p_transaction_type: 'OPENING_STOCK',
            p_quantity: v.opening_stock,
            p_reference_number: `INIT-${newVar.sku}`,
            p_idempotency_key: `OPENING-${newVar.id}`,
            p_reason: 'Opening stock for newly added variant',
          });
        }
      }
    }

    setSaving(false);
    showToast('Product updated safely (existing inventory preserved)', 'success');
    navigate('/admin/products');
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Loading product form...</div>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/admin/products" className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-[#0F2A4A]">
              {isEdit ? 'Edit Product' : 'Add New Product'}
            </h1>
            <p className="text-xs text-slate-500">
              {isEdit
                ? 'Editing product details preserves all existing inventory balances.'
                : 'Create product, variants, images, and atomic opening stock.'}
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F2A4A] text-white text-sm font-semibold hover:bg-[#163a66] disabled:opacity-60 cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Product'}
        </button>
      </div>

      {/* Basic Info */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-sm font-bold text-[#0F2A4A] uppercase tracking-wider">Basic Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Product Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Pink School Polo T-Shirt"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Product Code *</label>
            <input
              required
              value={productCode}
              onChange={(e) => setProductCode(e.target.value.toUpperCase())}
              placeholder="PT-PNK-01"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Product Type</label>
            <input
              value={productType}
              onChange={(e) => setProductType(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Brand</label>
            <input
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Fabric</label>
            <input
              value={fabric}
              onChange={(e) => setFabric(e.target.value)}
              placeholder="100% Combed Cotton / Poly-Viscose"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">GST %</label>
            <input
              type="number"
              min={0}
              max={28}
              step="0.5"
              value={gstPercentage}
              onChange={(e) => setGstPercentage(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div className="flex items-center gap-6 pt-5">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="rounded"
              />
              Featured Product
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="rounded"
              />
              Visible on Website
            </label>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detailed uniform specifications, stitching quality, care instructions..."
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Images */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#0F2A4A] uppercase tracking-wider">Product Images</h2>
            <p className="text-xs text-slate-500">Compressed automatically before uploading to Supabase Storage.</p>
          </div>
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 cursor-pointer">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {uploading ? 'Uploading...' : 'Upload Images'}
            <input type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={handleImageUpload} className="hidden" />
          </label>
        </div>

        {images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
            {images.map((img, idx) => (
              <div key={idx} className="relative group rounded-xl border border-slate-200 overflow-hidden aspect-square bg-slate-50">
                <img src={img.image_url} alt="Product" className="w-full h-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 bg-slate-950/60 p-1.5 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() =>
                      setImages((prev) => prev.map((im, i) => ({ ...im, is_primary: i === idx })))
                    }
                    className={`text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 cursor-pointer ${
                      img.is_primary ? 'bg-amber-400 text-slate-950' : 'text-white'
                    }`}
                  >
                    <Star className="w-3 h-3" /> {img.is_primary ? 'Primary' : 'Set'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-red-300 hover:text-red-100 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Variants */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#0F2A4A] uppercase tracking-wider">
              Size & Color Variants
            </h2>
            <p className="text-xs text-slate-500">
              Each variant maintains its own SKU, pricing, and centralized warehouse inventory balance.
            </p>
          </div>
          <button
            type="button"
            onClick={addVariant}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-600 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Variant
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left min-w-[850px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
              <tr>
                <th className="px-2 py-2.5">Size</th>
                <th className="px-2 py-2.5">Color</th>
                <th className="px-2 py-2.5">SKU</th>
                <th className="px-2 py-2.5">Purchase ₹</th>
                <th className="px-2 py-2.5">Selling ₹</th>
                <th className="px-2 py-2.5">Profit</th>
                <th className="px-2 py-2.5">Min Alert</th>
                <th className="px-2 py-2.5">Opening Stock</th>
                <th className="px-2 py-2.5"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {variants.map((v, idx) => {
                const profit = (v.selling_price || 0) - (v.purchase_price || 0);
                return (
                  <tr key={idx}>
                    <td className="px-2 py-2">
                      <input
                        list="preset-sizes"
                        required
                        value={v.size}
                        onChange={(e) => updateVariant(idx, 'size', e.target.value)}
                        className="w-20 rounded-lg border border-slate-300 px-2 py-1.5"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        list="preset-colors"
                        required
                        value={v.color}
                        onChange={(e) => updateVariant(idx, 'color', e.target.value)}
                        className="w-28 rounded-lg border border-slate-300 px-2 py-1.5"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        required
                        value={v.sku}
                        onChange={(e) => updateVariant(idx, 'sku', e.target.value.toUpperCase())}
                        placeholder="AUTO-SKU"
                        className="w-32 rounded-lg border border-slate-300 px-2 py-1.5 font-mono"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        value={v.purchase_price}
                        onChange={(e) => updateVariant(idx, 'purchase_price', Number(e.target.value))}
                        className="w-20 rounded-lg border border-slate-300 px-2 py-1.5"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        value={v.selling_price}
                        onChange={(e) => updateVariant(idx, 'selling_price', Number(e.target.value))}
                        className="w-20 rounded-lg border border-slate-300 px-2 py-1.5"
                      />
                    </td>
                    <td className="px-2 py-2 font-semibold text-emerald-700">
                      {formatCurrency(profit)}
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        value={v.minimum_stock_threshold}
                        onChange={(e) =>
                          updateVariant(idx, 'minimum_stock_threshold', Number(e.target.value))
                        }
                        className="w-16 rounded-lg border border-slate-300 px-2 py-1.5"
                      />
                    </td>
                    <td className="px-2 py-2">
                      {v.id ? (
                        <span className="text-[11px] text-slate-400">Use Stock Ledger</span>
                      ) : (
                        <input
                          type="number"
                          min={0}
                          value={v.opening_stock}
                          onChange={(e) => updateVariant(idx, 'opening_stock', Number(e.target.value))}
                          className="w-20 rounded-lg border border-slate-300 px-2 py-1.5"
                        />
                      )}
                    </td>
                    <td className="px-2 py-2 text-right">
                      {!v.id && variants.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1 text-red-500 hover:bg-red-50 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <datalist id="preset-sizes">
            {PRESET_SIZES.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          <datalist id="preset-colors">
            {PRESET_COLORS.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>
      </div>
    </form>
  );
}
