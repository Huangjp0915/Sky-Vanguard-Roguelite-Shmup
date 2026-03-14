export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color?: string;
  radius?: number;
  type?: 'shockwave' | 'warning' | 'normal';
}

export class ParticlePool {
  private pool: Particle[] = [];
  private active: Particle[] = [];

  create(x: number, y: number, vx: number, vy: number, life: number, maxLife: number, options?: Partial<Particle>): Particle {
    let particle: Particle;
    
    if (this.pool.length > 0) {
      particle = this.pool.pop()!;
    } else {
      particle = {} as Particle;
    }

    particle.x = x;
    particle.y = y;
    particle.vx = vx;
    particle.vy = vy;
    particle.life = life;
    particle.maxLife = maxLife;
    particle.color = options?.color;
    particle.radius = options?.radius;
    particle.type = options?.type ?? 'normal';

    this.active.push(particle);
    return particle;
  }

  release(particle: Particle): void {
    const index = this.active.indexOf(particle);
    if (index > -1) {
      this.active.splice(index, 1);
      Object.keys(particle).forEach(key => delete (particle as any)[key]);
      this.pool.push(particle);
    }
  }

  getAll(): Particle[] {
    return this.active;
  }

  clear(): void {
    this.pool.push(...this.active);
    this.active = [];
  }
}
