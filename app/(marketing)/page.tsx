export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-6 py-20">
      <p className="mb-4 text-sm font-semibold tracking-[0.2em] text-brand uppercase">Your club. Your pitch.</p>
      <h1 className="max-w-3xl text-5xl leading-none font-bold tracking-tight sm:text-7xl">
        Every match, every player, one home.
      </h1>
      <p className="mt-6 max-w-xl text-lg text-muted">
        PitchClub gives eFootball clubs a place to organize matches, track player progress, and share their story.
      </p>
      <div className="mt-9 flex flex-wrap gap-3">
        <a className="rounded-xl bg-brand px-5 py-3 font-semibold text-white" href="#get-started">Create your club</a>
        <a className="rounded-xl border px-5 py-3 font-semibold" href="#features">Explore PitchClub</a>
      </div>
      <div className="mt-16 grid gap-4 sm:grid-cols-3" id="features">
        {["Match records", "Player development", "A club site of your own"].map((feature) => (
          <section className="rounded-xl border bg-surface p-5" key={feature}>
            <h2 className="text-xl">{feature}</h2>
            <p className="mt-2 text-sm text-muted">One clear workspace for your club and its community.</p>
          </section>
        ))}
      </div>
    </main>
  );
}
