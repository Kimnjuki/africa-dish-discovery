import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { NOT_FOUND_DESCRIPTION, NOT_FOUND_LINKS, NOT_FOUND_TITLE } from "@/lib/notFoundLinks.mjs";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PageMeta
        title={NOT_FOUND_TITLE}
        description={NOT_FOUND_DESCRIPTION}
        noIndex
      />
      <Navigation />
      <main className="flex-1 flex items-center justify-center px-6 py-20">
        <div className="text-center space-y-4 max-w-md">
          <h1 className="text-5xl font-bold text-foreground">404</h1>
          <p className="text-lg text-muted-foreground">
            That page does not exist. Try browsing recipes or return home.
          </p>
          <ul className="flex flex-wrap items-center justify-center gap-3">
            {NOT_FOUND_LINKS.map((link, i) => (
              <li key={link.href}>
                <Link
                  to={link.href}
                  className={`inline-block px-4 py-2 rounded-md ${i === 0 ? "bg-primary text-primary-foreground" : "border border-border"}`}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default NotFound;
