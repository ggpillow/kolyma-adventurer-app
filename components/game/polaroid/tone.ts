const TONES: [string, string][] = [
  ['#46545b', '#1b2328'],
  ['#544a3f', '#221d19'],
  ['#3f4d45', '#19211d'],
  ['#4d4148', '#211b1f'],
  ['#414a5a', '#1a1f28'],
  ['#55503f', '#24211a'],
]

export function toneOf(seed: string): [string, string] {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return TONES[hash % TONES.length]
}

export function toneGradient(seed: string): string {
  const [light, dark] = toneOf(seed)
  return `radial-gradient(120% 90% at 50% 20%, ${light} 0%, ${dark} 100%)`
}
