import { Mail } from 'lucide-react';
import { Button } from '../components/ui/button';

export function AboutPage() {
  const email = 'ypdonghua@gmail.com';

  return (
    <div className="mx-auto max-w-[760px] px-5 pb-12 pt-16 min-[701px]:pt-8">
      <h1 className="mb-2 font-[family-name:var(--font-heading)] text-[clamp(28px,4vw,36px)] font-extrabold leading-[1.15]">
        About YvngProf Donghua
      </h1>
      <p className="text-sm text-[var(--mute)]">Last updated: November 29, 2026</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {[
          ['about-info', 'About'],
          ['privacy', 'Privacy'],
          ['copyright', 'Copyright'],
          ['contact', 'Contact'],
        ].map(([id, label]) => (
          <Button
            key={id}
            type="button"
            variant="chip"
            onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })}
          >
            {label}
          </Button>
        ))}
      </div>

      <section id="about-info" className="mt-8 border-t border-[var(--line)] pt-6">
        <h2 className="mb-2 font-[family-name:var(--font-heading)] text-2xl font-extrabold">
          About
        </h2>
        <p className="text-[var(--ink)]">
          YvngProf Donghua is an independent guide to donghua (Chinese animation). It helps fans see
          when new episodes are coming out, find out about hundreds of series, and get to the
          official places to watch them.
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-[var(--ink)]">
          <li>
            <b>Release schedule:</b> countdowns for the next episode of airing series, shown in your
            local time.
          </li>
          <li>
            <b>Series pages:</b> synopsis, genres, scores, and links to official streaming platforms.
          </li>
          <li>
            <b>Episodes:</b> some episodes are embedded from the platform that published them, such
            as YouTube, Vimeo or Dailymotion. The video is played by that platform and is not stored
            on this site.
          </li>
        </ul>
        <p className="mt-3 text-[var(--ink)]">
          Series information and artwork come from{' '}
          <a
            href="https://anilist.co"
            target="_blank"
            rel="noopener nofollow noreferrer"
            className="text-[var(--pri)] underline"
          >
            AniList
          </a>
          . All titles, images and trademarks belong to their respective owners. This site is run by
          YvngProf and is not affiliated with any studio, publisher or streaming service.
        </p>
      </section>

      <section id="privacy" className="mt-8 border-t border-[var(--line)] pt-6">
        <h2 className="mb-2 font-[family-name:var(--font-heading)] text-2xl font-extrabold">
          Privacy
        </h2>
        <p>We try to collect as little as possible. Here is what happens to your data.</p>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>
            <b>Browsing without an account:</b> we do not ask for your name or email. Your browser
            may store small settings and your watch progress on your own device (local storage).
          </li>
          <li>
            <b>If you create an account:</b> we store your email address and sign-in details with
            our account provider, Supabase. We also save the data that makes the features work, such
            as your watchlist and the episodes you have watched, and link it to your account.
          </li>
          <li>
            <b>Third-party services:</b> your browser contacts AniList to load series data and
            images. When you play an embedded video, the platform that hosts it (for example
            YouTube) may set cookies and collect usage data under its own privacy policy. Your
            device address (IP address) is visible to these services, as it is on any website.
          </li>
          <li>
            <b>What we do not do:</b> we do not sell your personal data, and we do not run
            advertising on this site at this time.
          </li>
          <li>
            <b>Hosting:</b> the site is hosted on GitHub Pages, which may keep standard server logs.
          </li>
        </ul>
        <p className="mt-3">
          <b>Your choices:</b> you can clear your browser&apos;s site data at any time. To ask for
          your account and saved data to be deleted, or to ask what we hold about you, email us
          using the address in the{' '}
          <button
            type="button"
            onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
            className="text-[var(--pri)] underline"
          >
            Contact
          </button>{' '}
          section from the email address you signed up with.
        </p>
        <p className="mt-3">
          This site is meant for a general audience and is not directed at children under 13. If
          this privacy notice changes in a meaningful way, we will update the date at the top of
          this page.
        </p>
      </section>

      <section id="copyright" className="mt-8 border-t border-[var(--line)] pt-6">
        <h2 className="mb-2 font-[family-name:var(--font-heading)] text-2xl font-extrabold">
          Copyright and takedown requests
        </h2>
        <p>
          We respect the rights of creators and publishers. This site does not host video files.
          Embedded videos are played from the platform that published them, and we aim to link only
          to official or properly licensed sources.
        </p>
        <p className="mt-3">
          If you own or represent the rights to something shown on this site, and you want it
          removed, please email us with:
        </p>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5">
          <li>Your name, your role, and a way to contact you.</li>
          <li>A description of the work you say has been infringed.</li>
          <li>The exact web address (URL) of each page on this site you want us to review.</li>
          <li>
            A statement that you believe in good faith that the use is not authorised by the owner,
            its agent, or the law.
          </li>
          <li>
            A statement that the information in your notice is accurate, and that you are the owner
            or authorised to act for the owner.
          </li>
        </ol>
        <div className="my-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3.5 text-sm">
          Send takedown requests to{' '}
          <a href={`mailto:${email}`} className="font-semibold text-[var(--pri)] underline">
            {email}
          </a>{' '}
          with the subject line &quot;Takedown request&quot;. We review each request and act on valid
          ones as quickly as we can.
        </div>
        <p>
          If a video on this site does not play or looks wrong, please tell us the page address and
          we will check it.
        </p>
      </section>

      <section id="contact" className="mt-8 border-t border-[var(--line)] pt-6">
        <h2 className="mb-2 font-[family-name:var(--font-heading)] text-2xl font-extrabold">
          Contact
        </h2>
        <p>
          For questions, corrections, broken video reports, privacy requests or takedown notices,
          email:
        </p>
        <div className="my-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3.5">
          <a
            href={`mailto:${email}`}
            className="inline-flex items-center gap-2 font-bold text-[var(--pri)] underline"
          >
            <Mail className="h-4 w-4" />
            <span>{email}</span>
          </a>
        </div>
        <p className="text-sm text-[var(--mute)]">
          Please include the web address of the page you are writing about. We aim to reply within
          a few days.
        </p>
      </section>
    </div>
  );
}
