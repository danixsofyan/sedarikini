import { ArticleCard, type ArticleSummary } from './article-card'
import { Slider } from './slider'

export function ArticleSlider({ posts }: { posts: ArticleSummary[] }) {
  return (
    <Slider item="Artikel">
      {posts.map((post) => (
        <ArticleCard
          key={post.slug}
          post={post}
          heading="h3"
          sizes="(min-width: 640px) 33vw, 80vw"
          className="w-[80%] shrink-0 snap-start sm:w-[calc((100%-2rem)/3)]"
        />
      ))}
    </Slider>
  )
}
