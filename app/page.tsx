import Link from "next/link"
import { Snowfall } from "@/components/home/Snowfall"

const QUOTE = {
  russian: "В костре есть утешение, и человек рад посидеть подле него.",
  source: "Джек Лондон, «Развести костёр», 1908",
}

export default function HomePage() {
  return (
    <main className="relative isolate min-h-[100dvh] overflow-hidden bg-deep">
      <picture>
        <source media="(min-width: 768px)" srcSet="/hero-horizontal.jpg" />
        <img
          src="/hero-vertical.jpg"
          alt=""
          aria-hidden
          className="absolute inset-0 -z-10 h-full w-full object-cover"
        />
      </picture>

      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-b from-deep/70 via-deep/40 to-deep/95"
      />

      <Snowfall />

      <div className="mx-auto flex min-h-[100dvh] max-w-2xl flex-col justify-end px-6 pb-6 pt-10 lg:px-8">
        <div className="pb-8">
          <h1 className="font-[family-name:var(--font-heading)] text-[38px] leading-[0.98] tracking-[-0.04em] text-bone sm:text-[52px] lg:text-[64px]">
            Колымский
            <br />
            приключенец
          </h1>

          <p className="mt-4 max-w-[44ch] text-[14px] leading-relaxed text-bone/75 sm:text-[15px]">
            Север не спрашивает, готовы ли вы. Приложение помнит, сколько у вас сил, что осталось
            в рюкзаке и кто не дошёл до последнего привала. Абзацы, крафт и жетон лидера — на
            экране. Огонь, кубики и молчание за столом — ваши.
          </p>

          <blockquote className="mt-8 max-w-[42ch] border-l-2 border-copper/60 pl-4">
            <p className="font-[family-name:var(--font-story)] text-[16px] leading-relaxed text-bone/85 sm:text-[17px]">
              «{QUOTE.russian}»
            </p>
            <footer className="mt-2 text-[11px] uppercase tracking-[0.06em] text-bone/50">
              {QUOTE.source}
            </footer>
          </blockquote>

          <div className="mt-8 space-y-2">
            <Link
              href="/create"
              className="flex h-14 items-center justify-center rounded-[var(--radius-btn)] bg-ice text-[16px] font-medium text-deep transition hover:brightness-105"
            >
              Создать партию
            </Link>

            <Link
              href="/join"
              className="flex h-14 items-center justify-center rounded-[var(--radius-btn)] border border-bone/30 bg-deep/30 text-[16px] text-bone backdrop-blur transition hover:bg-deep/50"
            >
              Войти по коду
            </Link>
          </div>
        </div>

        <p className="text-[11px] leading-relaxed text-bone/45">И. П. Волкова, 2028</p>
      </div>
    </main>
  )
}