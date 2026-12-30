import { Link, useParams } from "react-router-dom";
import Navigation from "@/components/Navigation";
import { ArticleSchema } from "@/components/seo/ArticleSchema";
import { UpdatedDate } from "@/components/seo/ContentDates";
import { RelatedLinks } from "@/components/seo/RelatedLinks";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { getAcademyLesson } from "@/data/academyLessons";
import { seoTitle } from "@/lib/seoTitle.mjs";
import { lessonNeighbours } from "@/lib/relatedLinks.mjs";
import NotFound from "@/pages/NotFound";

const AcademyLesson = () => {
  const { slug } = useParams<{ slug: string }>();
  const lesson = slug ? getAcademyLesson(slug) : null;
  if (!lesson) return <NotFound />;

  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title={seoTitle(lesson.title, lesson.seoTitle)}
        description={lesson.summary}
        canonical={`https://www.ladhaquest.com/academy/${lesson.slug}`}
      />
      <ArticleSchema path={`/academy/${lesson.slug}`} headline={lesson.title} description={lesson.summary} />
      <Navigation />
      <main className="container mx-auto max-w-3xl px-4 pb-16 pt-24 sm:px-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Academy", href: "/academy" },
            { label: lesson.title },
          ]}
        />
        <h1 className="mb-4 text-3xl font-bold">{lesson.title}</h1>
        <p className="mb-8 text-muted-foreground">{lesson.summary}</p>
        <UpdatedDate path={`/academy/${lesson.slug}`} className="-mt-6 mb-8 text-sm text-muted-foreground" />
        {lesson.body.map((p) => (
          <p key={p.slice(0, 40)} className="mb-4 leading-relaxed text-foreground">
            {p}
          </p>
        ))}
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold">Practice next</h2>
          <ul className="space-y-2">
            {lesson.relatedPaths.map((l) => (
              <li key={l.href}>
                <Link to={l.href} className="text-primary hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <RelatedLinks path={`/academy/${lesson.slug}`} />
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold">More lessons</h2>
          <ul className="space-y-2">
            {lessonNeighbours(lesson.slug).map((l) => (
              <li key={l.href}>
                <Link to={l.href} className="text-primary hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default AcademyLesson;
