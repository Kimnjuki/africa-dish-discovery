import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { ACADEMY_LESSONS } from "@/data/academyLessons";
import { GraduationCap } from "lucide-react";

const Academy = () => {
  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title="Cooking Academy | African Kitchen Fundamentals | LadhaQuest"
        description="Short African cooking lessons: mise en place, heat control, pepper bases, ugali texture, fermentation safety, and diaspora grocery strategy."
        keywords="African cooking academy, kitchen fundamentals, how to cook African food, mise en place, ugali tips"
        canonical="https://www.ladhaquest.com/academy"
      />
      <Navigation />
      <main className="container mx-auto max-w-4xl px-4 pb-16 pt-24 sm:px-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Academy" },
          ]}
        />
        <header className="mb-10">
          <h1 className="mb-3 flex items-center gap-3 text-3xl font-bold sm:text-4xl">
            <GraduationCap className="h-9 w-9 text-primary" />
            Cooking Academy
          </h1>
          <p className="text-muted-foreground leading-relaxed">
            Technique lessons that make African recipes succeed on real stoves — from jiko and
            charcoal to gas and electric kitchens abroad.
          </p>
        </header>
        <div className="grid gap-4 sm:grid-cols-2">
          {ACADEMY_LESSONS.map((lesson) => (
            <Link
              key={lesson.slug}
              to={`/academy/${lesson.slug}`}
              className="rounded-lg border p-5 transition-colors hover:border-primary/50"
            >
              <Badge variant="secondary" className="mb-2 capitalize">
                {lesson.category}
              </Badge>
              <h2 className="mb-2 text-lg font-semibold">{lesson.title}</h2>
              <p className="text-sm text-muted-foreground">{lesson.summary}</p>
              <p className="mt-3 text-xs text-muted-foreground">{lesson.minutes} min read</p>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Academy;
