import React, { createContext, useContext, useState } from 'react';
import type { PublicProduct } from '../types/database';

export interface EnquiryBagItem {
  product: PublicProduct;
  size: string;
  color: string;
  quantity: number;
}

interface EnquiryBagContextValue {
  items: EnquiryBagItem[];
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  addItem: (item: EnquiryBagItem) => void;
  removeItem: (productId: string, size: string, color: string) => void;
  clearBag: () => void;
  totalCount: number;
}

const EnquiryBagContext = createContext<EnquiryBagContextValue | undefined>(undefined);

export function EnquiryBagProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<EnquiryBagItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const addItem = (item: EnquiryBagItem) => {
    setItems((prev) => {
      const idx = prev.findIndex(
        (i) => i.product.id === item.product.id && i.size === item.size && i.color === item.color
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + item.quantity };
        return next;
      }
      return [...prev, item];
    });
  };

  const removeItem = (productId: string, size: string, color: string) => {
    setItems((prev) =>
      prev.filter((i) => !(i.product.id === productId && i.size === size && i.color === color))
    );
  };

  const clearBag = () => setItems([]);
  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <EnquiryBagContext.Provider
      value={{ items, isOpen, setIsOpen, addItem, removeItem, clearBag, totalCount }}
    >
      {children}
    </EnquiryBagContext.Provider>
  );
}

export function useEnquiryBag() {
  const ctx = useContext(EnquiryBagContext);
  if (!ctx) throw new Error('useEnquiryBag must be used inside EnquiryBagProvider');
  return ctx;
}
