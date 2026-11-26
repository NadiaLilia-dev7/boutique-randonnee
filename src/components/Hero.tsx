function Hero() {
  return (
    <section className="relative overflow-hidden rounded-lg px-8 py-24 text-white">
      <img
        src="/images/hero.jpg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-black/30" />
      <div className="relative">
        <h1 className="text-4xl font-bold">Équipe-toi pour la randonnée</h1>
        <p className="mt-4 text-lg text-gray-200">
          Sacs, chaussures et vestes pour profiter de chaque sentier.
        </p>
      </div>
    </section>
  );
}

export default Hero;
