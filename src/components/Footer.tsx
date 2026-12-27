import { ChefHat, MapPin, Mail, Heart, ExternalLink } from "lucide-react";
import { NewsletterSignup } from "./NewsletterSignup";
import { CookieSettingsButton } from "./CookieConsent";
import { SocialLinks } from "./SocialShare";
import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="bg-foreground text-background py-16">
      <div className="container mx-auto px-6">
        {/* Main Footer Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
          {/* Brand - Takes 2 columns on mobile, 1 on desktop */}
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-primary rounded-full flex items-center justify-center">
                <ChefHat className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <div className="font-bold text-lg">LadhaQuest</div>
                <div className="text-xs text-background/70">Recipe Discovery</div>
              </div>
            </div>
            <p className="text-sm text-background/80 leading-relaxed mb-4">
              Exploring the rich culinary traditions of Africa, one recipe at a time.
            </p>
            <SocialLinks />
          </div>

          {/* Explore */}
          <div>
            <h4 className="font-semibold mb-4 text-primary text-sm uppercase tracking-wide">Explore</h4>
            <div className="space-y-2">
              <Link to="/recipes" className="block text-sm text-background/80 hover:text-primary transition-colors">
                All Recipes
              </Link>
              <Link to="/continents" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Discover Africa
              </Link>
              <Link to="/meals" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Meal Types
              </Link>
              <Link to="/blog" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Food Blog
              </Link>
              <Link to="/collections" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Seasonal collections
              </Link>
              <Link to="/academy" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Cooking Academy
              </Link>
              <Link to="/fuel-saving-cooking" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Fuel-saving cooking
              </Link>
              <Link to="/guides" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Cooking guides
              </Link>
              <Link to="/tanzanian-recipes" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Tanzanian recipes
              </Link>
              <Link to="/zambian-recipes" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Zambian recipes
              </Link>
              <Link to="/east-african-recipes" className="block text-sm text-background/80 hover:text-primary transition-colors">
                East African food
              </Link>
              <Link to="/central-african-recipes" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Central African cuisine
              </Link>
              <Link to="/sahel-recipes" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Sahel cuisine
              </Link>
              <Link to="/north-african-recipes" className="block text-sm text-background/80 hover:text-primary transition-colors">
                North African food
              </Link>
              <Link to="/cameroonian-recipes" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Cameroonian recipes
              </Link>
              <Link to="/congolese-recipes" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Congolese recipes
              </Link>
              <Link to="/malian-recipes" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Malian recipes
              </Link>
              <Link to="/chadian-recipes" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Chadian recipes
              </Link>
              <Link to="/burkinabe-recipes" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Burkinabè recipes
              </Link>
              <Link to="/african-breakfast-recipes" className="block text-sm text-background/80 hover:text-primary transition-colors">
                African breakfast
              </Link>
              <Link to="/african-street-food" className="block text-sm text-background/80 hover:text-primary transition-colors">
                African street food
              </Link>
              <Link to="/african-drinks" className="block text-sm text-background/80 hover:text-primary transition-colors">
                African drinks
              </Link>
              <Link to="/african-diaspora-recipes" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Diaspora cooking
              </Link>
              <Link to="/african-ingredients" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Ingredients &amp; swaps
              </Link>
              <Link to="/pantry" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Pantry matcher
              </Link>
              <Link to="/atlas" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Food atlas &amp; rankings
              </Link>
              <Link to="/best" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Best African dishes
              </Link>
              <Link to="/cite" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Cite LadhaQuest
              </Link>
              <Link to="/coverage" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Coverage ledger
              </Link>
              <Link to="/cooking-companion" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Cooking companion edge
              </Link>
              <Link to="/countries" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Recipes by country
              </Link>
            </div>
          </div>

          {/* Regions */}
          <div>
            <h4 className="font-semibold mb-4 text-primary text-sm uppercase tracking-wide">Regions</h4>
            <div className="space-y-2">
              {[
                "West Africa",
                "East Africa", 
                "North Africa",
                "Central Africa",
                "Southern Africa"
              ].map((region) => (
                <Link 
                  key={region}
                  to="/continents"
                  className="block text-sm text-background/80 hover:text-primary transition-colors"
                >
                  {region}
                </Link>
              ))}
            </div>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-semibold mb-4 text-primary text-sm uppercase tracking-wide">Company</h4>
            <div className="space-y-2">
              <Link to="/about" className="block text-sm text-background/80 hover:text-primary transition-colors">
                About Us
              </Link>
              <Link to="/contact" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Contact
              </Link>
              <Link to="/press" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Press kit
              </Link>
              <Link to="/corrections" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Corrections
              </Link>
              <Link to="/passport" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Cooking passport
              </Link>
              <Link to="/challenges" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Challenges
              </Link>
              <Link to="/download-my-data" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Download my data
              </Link>
              <Link to="/open-data" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Open data
              </Link>
              <Link to="/privacy-policy" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Privacy Policy
              </Link>
              <Link to="/cookies" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Cookie Policy
              </Link>
              <Link to="/terms-of-service" className="block text-sm text-background/80 hover:text-primary transition-colors">
                Terms of Service
              </Link>
              <CookieSettingsButton />
            </div>
          </div>

          {/* Newsletter */}
          <div className="col-span-2 md:col-span-1">
            <div className="bg-background/5 p-4 rounded-lg">
              <h4 className="font-semibold mb-3 text-primary flex items-center gap-2 text-sm uppercase tracking-wide">
                <Mail className="w-4 h-4" />
                Weekly Recipes
              </h4>
              <p className="text-sm text-background/80 mb-4">
                Get authentic recipes delivered weekly.
              </p>
              <NewsletterSignup variant="footer" />
            </div>
          </div>
        </div>

        {/* Ingredient shopping resources */}
        <div className="border-t border-background/20 pt-8 mb-8">
          <h4 className="font-semibold mb-4 text-primary text-sm uppercase tracking-wide">Where to Buy Ingredients</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {[
              { name: "Amazon", region: "Global", href: "https://www.amazon.com/s?k=african+food+ingredients" },
              { name: "AfricanFoodShop", region: "US, UK, EU", href: "https://www.africanfoodshop.com/" },
              { name: "Jumia", region: "Africa", href: "https://www.jumia.com/" },
              { name: "Konga", region: "Nigeria", href: "https://www.konga.com/" },
              { name: "Etsy Spices", region: "Global", href: "https://www.etsy.com/search?q=african%20spices" },
            ].map((partner) => (
              <a 
                key={partner.name}
                href={partner.href}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="p-3 border border-background/20 rounded-lg hover:border-primary/50 transition-colors text-center"
              >
                <div className="text-xs font-medium text-background/90 truncate">{partner.name}</div>
                <div className="text-xs text-background/60">{partner.region}</div>
                <ExternalLink className="w-3 h-3 text-background/60 mx-auto mt-1" />
              </a>
            ))}
          </div>
          <p className="text-xs text-background/60 mt-4">
            * External retailer links may earn a commission at no extra cost to you.
          </p>
        </div>

        {/* Bottom */}
        <div className="border-t border-background/20 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-background/80">
            <span>© 2026 LadhaQuest</span>
            <span className="hidden sm:inline">•</span>
            <span className="flex items-center gap-1">
              Made with <Heart className="w-3 h-3 text-red-400 fill-current" /> for African cuisine
            </span>
          </div>

          <div className="flex items-center gap-1 text-sm text-background/80">
            <MapPin className="w-3 h-3" />
            <Link to="/coverage" className="hover:text-primary transition-colors">
              1,100+ published recipes • 54 African Countries (verified)
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
