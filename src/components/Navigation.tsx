import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  ChefHat,
  Menu,
  X,
  Search,
  User,
  LogOut,
  Calendar,
  Heart,
  Home,
  WifiOff,
  FileUp,
  Upload,
  Sparkles,
  MapPin,
  ChevronDown,
  Trophy,
  BookOpen,
  Globe2,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { User as AuthUser } from "@supabase/supabase-js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useUiLocale } from "@/hooks/useUiLocale";

const Navigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const navigate = useNavigate();
  const { t } = useUiLocale();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out successfully");
    navigate("/");
  };

  const goProtected = (path: string, featureName: string) => {
    if (!user) {
      toast.info(`Sign in to access ${featureName}`, {
        action: {
          label: "Sign In",
          onClick: () => navigate("/auth"),
        },
      });
      return;
    }
    navigate(path);
    setIsMenuOpen(false);
  };

  const closeMobile = () => setIsMenuOpen(false);

  /** Destinations grouped under Explore — keep this short. */
  const exploreItems = [
    { label: "Countries", href: "/countries" },
    { label: "Best African dishes", href: "/best" },
    { label: "Coverage ledger", href: "/coverage" },
    { label: "Cooking companion", href: "/cooking-companion" },
    { label: "Meals", href: "/meals" },
    { label: "Collections", href: "/collections" },
    { label: "Ingredients & swaps", href: "/african-ingredients" },
    { label: "Blog", href: "/blog" },
  ];

  /** Secondary discover links — still reachable, not in the primary dropdown. */
  const exploreMoreItems = [
    { label: "Cuisine map", href: "/cuisine-map" },
    { label: "Staple foods", href: "/african-staple-foods" },
    { label: "Cooking academy", href: "/academy" },
    { label: "All recipes A–Z", href: "/recipe-index" },
  ];

  const kitchenItems = [
    { label: "Meal planner", href: "/meal-planner", icon: Calendar, feature: "Meal Planner" },
    { label: "Offline mode", href: "/offline-recipes", icon: WifiOff, feature: null },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-primary/10 bg-background md:bg-background/80 md:backdrop-blur-lg">
      <div className="container mx-auto px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-3">
          <Link to="/" className="flex shrink-0 items-center gap-2.5" onClick={closeMobile}>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-primary">
              <ChefHat className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-gradient text-lg leading-none">LadhaQuest</span>
          </Link>

          {/* Desktop — core pages + grouped menus */}
          <div className="hidden items-center gap-1 lg:flex">
            <Link
              to="/recipes"
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-primary/5 hover:text-primary"
            >
              {t("nav.recipes")}
            </Link>

            <Link
              to="/atlas"
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-primary/5 hover:text-primary"
            >
              Atlas
            </Link>

            <Link
              to="/pantry"
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-primary/5 hover:text-primary"
            >
              {t("nav.pantry")}
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1 text-sm font-medium text-muted-foreground"
                >
                  <Globe2 className="h-4 w-4" />
                  Explore
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-52 border bg-background shadow-lg">
                {exploreItems.map((item) => (
                  <DropdownMenuItem key={item.href} onClick={() => navigate(item.href)}>
                    {item.label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                {exploreMoreItems.map((item) => (
                  <DropdownMenuItem
                    key={item.href}
                    className="text-muted-foreground"
                    onClick={() => navigate(item.href)}
                  >
                    {item.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1 text-sm font-medium text-muted-foreground"
                >
                  <BookOpen className="h-4 w-4" />
                  Kitchen
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-52 border bg-background shadow-lg">
                {kitchenItems.map((item) => (
                  <DropdownMenuItem
                    key={item.href}
                    onClick={() =>
                      item.feature
                        ? goProtected(item.href, item.feature)
                        : navigate(item.href)
                    }
                  >
                    <item.icon className="mr-2 h-4 w-4" />
                    {item.label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate("/challenges")}>
                  <Trophy className="mr-2 h-4 w-4" />
                  {t("nav.challenges")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/passport")}>
                  <MapPin className="mr-2 h-4 w-4" />
                  {t("nav.passport")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="hidden items-center gap-2 lg:flex">
            <Button
              variant="ghost"
              size="sm"
              className="h-9 w-9"
              aria-label="Search recipes"
              onClick={() => navigate("/recipes")}
            >
              <Search className="h-4 w-4" />
            </Button>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="earth" size="sm" className="gap-1.5">
                    <User className="h-4 w-4" />
                    {user.user_metadata?.full_name?.split(" ")[0] || "Account"}
                    <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Your kitchen</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/my-list")}>
                    <Heart className="mr-2 h-4 w-4" />
                    My list
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/household")}>
                    <Home className="mr-2 h-4 w-4" />
                    Household
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/install")}>
                    Install / Premium
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Contribute</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => navigate("/creator-studio")}>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Creator studio
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/submit-recipe")}>
                    <Upload className="mr-2 h-4 w-4" />
                    Submit recipe
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/import-recipe")}>
                    <FileUp className="mr-2 h-4 w-4" />
                    Import recipe
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <div className="px-2 py-2">
                    <p className="mb-1.5 text-xs text-muted-foreground">{t("locale.hint")}</p>
                    <LanguageSwitcher />
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center gap-1">
                <LanguageSwitcher iconOnly />
                <Link to="/auth">
                  <Button variant="earth" size="sm" className="gap-1.5">
                    <User className="h-4 w-4" />
                    Sign in
                  </Button>
                </Link>
              </div>
            )}
          </div>

          <Button
            variant="ghost"
            size="sm"
            className="h-11 w-11 lg:hidden"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>

        {isMenuOpen && (
          <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-primary/10 py-4 animate-slide-in-up lg:hidden">
            <div className="flex flex-col gap-1">
              <Link
                to="/recipes"
                className="flex min-h-12 items-center rounded-md px-2 text-base font-medium hover:bg-primary/5 hover:text-primary"
                onClick={closeMobile}
              >
                {t("nav.recipes")}
              </Link>
              <Link
                to="/atlas"
                className="flex min-h-12 items-center rounded-md px-2 text-base font-medium hover:bg-primary/5 hover:text-primary"
                onClick={closeMobile}
              >
                Atlas
              </Link>
              <Link
                to="/pantry"
                className="flex min-h-12 items-center rounded-md px-2 text-base font-medium hover:bg-primary/5 hover:text-primary"
                onClick={closeMobile}
              >
                {t("nav.pantry")}
              </Link>

              <p className="mt-3 px-1 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Explore
              </p>
              {[...exploreItems, ...exploreMoreItems].map((item) => (
                <Link
                  key={item.href}
                  to={item.href}
                  className="flex min-h-11 items-center rounded-md px-2 text-sm text-muted-foreground hover:bg-primary/5 hover:text-primary"
                  onClick={closeMobile}
                >
                  {item.label}
                </Link>
              ))}

              <p className="mt-3 px-1 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Kitchen
              </p>
              {kitchenItems.map((item) =>
                item.feature ? (
                  <button
                    key={item.href}
                    type="button"
                    className="flex min-h-11 items-center gap-2 rounded-md px-2 text-left text-sm text-muted-foreground hover:bg-primary/5 hover:text-primary"
                    onClick={() => goProtected(item.href, item.feature!)}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </button>
                ) : (
                  <Link
                    key={item.href}
                    to={item.href}
                    className="flex min-h-11 items-center gap-2 rounded-md px-2 text-sm text-muted-foreground hover:bg-primary/5 hover:text-primary"
                    onClick={closeMobile}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                )
              )}
              <Link
                to="/challenges"
                className="flex min-h-11 items-center gap-2 rounded-md px-2 text-sm text-muted-foreground hover:bg-primary/5 hover:text-primary"
                onClick={closeMobile}
              >
                <Trophy className="h-4 w-4" />
                {t("nav.challenges")}
              </Link>
              <Link
                to="/passport"
                className="flex min-h-11 items-center gap-2 rounded-md px-2 text-sm text-muted-foreground hover:bg-primary/5 hover:text-primary"
                onClick={closeMobile}
              >
                <MapPin className="h-4 w-4" />
                {t("nav.passport")}
              </Link>

              {user && (
                <>
                  <p className="mt-3 px-1 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Account
                  </p>
                  <Link
                    to="/my-list"
                    className="flex min-h-11 items-center gap-2 rounded-md px-2 text-sm text-muted-foreground hover:bg-primary/5 hover:text-primary"
                    onClick={closeMobile}
                  >
                    <Heart className="h-4 w-4" />
                    My list
                  </Link>
                  <Link
                    to="/creator-studio"
                    className="flex min-h-11 items-center gap-2 rounded-md px-2 text-sm text-muted-foreground hover:bg-primary/5 hover:text-primary"
                    onClick={closeMobile}
                  >
                    <Sparkles className="h-4 w-4" />
                    Creator studio
                  </Link>
                  <Link
                    to="/submit-recipe"
                    className="flex min-h-11 items-center gap-2 rounded-md px-2 text-sm text-muted-foreground hover:bg-primary/5 hover:text-primary"
                    onClick={closeMobile}
                  >
                    <Upload className="h-4 w-4" />
                    Submit recipe
                  </Link>
                  <Link
                    to="/import-recipe"
                    className="flex min-h-11 items-center gap-2 rounded-md px-2 text-sm text-muted-foreground hover:bg-primary/5 hover:text-primary"
                    onClick={closeMobile}
                  >
                    <FileUp className="h-4 w-4" />
                    Import recipe
                  </Link>
                </>
              )}

              <div className="border-t border-primary/10 px-2 pt-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("locale.hint")}
                </p>
                <LanguageSwitcher />
              </div>

              <div className="flex items-center gap-3 border-t border-primary/10 pt-4">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-11 flex-1"
                  onClick={() => {
                    navigate("/recipes");
                    closeMobile();
                  }}
                >
                  <Search className="mr-2 h-4 w-4" />
                  Search
                </Button>
                {user ? (
                  <Button
                    variant="earth"
                    size="sm"
                    className="h-11 flex-1"
                    onClick={() => {
                      handleSignOut();
                      closeMobile();
                    }}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign out
                  </Button>
                ) : (
                  <Link to="/auth" className="flex-1" onClick={closeMobile}>
                    <Button variant="earth" size="sm" className="h-11 w-full">
                      <User className="mr-2 h-4 w-4" />
                      Sign in
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navigation;
