import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Search, Plus, Package } from 'lucide-react';
import { toast } from 'sonner';
import { ProductCard, type Product, type ProductVariant } from '@/components/catalogue/ProductCard';
import { ProductFormDialog } from '@/components/catalogue/ProductFormDialog';
import { PageLoading } from '@/components/ui/page-loading';

export default function Catalogue() {
  const navigate = useNavigate();
  const { role } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [variantsMap, setVariantsMap] = useState<Record<string, ProductVariant[]>>({});
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [brandFilter, setBrandFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    const [{ data: productsData }, { data: variantsData }] = await Promise.all([
      supabase.from('products').select('*').eq('is_active', true).order('name'),
      supabase.from('product_variants').select('*').eq('is_active', true)
    ]);
    setProducts((productsData as Product[]) || []);

    // Group variants by product_id
    const map: Record<string, ProductVariant[]> = {};
    for (const v of (variantsData as ProductVariant[]) || []) {
      if (!map[v.product_id]) map[v.product_id] = [];
      map[v.product_id].push(v);
    }
    setVariantsMap(map);
    setLoading(false);
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

  const categories = [...new Set(products.map(p => p.category))].sort();
  const brands = [...new Set(products.map(p => p.brand).filter(Boolean))].sort() as string[];

  const filtered = products.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.brand?.toLowerCase().includes(search.toLowerCase()));
    const matchCategory = categoryFilter === 'all' || p.category === categoryFilter;
    const matchBrand = brandFilter === 'all' || p.brand === brandFilter;
    return matchSearch && matchCategory && matchBrand;
  });

  const canManage = role === 'admin' || role === 'operations' || role === 'manager';

  const openAddDialog = () => {
    setEditingProduct(null);
    setFormOpen(true);
  };

  const openEditDialog = (product: Product) => {
    setEditingProduct(product);
    setFormOpen(true);
  };

  const deleteProduct = async (id: string) => {
    if (!confirm('Delete this product and all its variants?')) return;
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) toast.error('Failed to delete product');
    else { toast.success('Product deleted'); fetchData(); }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="page-heading flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-display">Product Catalogue</h1>
            <p className="text-muted-foreground text-sm mt-1">
              {filtered.length} product{filtered.length !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {canManage && (
              <Button className="btn-primary" onClick={openAddDialog}>
                <Plus className="w-4 h-4 mr-2" /> Add Product
              </Button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <div className="col-span-2 space-y-2 md:col-span-1">
              <Label htmlFor="catalogue-search" className="sr-only">Search products</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input id="catalogue-search" placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)} className="h-11 pl-10 bg-card" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="catalogue-category" className="sr-only">Category</Label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger id="catalogue-category" className="h-11 bg-card"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="catalogue-brand" className="sr-only">Brand</Label>
              <Select value={brandFilter} onValueChange={setBrandFilter}>
                <SelectTrigger id="catalogue-brand" className="h-11 bg-card"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All brands</SelectItem>
                  {brands.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Products Grid */}
        {loading ? (
          <PageLoading label="Loading catalogue" variant="catalogue" header={false} />
        ) : filtered.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="font-semibold text-lg">No products found</h3>
            <p className="text-muted-foreground text-sm mt-1">Try adjusting your search or add a new product.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map(product => (
              <ProductCard
                key={product.id}
                product={product}
                variantCount={variantsMap[product.id]?.length || 0}
                canManage={canManage}
                onView={() => navigate(`/demo/catalogue/${product.id}`)}
                onEdit={() => openEditDialog(product)}
                onDelete={() => deleteProduct(product.id)}
                formatCurrency={formatCurrency}
              />
            ))}
          </div>
        )}
        <ProductFormDialog
          open={formOpen}
          onOpenChange={(open) => {
            setFormOpen(open);
            if (!open) setEditingProduct(null);
          }}
          editingProduct={editingProduct}
          existingVariants={editingProduct ? variantsMap[editingProduct.id] || [] : []}
          onSaved={fetchData}
        />
      </div>
    </DashboardLayout>
  );
}
