import mongoose from 'mongoose';

export interface ProductDocument {
  name: string;
  category: string;
  price: number;
  /** Ancien prix affiché barré (promotion) ; 0 ou absent = pas de promotion */
  oldPrice?: number;
  image: string;
  images?: string[];
  description?: string;
  rating: number;
  stock?: number;
  featured?: boolean;
  /** false = masqué de la boutique (produit indisponible) ; absent = actif */
  active?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new mongoose.Schema<ProductDocument>(
  {
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 150 },
    category: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    price: { type: Number, required: true, min: 0, max: 1_000_000_000 },
    oldPrice: { type: Number, default: 0, min: 0 },
    image: {
      type: String,
      required: true,
      default: 'https://images.unsplash.com/photo-1581093616143-1b29f99148d6?auto=format&fit=crop&w=800&q=85',
    },
    description: { type: String, default: '' },
    rating: { type: Number, required: true, default: 4.5, min: 0, max: 5 },
    stock: { type: Number, required: true, default: 0, min: 0, max: 1_000_000 },
    featured: { type: Boolean, default: false },
    // false = masqué de la boutique (produit indisponible) ; absent = actif
    active: { type: Boolean, default: true },
    images: { type: [{ type: String, maxlength: 2048 }], default: [] },
  },
  {
    timestamps: true,
  }
);

const Product = mongoose.model<ProductDocument>('Product', productSchema);
export default Product;
