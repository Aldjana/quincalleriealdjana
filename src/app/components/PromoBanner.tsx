import { useNavigate } from 'react-router-dom';
import { ArrowRight, Headphones, ShoppingBag, Wrench } from 'lucide-react';
import { type Product } from '../../config/api';
import { getProductMainImage } from '../../utils/productImages';

interface PromoBannerProps {
  products?: Product[];
}

const POSITIONS = [
  'right-[38%] top-8 h-28 w-28 sm:h-36 sm:w-36 [animation-delay:0s]',
  'right-[8%] top-4 h-36 w-36 sm:h-48 sm:w-48 [animation-delay:1.2s]',
  'right-[20%] bottom-6 h-24 w-24 sm:h-32 sm:w-32 [animation-delay:2.4s]',
];

export const PromoBanner = ({ products = [] }: PromoBannerProps) => {
  const navigate = useNavigate();
  const images = products.slice(0, 3).map(getProductMainImage);

  return (
    <section className="defer-render bg-white pb-14 sm:pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-[2rem] bg-brand-deep px-6 py-10 text-white sm:px-12 sm:py-14">
          {/* Décor */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.08)_1px,transparent_1px)] [background-size:20px_20px]" />

          <div className="relative grid items-center gap-8 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-3 py-1.5 text-xs font-bold text-ink sm:text-sm">
                <Wrench className="h-4 w-4" /> Quincaillerie Aldjana
              </span>
              <h2 className="display mt-5 text-[2rem] sm:text-[2.8rem]">
                Tout pour vos chantiers, <span className="text-amber-300">au même endroit</span>
              </h2>
              <p className="mt-4 flex items-center gap-2 text-white/80">
                <Headphones className="h-5 w-5 text-brand-light" /> Support client 24/7
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button type="button" onClick={() => navigate('/products')} className="btn btn-lg group rounded-full bg-white text-ink hover:bg-brand-tint">
                  <ShoppingBag className="h-[18px] w-[18px]" />
                  Commander
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </button>
                <button type="button" onClick={() => navigate('/contact')} className="btn btn-ghost-dark btn-lg rounded-full">
                  Contactez-nous
                </button>
              </div>
            </div>

            {/* Collage de vrais produits */}
            <div className="relative hidden h-64 lg:block">
              {images.length > 0 ? (
                images.map((src, i) => (  
                  <img
                    key={`${src}-${i}`}
                    src={src}
                    alt=""
                    loading="lazy"
                    className={`absolute animate-float rounded-full object-cover shadow-2xl ring-[6px] ring-white/90 ${POSITIONS[i]}`}
                  />
                ))
              ) : (
                <Wrench className="absolute right-10 bottom-0 h-56 w-56 text-white/15" strokeWidth={1} />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
