export const engines = {
  p5: { label: "p5.js", suffix: ".js" },
  three: { label: "Three.js", suffix: ".three.js" },
};

export const sketchEngine = name => name.endsWith(engines.three.suffix) ? "three" : "p5";

export const threeSamples = {
  prism: "Orbiting Prism",
  "phosphor-tide": "Phosphor Tide",
  "mycelium-mainframe": "Mycelium Mainframe",
  "aurora-array": "Aurora Array",
  "seed-protocol": "Seed Protocol",
  "diatom-relay": "Diatom Relay",
  "signal-murmuration": "Signal Murmuration",
  "pollen-weather": "Pollen Weather",
  "telluric-bloom": "Telluric Bloom",
};
