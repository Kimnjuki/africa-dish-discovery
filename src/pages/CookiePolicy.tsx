import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { CookieSettingsButton } from "@/components/CookieConsent";
import { HubSeoContent } from "@/components/seo/HubSeoContent";

const CookiePolicy = () => {
  const lastUpdated = "December 15, 2026";

  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title="Cookie Policy | LadhaQuest"
        description="How LadhaQuest uses cookies and similar technologies for essential features, analytics, and advertising (including Google AdSense)."
        keywords="cookie policy, cookies, AdSense, privacy, LadhaQuest"
        canonical="https://www.ladhaquest.com/cookies"
      />
      <Navigation />
      <main className="container mx-auto max-w-4xl px-6 py-16">
        <h1 className="mb-2 text-4xl font-bold text-foreground">Cookie Policy</h1>
        <p className="mb-8 text-muted-foreground">Last Updated: {lastUpdated}</p>

        <div className="prose prose-lg max-w-none space-y-8">
          <section>
            <h2 className="mb-4 text-2xl font-semibold text-foreground">1. What are cookies?</h2>
            <p className="leading-relaxed text-muted-foreground">
              Cookies are small text files stored on your device when you visit a website. We also
              use similar technologies such as local storage for preferences and session state.
              This policy explains what we use and how you can control it.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-semibold text-foreground">2. Cookie categories we use</h2>
            <ul className="mt-4 list-disc space-y-3 pl-5 text-muted-foreground">
              <li>
                <strong className="text-foreground">Necessary</strong> — authentication, security,
                load balancing, and remembering your cookie choices. These cannot be turned off.
              </li>
              <li>
                <strong className="text-foreground">Analytics</strong> — help us understand traffic
                and feature usage (for example Google Analytics / GTM and Plausible) only after you
                opt in.
              </li>
              <li>
                <strong className="text-foreground">Marketing / advertising</strong> — used to serve
                and measure ads (including Google AdSense) when advertising is enabled and you opt
                in. See Section 3.
              </li>
              <li>
                <strong className="text-foreground">Personalization</strong> — optional preferences
                such as unit systems or onboarding state that improve your cook experience.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-semibold text-foreground">
              3. Advertising cookies (Google AdSense)
            </h2>
            <p className="leading-relaxed text-muted-foreground">
              When advertising is active on LadhaQuest and you enable Marketing cookies, third-party
              vendors including Google may use cookies to serve ads based on your prior visits to
              this site and/or other sites on the Internet. Google&apos;s use of advertising cookies
              enables it and its partners to serve ads based on your visit to this site and/or other
              sites.
            </p>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              You can opt out of personalized advertising by visiting{" "}
              <a
                href="https://www.google.com/settings/ads"
                className="text-primary hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                Google Ads Settings
              </a>{" "}
              or{" "}
              <a
                href="https://www.aboutads.info/choices/"
                className="text-primary hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                www.aboutads.info
              </a>
              . You can also reject Marketing cookies in our Cookie Settings. The AdSense client
              library may still load for verification and ad delivery; without Marketing consent we
              request non-personalized ads where supported and do not show optional in-content units.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-semibold text-foreground">4. How to manage cookies</h2>
            <p className="leading-relaxed text-muted-foreground">
              Use{" "}
              <span className="inline-flex align-middle">
                <CookieSettingsButton />
              </span>{" "}
              (also in the site footer), or your browser settings to block/delete cookies. Blocking
              necessary cookies may break sign-in and some tools. Details are also in our{" "}
              <Link to="/privacy-policy" className="text-primary hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-semibold text-foreground">5. Contact</h2>
            <p className="leading-relaxed text-muted-foreground">
              Questions about cookies:{" "}
              <a href="mailto:privacy@ladhaquest.com" className="text-primary hover:underline">
                privacy@ladhaquest.com
              </a>
              .
            </p>
          </section>
        </div>
        <HubSeoContent path="/cookies" hideHeading />
      </main>
      <Footer />
    </div>
  );
};

export default CookiePolicy;
