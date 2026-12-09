import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { track, EVENTS } from "@/lib/analytics";

export function useOnboarding() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const shownTracked = useRef(false);

  useEffect(() => {
    async function checkOnboardingStatus() {
      setIsLoading(true);
      
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session?.user) {
          setIsAuthenticated(false);
          setShowOnboarding(false);
          setIsLoading(false);
          return;
        }

        setIsAuthenticated(true);

        // Check if user has a taste profile
        const { data: tasteProfile } = await supabase
          .from("user_taste_profiles")
          .select("id, training_data_points")
          .eq("user_id", session.user.id)
          .single();

        // Show onboarding if no taste profile exists
        if (!tasteProfile) {
          setShowOnboarding(true);
          if (!shownTracked.current) {
            shownTracked.current = true;
            track(EVENTS.ONBOARDING_SHOWN, { source: "taste_profile_missing" });
          }
        } else {
          setShowOnboarding(false);
        }
      } catch (error) {
        console.error("Error checking onboarding status:", error);
        setShowOnboarding(false);
      } finally {
        setIsLoading(false);
      }
    }

    checkOnboardingStatus();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") {
        checkOnboardingStatus();
      } else if (event === "SIGNED_OUT") {
        setShowOnboarding(false);
        setIsAuthenticated(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const completeOnboarding = () => {
    setShowOnboarding(false);
    track(EVENTS.ONBOARDING_COMPLETED, { source: "taste_onboarding" });
    // Surface personalized picks after taste/skill onboarding
    window.dispatchEvent(new CustomEvent("ladhaquest:recommendations-refresh"));
    requestAnimationFrame(() => {
      const target = document.getElementById("recommendations");
      if (target) {
        const top = target.getBoundingClientRect().top + window.scrollY - 72;
        window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      } else {
        window.location.hash = "recommendations";
      }
    });
  };

  const skipOnboarding = () => {
    setShowOnboarding(false);
    track(EVENTS.ONBOARDING_SKIPPED, { source: "taste_onboarding" });
    // Store skip preference in localStorage to not show again this session
    localStorage.setItem("onboarding_skipped", "true");
  };

  const triggerOnboarding = () => {
    if (isAuthenticated) {
      setShowOnboarding(true);
    }
  };

  return {
    showOnboarding,
    isLoading,
    isAuthenticated,
    completeOnboarding,
    skipOnboarding,
    triggerOnboarding,
  };
}
