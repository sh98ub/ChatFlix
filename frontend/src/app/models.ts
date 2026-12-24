// Simple TypeScript interfaces describing the data used across the app.

export interface Product {
  id: number;
  name: string;
  price: number;
  description: string;
  image: string;
  in_stock: boolean;
  category: string;
}

export interface Category {
  name: string;
  slug: string;
  description: string;
  count: number;
}

export interface BagItem {
  id: number;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

export interface User {
  id: number;
  full_name: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface OrderItem {
  item_id: number;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  order_ref: string;
  full_name: string;
  email: string;
  total: number;
  status: string;
  created_at: string;
  items: OrderItem[];
}

export interface ChatMessage {
  id: number;
  sender: 'user' | 'assistant';
  text: string;
}

// Shared helper to show prices in Indian Rupees (e.g. ₹1,299).
export function formatPrice(amount: number): string {
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

// Helper to read a readable error message from FastAPI error responses.
export async function extractErrorMessage(
  response: Response,
  fallback: string
): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data?.detail === 'string' && data.detail.trim()) {
      return data.detail;
    }
    if (Array.isArray(data?.detail) && data.detail[0]?.msg) {
      return String(data.detail[0].msg).replace(/^Value error,\s*/i, '');
    }
  } catch {
    // Ignore JSON parse errors and use fallback.
  }
  return fallback;
}
