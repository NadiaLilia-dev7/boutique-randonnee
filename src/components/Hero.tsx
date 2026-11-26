function Hero() {
  return (
    <section className="relative overflow-hidden rounded-2xl px-6 py-20 text-white sm:px-12 sm:py-28">
      <img
        src="/images/hero.jpg"
        alt=""
        fetchPriority="high"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-linear-to-r from-black/70 via-black/40 to-transparent" />
      <div className="relative max-w-xl">
        <p className="text-sm font-semibold tracking-widest text-brand-300 uppercase">
          Nouvelle saison
        </p>
        <h1 className="mt-3 text-4xl font-bold sm:text-5xl">
          Équipe-toi pour la randonnée
        </h1>
        <p className="mt-4 text-lg text-stone-200">
          Sacs, chaussures et vestes pour profiter de chaque sentier.
        </p>
      </div>
    </section>
  );
}

export default Hero;
