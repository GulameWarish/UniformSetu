import { useState } from 'react';
import { usePublicCatalog } from '../../hooks/usePublicCatalog';
import { InteractiveClothingRack } from '../../components/public/InteractiveClothingRack';
import { CollectionShowcase } from '../../components/public/CollectionShowcase';
import { UniformCollection } from '../../components/public/UniformCollection';
import { BrandStory } from '../../components/public/BrandStory';
import { BulkEnquirySection } from '../../components/public/BulkEnquirySection';
import { ProductDetailPanel } from '../../components/public/ProductDetailPanel';
import { EnquiryModal } from '../../components/EnquiryModal';
import type { PublicProduct } from '../../types/database';

export function HomePage() {
  const { products } = usePublicCatalog();
  const [selectedProduct, setSelectedProduct] = useState<PublicProduct | null>(null);
  const [quoteProduct, setQuoteProduct] = useState<PublicProduct | null>(null);

  return (
    <div>
      <InteractiveClothingRack
        products={products}
        onExploreProduct={(prod) => setSelectedProduct(prod)}
      />

      <CollectionShowcase />

      <UniformCollection />

      <BrandStory />

      <BulkEnquirySection />

      <ProductDetailPanel
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onRequestQuote={(prod) => setQuoteProduct(prod)}
      />

      <EnquiryModal
        isOpen={Boolean(quoteProduct)}
        onClose={() => setQuoteProduct(null)}
        productName={quoteProduct?.name}
      />
    </div>
  );
}
