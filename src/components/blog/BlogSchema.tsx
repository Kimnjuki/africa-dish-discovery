import { BlogPost } from '@/data/blogPosts';
import { JsonLdArticle } from '@/components/seo/ArticleSchema';
import { useContentDates } from '@/hooks/useContentDates';
import { blogSchema } from '@/lib/articleSchema.mjs';

interface BlogSchemaProps {
  post: BlogPost;
}

export const BlogSchema = ({ post }: BlogSchemaProps) => {
  const { dates, pending } = useContentDates(`/blog/${post.slug}`);
  return <JsonLdArticle schema={blogSchema(post, dates)} pending={pending} />;
};
