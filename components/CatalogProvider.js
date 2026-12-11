'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { loadProducts } from '@/lib/catalog';

// 상품 목록을 화면이 열릴 때 한 번 불러와 모든 화면에 나눠 줍니다. ready 가 false 인 동안은 가격·상품을 보여 주지 않습니다
// (기본 목록과 DB 값이 달라도 잘못된 금액이 잠깐 보이지 않게 하기 위해서).
const Ctx = createContext({ ready: false, products: [] });

export function CatalogProvider({ children }) {
  const [state, setState] = useState({ ready: false, products: [] });
  useEffect(() => {
    let alive = true;
    loadProducts().then((list) => { if (alive) setState({ ready: true, products: list }); });
    return () => { alive = false; };
  }, []);
  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}
export const useCatalog = () => useContext(Ctx);
