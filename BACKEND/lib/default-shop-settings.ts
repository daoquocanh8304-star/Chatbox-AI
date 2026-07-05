import storeData from "@/BACKEND/lib/store-data.json";

/**
 * Dữ liệu MẪU dùng để SEED một cửa hàng mới (chỉ chạy lúc tạo cửa hàng).
 * Lưu ý: đây KHÔNG phải nguồn AI đọc lúc chat — AI luôn đọc từ DB (bảng
 * shop_settings + products). File store-data.json chỉ còn vai trò "fixture"
 * để khởi tạo dữ liệu ban đầu cho cửa hàng demo, không được đọc khi chat.
 */

export interface ShopSettings {
  store_name: string;
  description: string;
  hotline: string;
  email: string;
  address: string;
  working_hours: string;
  policy_return: string;
  policy_warranty: string;
  policy_shipping: string;
  policy_payment: string;
  policy_installment: string;
  promotions: { code: string; description: string; min_order: number; expiry: string }[];
  faq: { question: string; answer: string }[];
}

export interface SeedProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  original_price: number | null;
  discount: string | null;
  description: string | null;
  stock: number;
  warranty: string | null;
  specs: Record<string, unknown>;
  tags: string[];
}

// Làm phẳng store-data.json (cấu trúc lồng nhau) → shop_settings (phẳng, dễ sửa trên UI)
function flattenStoreData(): ShopSettings {
  const { store, policies, promotions } = storeData;
  const shipping = policies.shipping;
  const installment = policies.installment;
  return {
    store_name: store.name,
    description: store.description,
    hotline: store.hotline,
    email: store.email,
    address: store.address,
    working_hours: store.working_hours,
    policy_return: policies.return.content,
    policy_warranty: policies.warranty.content,
    policy_shipping: `${shipping.content} Nội thành TP.HCM: ${shipping.details.tp_hcm}. Toàn quốc: ${shipping.details.nationwide}. Hỏa tốc: ${shipping.details.express}.`,
    policy_payment: policies.payment.methods.join("; "),
    policy_installment: `${installment.content} Ngân hàng: ${installment.banks.join(", ")}. Kỳ hạn: ${installment.terms.join(", ")}. Đơn tối thiểu: ${installment.min_amount.toLocaleString("vi-VN")}đ.`,
    promotions: promotions.map((p) => ({
      code: p.code,
      description: p.description,
      min_order: p.min_order,
      expiry: p.expiry,
    })),
    faq: storeData.faq.map((f) => ({ question: f.question, answer: f.answer })),
  };
}

/** Cấu hình mẫu đầy đủ (TechShop) — dùng cho cửa hàng demo mặc định. */
export const DEFAULT_SHOP_SETTINGS: ShopSettings = flattenStoreData();

/** Danh mục sản phẩm mẫu (TechShop) — dùng seed cho cửa hàng demo mặc định. */
export const DEFAULT_PRODUCTS: SeedProduct[] = storeData.products.map((p) => ({
  id: p.id,
  name: p.name,
  category: p.category,
  price: p.price,
  original_price: p.original_price ?? null,
  discount: p.discount ?? null,
  description: p.description ?? null,
  stock: p.stock,
  warranty: p.warranty ?? null,
  specs: p.specs ?? {},
  tags: p.tags ?? [],
}));

/** Cấu hình rỗng cho cửa hàng MỚI (chủ shop tự nhập trong trang Cài đặt). */
export function blankShopSettings(storeName: string): ShopSettings {
  return {
    store_name: storeName,
    description: "",
    hotline: "",
    email: "",
    address: "",
    working_hours: "",
    policy_return: "",
    policy_warranty: "",
    policy_shipping: "",
    policy_payment: "",
    policy_installment: "",
    promotions: [],
    faq: [],
  };
}
