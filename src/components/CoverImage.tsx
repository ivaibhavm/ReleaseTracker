import { Disc3 } from 'lucide-react';

type CoverImageProps = {
  src: string | null;
  alt: string;
  className?: string;
};

export function CoverImage({ src, alt, className = '' }: CoverImageProps) {
  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-white/[0.04] text-zinc-600 ${className}`}
      >
        <Disc3 className="h-6 w-6" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={`object-cover ${className}`}
      onError={(e) => {
        e.currentTarget.style.visibility = 'hidden';
      }}
    />
  );
}
