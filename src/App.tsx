import { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { OfflinePantrySyncHost } from "@/components/OfflinePantrySyncHost";
import { CookieConsent } from "@/components/CookieConsent";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AdminGate } from "@/components/AdminGate";
import { RequireAuth } from "@/components/RequireAuth";
import { AuthUrlErrorRedirect } from "@/components/AuthUrlErrorRedirect";
import { CanonicalPathRedirect } from "@/components/seo/CanonicalPathRedirect";
import { OrganizationSchema } from "@/components/seo/OrganizationSchema";

// Eager load only the most critical pages
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

// Lazy load all other pages for code-splitting
const Continents = lazy(() => import("./pages/Continents"));
const Recipes = lazy(() => import("./pages/Recipes"));
const RecipeIndex = lazy(() => import("./pages/RecipeIndex"));
const Meals = lazy(() => import("./pages/Meals"));
const Ingredients = lazy(() => import("./pages/Ingredients"));
const Auth = lazy(() => import("./pages/Auth"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogArticle = lazy(() => import("./pages/BlogArticle"));
const RecipeUploader = lazy(() => import("./pages/RecipeUploader"));
const MealPlanner = lazy(() => import("./pages/MealPlanner"));
const MealPlannerCalendar = lazy(() => import("./pages/MealPlannerCalendar"));
const RecipeComparison = lazy(() => import("./pages/RecipeComparison"));
const Pantry = lazy(() => import("./pages/Pantry"));
const SharedMealPlan = lazy(() => import("./pages/SharedMealPlan"));
const Install = lazy(() => import("./pages/Install"));
const OfflineRecipes = lazy(() => import("./pages/OfflineRecipes"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const CookiePolicy = lazy(() => import("./pages/CookiePolicy"));
const TermsOfService = lazy(() => import("./pages/TermsOfService"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const RecipeGallery = lazy(() => import("./pages/RecipeGallery"));
const ImageVerification = lazy(() => import("./pages/ImageVerification"));
const ImageScraper = lazy(() => import("./pages/ImageScraper"));
const CulturalStory = lazy(() => import("./pages/CulturalStory"));
const CountryRecipes = lazy(() => import("./pages/CountryRecipes"));
const CountriesIndex = lazy(() => import("./pages/CountriesIndex"));
const Coverage = lazy(() => import("./pages/Coverage"));
const CookingCompanion = lazy(() => import("./pages/CookingCompanion"));
const DishAtlas = lazy(() => import("./pages/DishAtlas"));
const DishEncyclopedia = lazy(() => import("./pages/DishEncyclopedia"));
const SubmitRecipe = lazy(() => import("./pages/SubmitRecipe"));
const EditorialReview = lazy(() => import("./pages/EditorialReview"));
const AdminDishQA = lazy(() => import("./pages/AdminDishQA"));
const AdminDataQuality = lazy(() => import("./pages/AdminDataQuality"));
const AdminFirstRatings = lazy(() => import("./pages/AdminFirstRatings"));
const AdminPublishReadiness = lazy(() => import("./pages/AdminPublishReadiness"));
const AdminTimeConflicts = lazy(() => import("./pages/AdminTimeConflicts"));
const AdminIngredientParseQueue = lazy(() => import("./pages/AdminIngredientParseQueue"));
const AdminImports = lazy(() => import("./pages/AdminImports"));
const AdminDishDedup = lazy(() => import("./pages/AdminDishDedup"));
const AdminExternalImages = lazy(() => import("./pages/AdminExternalImages"));
const CollectionPage = lazy(() => import("./pages/CollectionPage"));
const RecipeDetail = lazy(() => import("./pages/RecipeDetail"));
const MyList = lazy(() => import("./pages/MyList"));
const Household = lazy(() => import("./pages/Household"));
const CuisineMap = lazy(() => import("./pages/CuisineMap"));
const SeoPillar = lazy(() => import("./pages/SeoPillar"));
const ComparisonGuide = lazy(() => import("./pages/ComparisonGuide"));
const GuidesIndex = lazy(() => import("./pages/GuidesIndex"));
const Academy = lazy(() => import("./pages/Academy"));
const AcademyLesson = lazy(() => import("./pages/AcademyLesson"));
const SeasonalCollections = lazy(() => import("./pages/SeasonalCollections"));
const FuelSaving = lazy(() => import("./pages/FuelSaving"));
const DataExport = lazy(() => import("./pages/DataExport"));
const PressKit = lazy(() => import("./pages/PressKit"));
const Corrections = lazy(() => import("./pages/Corrections"));
const Passport = lazy(() => import("./pages/Passport"));
const OpenData = lazy(() => import("./pages/OpenData"));
const BestRankings = lazy(() => import("./pages/BestRankings"));
const CiteLadhaQuest = lazy(() => import("./pages/CiteLadhaQuest"));
const Challenges = lazy(() => import("./pages/Challenges"));
const ImportRecipe = lazy(() => import("./pages/ImportRecipe"));
const CreatorStudio = lazy(() => import("./pages/CreatorStudio"));
const CreatorProfile = lazy(() => import("./pages/CreatorProfile"));

// Loading fallback component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="text-center space-y-4">
      <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
      <p className="text-muted-foreground">Loading...</p>
    </div>
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <OfflineIndicator />
      <OfflinePantrySyncHost />
      <CookieConsent />
      <OrganizationSchema />
      <BrowserRouter>
        <AuthUrlErrorRedirect />
        <CanonicalPathRedirect />
        <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/continents" element={<Continents />} />
              <Route path="/recipes" element={<Recipes />} />
              <Route path="/recipe-index" element={<RecipeIndex />} />
              <Route path="/blog" element={<Blog />} />
              <Route path="/blog/:slug" element={<BlogArticle />} />
              <Route path="/meals" element={<Meals />} />
              <Route path="/ingredients" element={<Ingredients />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/auth/callback" element={<AuthCallback />} />
              <Route path="/recipe-uploader" element={<AdminGate><RecipeUploader /></AdminGate>} />
              <Route path="/meal-planner" element={<RequireAuth><MealPlanner /></RequireAuth>} />
              <Route path="/meal-planner-calendar" element={<RequireAuth><MealPlannerCalendar /></RequireAuth>} />
              <Route path="/recipe-comparison" element={<RequireAuth><RecipeComparison /></RequireAuth>} />
              <Route path="/pantry" element={<Pantry />} />
              <Route path="/my-list" element={<RequireAuth><MyList /></RequireAuth>} />
              <Route path="/household" element={<RequireAuth><Household /></RequireAuth>} />
              <Route path="/submit-recipe" element={<RequireAuth><SubmitRecipe /></RequireAuth>} />
              <Route path="/import-recipe" element={<RequireAuth><ImportRecipe /></RequireAuth>} />
              <Route path="/creator-studio" element={<RequireAuth><CreatorStudio /></RequireAuth>} />
              <Route path="/creators/:slug" element={<CreatorProfile />} />
              <Route path="/shared-meal-plan/:shareToken" element={<SharedMealPlan />} />
              <Route path="/install" element={<Install />} />
              <Route path="/offline-recipes" element={<OfflineRecipes />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/cookies" element={<CookiePolicy />} />
              <Route path="/terms-of-service" element={<TermsOfService />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/recipe-gallery" element={<AdminGate><RecipeGallery /></AdminGate>} />
              <Route path="/image-verification" element={<AdminGate><ImageVerification /></AdminGate>} />
              <Route path="/image-scraper" element={<AdminGate><ImageScraper /></AdminGate>} />
              <Route path="/story/:dishSlug" element={<CulturalStory />} />
              <Route path="/countries" element={<CountriesIndex />} />
              <Route path="/coverage" element={<Coverage />} />
              <Route path="/cooking-companion" element={<CookingCompanion />} />
              <Route path="/atlas" element={<DishAtlas />} />
              <Route path="/best" element={<BestRankings />} />
              <Route path="/best/:list" element={<BestRankings />} />
              <Route path="/cite" element={<CiteLadhaQuest />} />
              <Route path="/dish/:dishSlug" element={<DishEncyclopedia />} />
              <Route path="/country/:countrySlug" element={<CountryRecipes />} />
              <Route path="/editorial-review" element={<AdminGate><EditorialReview /></AdminGate>} />
              <Route path="/admin/dish-qa" element={<AdminGate><AdminDishQA /></AdminGate>} />
              <Route path="/admin/data-quality" element={<AdminGate><AdminDataQuality /></AdminGate>} />
              <Route path="/admin/first-ratings" element={<AdminGate><AdminFirstRatings /></AdminGate>} />
              <Route path="/admin/publish-readiness" element={<AdminGate><AdminPublishReadiness /></AdminGate>} />
              <Route path="/admin/time-conflicts" element={<AdminGate><AdminTimeConflicts /></AdminGate>} />
              <Route path="/admin/ingredient-parse-queue" element={<AdminGate><AdminIngredientParseQueue /></AdminGate>} />
              <Route path="/admin/imports" element={<AdminGate><AdminImports /></AdminGate>} />
              <Route path="/admin/dish-dedup" element={<AdminGate><AdminDishDedup /></AdminGate>} />
              <Route path="/admin/external-images" element={<AdminGate><AdminExternalImages /></AdminGate>} />
              <Route path="/collections/:slug" element={<CollectionPage />} />
              <Route path="/recipe/:slug" element={<RecipeDetail />} />
              <Route path="/cuisine-map" element={<CuisineMap />} />
              {/* Keyword pillars (Ubersuggest/Ahrefs cluster landing pages) */}
              <Route path="/kenyan-recipes" element={<SeoPillar />} />
              <Route path="/nigerian-recipes" element={<SeoPillar />} />
              <Route path="/ghanaian-recipes" element={<SeoPillar />} />
              <Route path="/ethiopian-recipes" element={<SeoPillar />} />
              <Route path="/south-african-recipes" element={<SeoPillar />} />
              <Route path="/egyptian-recipes" element={<SeoPillar />} />
              <Route path="/senegalese-recipes" element={<SeoPillar />} />
              <Route path="/tanzanian-recipes" element={<SeoPillar />} />
              <Route path="/moroccan-recipes" element={<SeoPillar />} />
              <Route path="/zambian-recipes" element={<SeoPillar />} />
              <Route path="/west-african-recipes" element={<SeoPillar />} />
              <Route path="/african-staple-foods" element={<SeoPillar />} />
              <Route path="/vegetarian-african-recipes" element={<SeoPillar />} />
              <Route path="/african-ingredients" element={<SeoPillar />} />
              <Route path="/african-diaspora-recipes" element={<SeoPillar />} />
              <Route path="/african-recipes-uk" element={<SeoPillar />} />
              <Route path="/african-recipes-canada" element={<SeoPillar />} />
              <Route path="/african-recipes-australia" element={<SeoPillar />} />
              <Route path="/african-recipes-germany" element={<SeoPillar />} />
              <Route path="/african-recipes-sweden" element={<SeoPillar />} />
              <Route path="/guides" element={<GuidesIndex />} />
              <Route path="/guides/:slug" element={<ComparisonGuide />} />
              <Route path="/challenges" element={<Challenges />} />
              <Route path="/academy" element={<Academy />} />
              <Route path="/academy/:slug" element={<AcademyLesson />} />
              <Route path="/collections" element={<SeasonalCollections />} />
              <Route path="/fuel-saving-cooking" element={<FuelSaving />} />
              <Route path="/download-my-data" element={<DataExport />} />
              <Route path="/press" element={<PressKit />} />
              <Route path="/corrections" element={<Corrections />} />
              <Route path="/passport" element={<Passport />} />
              <Route path="/open-data" element={<OpenData />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
