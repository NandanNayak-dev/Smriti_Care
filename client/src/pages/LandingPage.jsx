import { Link } from 'react-router-dom';
import appIcon from '@/appicon.png';
export default function LandingPage() {
    return (<main className="min-h-dvh bg-paper50 text-ink950">
      <nav className="sticky top-0 z-40 border-b border-line200 bg-paper50/95 backdrop-blur-sm">
        <div className="mx-auto flex min-h-18 max-w-6xl items-center justify-between px-5 py-3 md:px-8">
          <span className="flex items-center gap-2.5 text-2xl font-semibold tracking-tight">
            <img src={appIcon} alt="" className="h-7 w-7"/>
            SmritiCare
          </span>
          <Link to="/login" className="inline-flex min-h-12 items-center justify-center rounded-control bg-terra600 px-5 text-base font-bold text-paper50 transition-colors hover:bg-terra700">
            Get started
          </Link>
        </div>
      </nav>

      <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-16 md:px-8 lg:grid-cols-2 lg:py-24">
        <div>
          <h1 className="max-w-[14ch] text-[2.75rem] font-medium leading-[1.05] tracking-tight md:text-[3.75rem]">
            Gentle daily care for mild dementia.
          </h1>
          <p className="mt-6 max-w-[42ch] text-xl leading-relaxed text-ink700">
            Simple memory games, spoken reminders, and an easy view for the family. Designed to support
            people living with mild dementia and the loved ones who care for them.
          </p>
          <div className="mt-9 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Link to="/login" className="inline-flex min-h-14 items-center justify-center rounded-control bg-terra600 px-8 text-lg font-bold text-paper50 transition-colors hover:bg-terra700">
              Get started
            </Link>
            <span className="text-base text-ink700">Set up takes about five minutes.</span>
          </div>
        </div>

        <div className="flex justify-center lg:justify-end">
          <div className="w-full max-w-sm rounded-[1.75rem] border border-line200 bg-surface-card p-6 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-base font-medium text-ink950">
                <img src={appIcon} alt="" className="h-5 w-5"/>
                SmritiCare
              </span>
              <span className="text-sm font-bold text-ink700 underline underline-offset-4">Caregiver</span>
            </div>
            <p className="mt-6 text-3xl font-medium text-ink950">Hello, Maya</p>
            <p className="mt-2 text-lg font-bold text-ink950">Today&apos;s Care</p>
            <p className="text-lg text-ink700">12 day streak</p>
            <div className="mt-5 flex min-h-14 items-center justify-center rounded-control bg-terra600 text-lg font-bold text-paper50">
              Ask SmritiCare
            </div>
          </div>
        </div>
      </section>
    </main>);
}
