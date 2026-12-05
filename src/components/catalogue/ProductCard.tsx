import { Package, ArrowUpRight, Edit, Trash2, MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useState } from 'react';

export interface Product {
  id: string;
  name: string;
  brand: string | null;
  category: string;
  hsn_code: string | null;
  base_price: number;
  mrp: number | null;
  description: string | null;
  image_urls: string[] | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string | null;
  size: string | null;
  color: string | null;
  barcode: string | null;
  price_override: number | null;
  weight_grams: number | null;
  is_active: boolean;
  created_at: string;
}

interface ProductCardProps {
  product: Product;
  variantCount: number;
  totalStock?: number;
  canManage: boolean;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  formatCurrency: (value: number) => string;
}

export function ProductCard({
  product,
  variantCount,
  totalStock,
  canManage,
  onView,
  onEdit,
  onDelete,
  formatCurrency
}: ProductCardProps) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const stockStatus = totalStock === 0 ? 'out' : totalStock !== undefined && totalStock < 10 ? 'low' : 'ok';
  const stockConfig = {
    ok: { label: 'In Stock', className: 'bg-green-500 text-white' },
    low: { label: 'Low Stock', className: 'bg-amber-500 text-white' },
    out: { label: 'Out of Stock', className: 'bg-destructive text-white' }
  };
  const status = stockConfig[stockStatus];
  const imageUrl = product.image_urls?.[0];

  return (
    <article className="overflow-hidden rounded-lg border border-border bg-card">
      {/* Image */}
      <button type="button" onClick={onView} aria-label={`View ${product.name}`} className="relative flex aspect-[4/3] w-full items-center justify-center bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary">
        {imageUrl && failedImage !== imageUrl ? (
          <img src={imageUrl} alt={product.name} loading="lazy" onError={() => setFailedImage(imageUrl)} className="h-full w-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-2 text-muted-foreground"><Package aria-hidden="true" className="h-10 w-10 opacity-40" /><span className="text-xs">No image available</span></div>
        )}
      </button>

      {/* Content */}
      <div className="p-4 space-y-3">
        <div>
          <p className="mb-1 text-xs text-muted-foreground">{[product.brand, product.category].filter(Boolean).join(' · ')}</p>
          <h3 className="text-sm font-semibold leading-5">{product.name}</h3>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-base font-semibold tabular-nums">{formatCurrency(product.base_price)}</span>
          <span className="text-xs text-muted-foreground">{variantCount} variant{variantCount !== 1 ? 's' : ''}</span>
        </div>

        {product.mrp && product.mrp > product.base_price && (
          <p className="text-xs text-muted-foreground">
            MRP: <span className="line-through">{formatCurrency(product.mrp)}</span>
          </p>
        )}

        {totalStock !== undefined && <div className="flex items-center justify-between text-xs"><Badge className={`rounded-sm ${status.className}`}>{status.label}</Badge><span>{totalStock} units</span></div>}

        {/* Actions */}
        <div className="flex items-center gap-1 border-t pt-2">
          <Button variant="ghost" size="sm" className="h-11 flex-1 justify-start px-0" onClick={onView}>
            View product <ArrowUpRight className="h-4 w-4" />
          </Button>
          {canManage && (
            <>
              <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" title="Edit product" onClick={onEdit} aria-label={`Edit ${product.name}`}>
                <Edit className="w-4 h-4" />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label={`More actions for ${product.name}`} title="More actions"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end"><DropdownMenuItem onSelect={onDelete} className="gap-2 text-destructive focus:text-destructive"><Trash2 className="h-4 w-4" />Delete product</DropdownMenuItem></DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
