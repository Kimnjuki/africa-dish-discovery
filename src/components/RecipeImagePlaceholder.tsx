import { useState } from "react";
import { ChefHat } from "lucide-react";
import { recipeImageUrl } from "@/lib/imageUrl.mjs";
import { isRecipeIllustration } from "@/lib/recipePhotoCredits.mjs";

interface RecipeImagePlaceholderProps {
  name?: string;
  country?: string;
  className?: string;
  imageUrl?: string | null;
  /** Intrinsic size hints for LCP / rich-result friendly crops (default 4:3). */
  width?: number;
  height?: number;
  /** Use eager loading for above-the-fold heroes. */
  priority?: boolean;
}

const RecipeImagePlaceholder = ({ 
  name, 
  country, 
  className = "", 
  imageUrl,
  width = 1200,
  height = 900,
  priority = false,
}: RecipeImagePlaceholderProps) => {
  const [failed, setFailed] = useState(false);
  const optimized = !failed ? recipeImageUrl(imageUrl, width) : null;

  // Get gradient based on country/region for visual variety
  const getGradient = () => {
    const countryLower = (country || "").toLowerCase();
    
    // African countries - warm earth tones
    if (["nigeria", "ghana", "senegal", "ivory coast", "mali"].includes(countryLower)) {
      return "from-orange-400 via-red-500 to-amber-600";
    }
    if (["ethiopia", "kenya", "uganda", "tanzania", "somalia"].includes(countryLower)) {
      return "from-yellow-400 via-orange-500 to-red-500";
    }
    if (["morocco", "egypt", "algeria", "tunisia", "libya"].includes(countryLower)) {
      return "from-amber-400 via-yellow-500 to-orange-500";
    }
    if (["dr congo", "cameroon", "central african republic", "chad", "gabon"].includes(countryLower)) {
      return "from-green-400 via-teal-500 to-emerald-600";
    }
    if (["south africa", "zimbabwe", "zambia", "namibia", "botswana"].includes(countryLower)) {
      return "from-blue-400 via-purple-500 to-indigo-600";
    }
    
    // Asian countries
    if (["china", "japan", "korea", "taiwan"].includes(countryLower)) {
      return "from-red-400 via-pink-500 to-rose-600";
    }
    if (["thailand", "vietnam", "indonesia", "malaysia"].includes(countryLower)) {
      return "from-green-400 via-emerald-500 to-teal-600";
    }
    if (["india", "pakistan", "bangladesh", "sri lanka"].includes(countryLower)) {
      return "from-orange-400 via-amber-500 to-yellow-600";
    }
    
    // European countries
    if (["italy", "greece", "spain", "portugal", "france"].includes(countryLower)) {
      return "from-blue-400 via-cyan-500 to-sky-600";
    }
    
    // Americas
    if (["mexico", "brazil", "argentina", "peru"].includes(countryLower)) {
      return "from-green-400 via-yellow-500 to-red-500";
    }
    
    // Default gradient
    return "from-primary/60 via-primary/80 to-primary";
  };

  const frame = `relative flex h-full w-full min-h-[8rem] items-center justify-center overflow-hidden aspect-[4/3] ${className}`;

  // If there's a valid image URL, show the image (with CDN resize + error fallback)
  if (optimized) {
    return (
      <div className={frame}>
        <img
          src={optimized}
          alt={isRecipeIllustration({ image_url: imageUrl }) ? `Illustration of ${name || "the dish"}` : name || "Recipe"}
          width={width}
          height={height}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          fetchPriority={priority ? "high" : undefined}
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      </div>
    );
  }

  // Show placeholder if no image
  return (
    <div className={`${frame} bg-gradient-to-br ${getGradient()}`}>
      <div className="text-center text-white p-4">
        <ChefHat className="w-10 h-10 mx-auto mb-2 opacity-80" />
        <p className="text-sm font-medium line-clamp-2 opacity-90">{name}</p>
        {country && (
          <p className="text-xs opacity-70 mt-1">{country}</p>
        )}
      </div>
    </div>
  );
};

export default RecipeImagePlaceholder;
