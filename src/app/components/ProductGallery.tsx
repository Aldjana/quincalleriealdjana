import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { type Product } from '../../config/api';
import { getProductImages } from '../../utils/productImages';

interface ProductGalleryProps {
  product: Product;
  variant?: 'detail' | 'compact';
}

export const ProductGallery = ({ product, variant = 'detail' }: ProductGalleryProps) => {
  const images = getProductImages(product);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [product._id, product.id, product.name, images.length]);

  const activeImage = images[activeIndex] ?? images[0];
  const showNavigation = images.length > 1;

  const handlePrev = () => {
    setActiveIndex((current) => (current - 1 + images.length) % images.length);
  };

  const handleNext = () => {
    setActiveIndex((current) => (current + 1) % images.length);
  };

  if (variant === 'compact') {
    return (
      <img
        src={activeImage}
        alt={product.name}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
      />
    );
  }

  return (
    <div className="w-full">
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-sand">
        <img
          key={activeImage}
          src={activeImage}
          alt={`${product.name} — photo ${activeIndex + 1}`}
          className="h-full w-full animate-fade object-cover"
        />

        {showNavigation && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              className="absolute top-1/2 left-3 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-md backdrop-blur transition hover:bg-white sm:left-4"
              aria-label="Image précédente"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="absolute top-1/2 right-3 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-md backdrop-blur transition hover:bg-white sm:right-4"
              aria-label="Image suivante"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <span className="absolute right-4 bottom-4 rounded-full bg-ink/80 px-3 py-1 font-mono text-[11px] text-white backdrop-blur-sm">
              {String(activeIndex + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}
            </span>
          </>
        )}
      </div>

      {showNavigation && (
        <div className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto pb-1 sm:mt-4 sm:gap-3">
          {images.map((img, index) => (
            <button
              key={`${img}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Voir la photo ${index + 1}`}
              aria-current={activeIndex === index}
              className={`relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-lg bg-sand transition-all sm:h-20 sm:w-20 ${
                activeIndex === index ? 'ring-2 ring-brand ring-offset-2 ring-offset-paper' : 'opacity-60 hover:opacity-100'
              }`}
            >
              <img src={img} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
