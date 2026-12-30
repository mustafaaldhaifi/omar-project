import { protectedRequest } from '@mustafaaldhaifi/auth-ui';

export type Product = { id: number; name: string };

function isProduct(row: unknown): row is Product {
  return !!row && typeof row === 'object' && 'id' in row && Number.isSafeInteger(row.id)
    && 'name' in row && typeof row.name === 'string';
}

export async function getProducts(): Promise<Product[]> {
  const result = await protectedRequest('products', {});
  if (!result || typeof result !== 'object' || !('products' in result)
    || !Array.isArray(result.products) || !result.products.every(isProduct)) {
    throw new Error('Invalid product response');
  }
  return result.products;
}
