import { Link } from 'react-router-dom';
import { CONFIG } from '../lib/config';

export function Footer() {
  return (
    <div className="mt-16 px-4 pt-6">
      <footer className="mx-auto w-full max-w-[1350px] overflow-hidden rounded-tl-3xl rounded-tr-3xl bg-[#131314] px-4 pt-8 text-white sm:px-8 md:px-16 lg:px-28 lg:pt-12">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 md:gap-12 lg:grid-cols-6">
          <div className="space-y-6 lg:col-span-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 font-[family-name:var(--font-heading)] text-xl font-extrabold tracking-tight text-white"
            >
              <span className="rounded-lg bg-[var(--pri)] px-2.5 py-1 text-base font-extrabold text-[var(--on)]">
                YP
              </span>
              <span>YvngProf Donghua</span>
            </Link>

            <p className="max-w-96 text-sm/6 text-neutral-300">
              YvngProf Donghua is an independent guide. It does not host or store any video files.
              Series data and artwork come from AniList and belong to their respective owners.
            </p>

            <div className="flex gap-5 text-white md:gap-6">
              {/* X (Twitter) */}
              <a href={CONFIG.TELEGRAM} aria-label="X (Twitter)" className="text-white hover:text-gray-300">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
                </svg>
              </a>
              {/* GitHub */}
              <a href="https://github.com" target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="text-white hover:text-gray-300">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
                  <path d="M9 18c-4.51 2-5-2-7-2" />
                </svg>
              </a>
              {/* LinkedIn */}
              <a href="#" aria-label="LinkedIn" className="text-white hover:text-gray-300">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                  <rect width="4" height="12" x="2" y="9" />
                  <circle cx="4" cy="4" r="2" />
                </svg>
              </a>
              {/* YouTube */}
              <a href="#" aria-label="YouTube" className="text-white hover:text-gray-300">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
                  <path d="m10 15 5-3-5-3z" />
                </svg>
              </a>
              {/* Instagram */}
              <a href={CONFIG.WHATSAPP} aria-label="Instagram" className="text-white hover:text-gray-300">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 items-start gap-8 md:grid-cols-3 md:gap-12 lg:col-span-3 lg:gap-20">
            {/* Browse */}
            <div>
              <h3 className="mb-4 text-sm font-medium text-white">Browse</h3>
              <ul className="space-y-3 text-sm text-neutral-300">
                <li>
                  <Link to="/" className="hover:text-neutral-400">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/donghua" className="hover:text-neutral-400">
                    All Series
                  </Link>
                </li>
                <li>
                  <Link to="/discover" className="hover:text-neutral-400">
                    Discover
                  </Link>
                </li>
                <li>
                  <Link to="/schedule" className="hover:text-neutral-400">
                    Release Schedule
                  </Link>
                </li>
              </ul>
            </div>

            {/* Account */}
            <div>
              <h3 className="mb-4 text-sm font-medium text-white">Account</h3>
              <ul className="space-y-3 text-sm text-neutral-300">
                <li>
                  <Link to="/mylist" className="hover:text-neutral-400">
                    My List
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-neutral-400">
                    Log in
                  </Link>
                </li>
                <li>
                  <Link to="/signup" className="hover:text-neutral-400">
                    Sign up
                  </Link>
                </li>
              </ul>
            </div>

            {/* Legal & Info */}
            <div className="col-span-2 md:col-span-1">
              <h3 className="mb-4 text-sm font-medium text-white">Info</h3>
              <ul className="space-y-3 text-sm text-neutral-300">
                <li>
                  <Link to="/about" className="hover:text-neutral-400">
                    About
                  </Link>
                </li>
                <li>
                  <Link to="/about#privacy" className="hover:text-neutral-400">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/about#copyright" className="hover:text-neutral-400">
                    Copyright
                  </Link>
                </li>
                <li>
                  <Link to="/about#contact" className="hover:text-neutral-400">
                    Contact Us
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-12 flex max-w-7xl items-center justify-between border-t border-neutral-700 pt-4">
          <p className="text-sm text-neutral-400">© 2026 YvngProf Donghua</p>
          <p className="text-sm text-neutral-400">All rights reserved.</p>
        </div>

        <div className="relative">
          <div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto h-full max-h-64 w-full max-w-3xl rounded-full bg-green-500 blur-[170px]" />
          <h3 className="mt-6 text-center text-[clamp(3rem,14vw,13rem)] font-extrabold leading-[0.75] text-transparent [-webkit-text-stroke:1px_#0D542B]">
            Donghua
          </h3>
        </div>
      </footer>
    </div>
  );
}
