export function hashSeedToUint32(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * PRNG determinístico (Mulberry32) com estado serializável.
 * Substitui completamente Math.random() em src/core/.
 */
export class SeededRNG {
  private state: number;

  constructor(seedOrState: string | number) {
    this.state =
      typeof seedOrState === 'string'
        ? hashSeedToUint32(seedOrState)
        : seedOrState >>> 0;
  }

  public getState(): number {
    return this.state >>> 0;
  }

  public setState(state: number): void {
    this.state = state >>> 0;
  }

  /** Retorna float determinístico em [0, 1). */
  public next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Retorna inteiro inclusivo em [min, max]. */
  public int(min: number, max: number): number {
    if (max < min) {
      throw new Error(`Intervalo inválido em SeededRNG.int: [${min}, ${max}]`);
    }
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  /** Retorna true com probabilidade p em [0, 1]. */
  public chance(probability: number): boolean {
    return this.next() < probability;
  }

  /** Escolhe um elemento de um array não vazio. */
  public pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new Error('SeededRNG.pick recebeu lista vazia');
    }
    const index = this.int(0, items.length - 1);
    return items[index] as T;
  }
}
