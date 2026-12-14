import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { CookieSettingsButton } from "@/components/CookieConsent";
import { HubSeoContent } from "@/components/seo/HubSeoContent";

const PrivacyPolicy = () => {
  const lastUpdated = "December 15, 2026";

  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title="Privacy Policy | LadhaQuest"
        description="How LadhaQuest collects, uses, and protects personal information, including cookies, analytics, and Google advertising."
        keywords="privacy policy, data protection, GDPR, CCPA, cookies, AdSense, LadhaQuest"
        canonical="https://www.ladhaquest.com/privacy-policy"
      />

      <Navigation />

      <main className="container mx-auto max-w-4xl px-6 py-16">
        <h1 className="mb-2 text-4xl font-bold text-foreground">Privacy Policy</h1>
        <p className="mb-8 text-muted-foreground">Last Updated: {lastUpdated}</p>

        <div className="prose prose-lg max-w-none space-y-8">
          <section>
            <h2 className="mb-4 text-2xl font-semibold text-foreground">1. Who we are</h2>
            <p className="leading-relaxed text-muted-foreground">
              LadhaQuest (`https://www.ladhaquest.com`) is an African recipe discovery platform
              operated by the LadhaQuest team from Nairobi, Kenya. Primary contact:{" "}
              <a href="mailto:hello@ladhaquest.com" className="text-primary hover:underline">
                hello@ladhaquest.com
              </a>
              . Privacy requests:{" "}
              <a href="mailto:privacy@ladhaquest.com" className="text-primary hover:underline">
                privacy@ladhaquest.com
              </a>
              . A full registered business name and street address will be published here when
              filings exist; until then, Nairobi, Kenya plus email are the official contact details
              for privacy and legal notices.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-semibold text-foreground">2. Information we collect</h2>
            <p className="leading-relaxed text-muted-foreground">
              We collect information you provide (account email/name, contact form messages,
              newsletter signup, pantry/meal-plan data you save) and information collected
              automatically (device/browser data, approximate location if you allow it, and cookie
              identifiers described below).
            </p>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-muted-foreground">
              <li>Account and profile preferences</li>
              <li>Recipe interactions (saves, cook mode, ratings/reviews you submit)</li>
              <li>Pantry and shopping-list data you enter</li>
              <li>Diagnostics and analytics events when you consent</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-semibold text-foreground">3. Cookies & similar tech</h2>
            <p className="leading-relaxed text-muted-foreground">
              We use essential cookies for sign-in and security. Optional analytics, personalization,
              and marketing cookies are controlled by Cookie Settings (footer) and only set after
              consent where required. Full details:{" "}
              <Link to="/cookies" className="text-primary hover:underline">
                Cookie Policy
              </Link>
              . Manage preferences anytime:{" "}
              <span className="inline-flex align-middle">
                <CookieSettingsButton />
              </span>
              .
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-semibold text-foreground">
              4. Advertising & Google AdSense
            </h2>
            <p className="leading-relaxed text-muted-foreground">
              LadhaQuest may display third-party advertisements, including Google AdSense, on
              content pages to support the platform. When advertising is enabled:
            </p>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-muted-foreground">
              <li>
                Third-party vendors, including Google, use cookies to serve ads based on a
                user&apos;s prior visits to your website or other websites.
              </li>
              <li>
                Google&apos;s use of advertising cookies enables it and its partners to serve ads
                to your users based on their visit to this site and/or other sites on the Internet.
              </li>
              <li>
                Users may opt out of personalized advertising by visiting{" "}
                <a
                  href="https://www.google.com/settings/ads"
                  className="text-primary hover:underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Google Ads Settings
                </a>
                . Alternatively, you can opt out of some third-party vendors&apos; use of cookies for
                personalized advertising by visiting{" "}
                <a
                  href="https://www.aboutads.info/choices/"
                  className="text-primary hover:underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  www.aboutads.info
                </a>
                .
              </li>
              <li>
                Marketing cookies are off by default until you Accept All or enable Marketing in
                Cookie Settings. The AdSense client library may load for verification and ad
                delivery; personalized ads require Marketing consent. Without that consent we
                request non-personalized ads where supported and hide optional in-content ad units.
              </li>
            </ul>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Learn how Google uses data when you use our partners&apos; sites or apps:{" "}
              <a
                href="https://policies.google.com/technologies/partner-sites"
                className="text-primary hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                How Google uses information from sites or apps that use our services
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-semibold text-foreground">5. Subprocessors & retention</h2>
            <p className="leading-relaxed text-muted-foreground">
              We process account and content data with Supabase (database, auth, storage). We may
              use email providers for transactional or newsletter messages. Analytics vendors (for
              example Google Analytics / GTM, Plausible) run only with analytics consent. Advertising
              vendors (Google) run only when ads are enabled and marketing consent is granted.
              Account data is retained while your account remains active. Contact and newsletter
              records are retained until you request deletion or unsubscribe.
            </p>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Export or delete your data via{" "}
              <Link to="/download-my-data" className="text-primary hover:underline">
                Download my data
              </Link>{" "}
              or email privacy@ladhaquest.com.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-semibold text-foreground">6. How we use data</h2>
            <ul className="list-disc space-y-2 pl-5 text-muted-foreground">
              <li>Operate recipes, pantry, meal planning, and cook tools</li>
              <li>Improve reliability, safety, and content quality</li>
              <li>Measure traffic (with consent)</li>
              <li>Serve and measure advertising (with consent, when enabled)</li>
              <li>Respond to support, corrections, and partnership requests</li>
            </ul>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              <strong className="text-foreground">We do not sell your personal data.</strong>
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-semibold text-foreground">7. GDPR / CCPA rights</h2>
            <p className="leading-relaxed text-muted-foreground">
              If you are in the EEA/UK or California, you may have rights to access, correct, delete,
              restrict, port, or object to certain processing. Contact privacy@ladhaquest.com. You
              may also manage cookie consent via Cookie Settings.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-semibold text-foreground">8. Children</h2>
            <p className="leading-relaxed text-muted-foreground">
              LadhaQuest is not directed to children under 13. We do not knowingly collect personal
              information from children under 13. If we learn we have, we will delete it.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-semibold text-foreground">9. Affiliate links</h2>
            <p className="leading-relaxed text-muted-foreground">
              Some retailer links may be affiliate links (`rel=&quot;sponsored&quot;`). Commissions do
              not change prices you pay. See also our Terms of Service.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-semibold text-foreground">10. Changes</h2>
            <p className="leading-relaxed text-muted-foreground">
              We may update this policy and will revise the &quot;Last Updated&quot; date above.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-semibold text-foreground">11. Contact</h2>
            <p className="leading-relaxed text-muted-foreground">
              Privacy:{" "}
              <a href="mailto:privacy@ladhaquest.com" className="text-primary hover:underline">
                privacy@ladhaquest.com
              </a>
              . General:{" "}
              <a href="mailto:hello@ladhaquest.com" className="text-primary hover:underline">
                hello@ladhaquest.com
              </a>
              . Or use our{" "}
              <Link to="/contact" className="text-primary hover:underline">
                Contact
              </Link>{" "}
              form.
            </p>
          </section>
        </div>
        <HubSeoContent path="/privacy-policy" hideHeading />
      </main>

      <Footer />
    </div>
  );
};

export default PrivacyPolicy;
