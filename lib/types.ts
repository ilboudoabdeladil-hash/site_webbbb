export type Product = {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  createdAt: string;
};

export type OrderLine = {
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
};

export type Order = {
  id: string;
  items: OrderLine[];
  total: number;
  phone: string;
  location: string;
  createdAt: string;
};
