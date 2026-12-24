import Head from 'next/head'
import Link from 'next/link'
import posthog from 'posthog-js'
import styles from '@/styles/Home.module.css'
import { getAllBlogPosts } from '@/lib/blog'
import SiteShell from '@/components/site-shell'

export default function BlogIndexPage({ posts, theme, toggleTheme }) {
  return (
    <>
      <Head>
        <title>Writing | Tom Vellavoor Saji</title>
        <meta
          name="description"
          content="Articles on AI engineering, agentic systems, and production-grade LLM platforms."
        />
        <meta property="og:title" content="Writing | Tom Vellavoor Saji" />
        <meta property="og:description" content="Articles on AI engineering, agentic systems, and production-grade LLM platforms." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://tomvsaji.com/blogs" />
      </Head>

      <main className={styles.page}>
        <SiteShell theme={theme} toggleTheme={toggleTheme} currentPath="/blogs">
          <section className={styles.hero}>
            <div className={styles.heroCopy}>
              <p className={styles.kicker}>Writing</p>
              <h1>Articles and notes</h1>
              <p>
                Essays, field notes, and practical write-ups on AI engineering, agent systems,
                and building production-ready LLM products.
              </p>
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.grid}>
              {posts.map((post) => (
                <article key={post.slug} className={styles.card}>
                  <p className={styles.postLabel}>{post.publishedAt}</p>
                  <h2>{post.title}</h2>
                  <p>{post.description}</p>
                  <Link href={`/blogs/${post.slug}`} onClick={() => posthog.capture('blog_post_selected', { post_slug: post.slug, location: 'blog_index' })}>Read post</Link>
                </article>
              ))}
            </div>
          </section>
        </SiteShell>
      </main>
    </>
  )
}

export function getStaticProps() {
  return {
    props: {
      posts: getAllBlogPosts(),
    },
  }
}
