import type { Metadata } from "next";
import PillNav from "@/components/PillNav";
import BigFooter from "@/components/BigFooter";

// Personal app: reachable by link, kept out of search results and the sitemap.
export const metadata: Metadata = {
  title: "Road to X5 — Android app",
  description: "Personal goal tracker: trading journal, money, habits and a daily smile, all the way to the X5.",
  alternates: { canonical: "/apps/road-to-x5/" },
  robots: { index: false, follow: false },
};

const APK_URL =
  "https://github.com/kenikiara/kendesigners-studio/releases/download/road-to-x5-latest/road-to-x5.apk";

const features = [
  ["💵", "Net Cash meter", "Only money you can withdraw today counts. Payouts in, expenses and reinvestment out."],
  ["📈", "Trading journal", "Challenge, funded and personal accounts. Before/after charts, setup, feelings, lessons."],
  ["🎉", "Milestones", "$1K → $10K → $20K → $50K → $100K, each one celebrated."],
  ["📜", "Payout certificates", "Every payout with its certificate, and income totals over 7 to 90 days."],
  ["💧", "Body & mind", "Water, workouts, reading, prayer. Daily reminders that work offline."],
  ["😀", "Smile every day", "Live selfie morning and evening. No selfie, no Success Day."],
];

const steps = [
  "Tap Download on your Android phone.",
  "Open the downloaded road-to-x5.apk.",
  'If asked, allow "Install unknown apps" for your browser, then tap Install.',
  "Open Road to X5, turn on reminders in Settings, and take your first smile.",
];

export default function RoadToX5() {
  return (
    <div className="p-2 md:p-3">
      <PillNav />
      <main className="mx-auto max-w-3xl px-4 py-24 md:py-32">
        <p className="inline-flex items-center gap-2 rounded-full bg-yellow/10 border border-yellow/25 text-yellow px-4 py-1.5 text-xs font-bold">
          Android · free · offline
        </p>
        <h1 className="mt-6 text-5xl md:text-7xl font-extrabold tracking-tight">Road to X5</h1>
        <p className="mt-5 text-lg text-muted max-w-xl">
          A 90-day goal tracker built for one target: $100,000 in cash and a BMW X5. Trades, payouts,
          expenses, habits and a daily smile, all in one app that keeps everything on the phone.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <a href={APK_URL} className="px-8 py-4 rounded-full bg-blue text-white font-bold hover:bg-violet transition-colors">
            Download APK
          </a>
          <a
            href="https://github.com/kenikiara/kendesigners-studio/tree/main/apps/road-to-x5"
            className="px-8 py-4 rounded-full border border-white/15 font-bold text-white/85 hover:bg-panel transition-colors"
          >
            Source code
          </a>
        </div>

        <section className="mt-20 grid gap-4 sm:grid-cols-2">
          {features.map(([icon, title, body]) => (
            <div key={title} className="rounded-2xl bg-panel border border-white/10 p-6">
              <div className="text-3xl" aria-hidden="true">{icon}</div>
              <h2 className="mt-3 font-bold text-lg">{title}</h2>
              <p className="mt-1 text-sm text-muted">{body}</p>
            </div>
          ))}
        </section>

        <section className="mt-20">
          <h2 className="text-3xl font-extrabold">Install</h2>
          <ol className="mt-6 space-y-3">
            {steps.map((s, i) => (
              <li key={s} className="flex gap-4 rounded-2xl bg-panel border border-white/10 p-5">
                <span className="font-extrabold text-yellow">{i + 1}</span>
                <span className="text-white/85">{s}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-muted">
            Updating: download again and install over the old version. Your data stays. Not on Google Play on
            purpose: the app is installed straight from here. Your data never leaves your phone unless you
            export a backup.
          </p>
        </section>
      </main>
      <BigFooter />
    </div>
  );
}
