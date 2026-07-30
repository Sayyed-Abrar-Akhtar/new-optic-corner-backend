export interface Product {
  id: string;
  name: string;
  category?: string;
  price: number;
  tag?: string;
  image: string;
  desc: string;
  lensType?: string;
  shape?: string;
  duration?: string;
}

export interface CartItem extends Product {
  quantity: number;
}
