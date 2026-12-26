import Head from 'next/head'
import posthog from 'posthog-js'
import styles from '@/styles/Home.module.css'
import SiteShell from '@/components/site-shell'
import { aboutContent, expertiseGroups, featuredProjects, profile, sideProjects } from '@/lib/site-data'
import SocialLinks from '@/components/social-links'

export default function AboutPage({ theme, toggleTheme }) {
  const socialLinks = [
    { name: 'github', href: profile.github, title: 'GitHub' },
    { name: 'linkedin', href: profile.linkedin, title: 'LinkedIn' },
    { name: 'x', href: profile.x, title: 'X / Twitter' },
    { name: 'email', href: `mailto:${profile.email}`, title: 'Email' },
  ]

  return (
    <>
      <Head>
        <title>About | Tom Vellavoor Saji</title>
        <meta
          name="description"
          content="Background, expertise, project highlights, and contact details for Tom Vellavoor Saji."
        />
        <meta property="og:title" content="About | Tom Vellavoor Saji" />
        <meta property="og:description" content="Background, expertise, project highlights, and contact details for Tom Vellavoor Saji." />
        <meta property="og:type" content="profile" />
        <meta property="og:url" content="https://tomvsaji.com/about" />
      </Head>

      <main className={styles.page}>
        <SiteShell theme={theme} toggleTheme={toggleTheme} currentPath="/about">
          <section className={styles.hero}>
            <div className={styles.heroCopy}>
              <p className={styles.kicker}>About</p>
              <h1>{profile.name}</h1>
              <h2>{profile.headline}</h2>
              <p>{aboutContent.bio}</p>
              <p>{aboutContent.workStyle}</p>
              <p className={styles.heroHighlights}>{aboutContent.currentFocus}</p>
              <SocialLinks
                links={socialLinks}
                className={styles.socialLinks}
                iconClassName={styles.socialLinkIcon}
                label="Primary social links"
                location="about_hero"
              />
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <div>
                <p className={styles.sectionKicker}>Expertise</p>
                <h3>Platforms, systems, and tools</h3>
              </div>
            </div>
            <div className={styles.grid}>
              {expertiseGroups.map((group) => (
                <article key={group.title} className={styles.card}>
                  <h4>{group.title}</h4>
                  <ul>
                    {group.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <div>
                <p className={styles.sectionKicker}>Selected work</p>
                <h3>Production systems</h3>
              </div>
            </div>
            <div className={styles.projectList}>
              {featuredProjects.map((project) => (
                <article key={project.title} className={styles.projectCard}>
                  <h4>{project.title}</h4>
                  <ul>
                    {project.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                  <p className={styles.architectureLabel}>Architecture</p>
                  <p className={styles.architecture}>{project.architecture}</p>
                </article>
              ))}
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.grid}>
              <article className={styles.card}>
                <p className={styles.sectionKicker}>Side projects</p>
                <h4>Independent builds</h4>
                <ul>
                  {sideProjects.map((project) => (
                    <li key={project.title}>{project.title}</li>
                  ))}
                </ul>
              </article>
              <article className={styles.card}>
                <p className={styles.sectionKicker}>Credentials</p>
                <h4>Certifications & education</h4>
                <ul>
                  <li>Microsoft Certified: Azure AI Engineer Associate</li>
                  <li>Microsoft Certified: Azure Developer Associate</li>
                  <li>B.E Electrical &amp; Electronics Engineering — Anna University (2020)</li>
                </ul>
              </article>
              <article className={styles.card}>
                <p className={styles.sectionKicker}>Contact</p>
                <h4>Reach out</h4>
                <div className={styles.contactList}>
                  <p>Email: <a href={`mailto:${profile.email}`} onClick={() => posthog.capture('profile_link_clicked', { platform: 'email', location: 'about_contact_text' })}>{profile.email}</a></p>
                  <p>LinkedIn: <a href={profile.linkedin} target="_blank" rel="noreferrer" onClick={() => posthog.capture('profile_link_clicked', { platform: 'linkedin', location: 'about_contact_text' })}>{profile.linkedin.replace('https://', '')}</a></p>
                  <p>GitHub: <a href={profile.github} target="_blank" rel="noreferrer" onClick={() => posthog.capture('profile_link_clicked', { platform: 'github', location: 'about_contact_text' })}>{profile.github.replace('https://', '')}</a></p>
                </div>
                <SocialLinks
                  links={socialLinks}
                  className={styles.socialLinks}
                  iconClassName={styles.socialLinkIcon}
                  label="Contact links"
                  location="about_contact_icons"
                />
              </article>
            </div>
          </section>
        </SiteShell>
      </main>
    </>
  )
}
