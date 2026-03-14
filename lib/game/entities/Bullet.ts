import { Enemy } from './Enemy';

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  pierce: number;
  fire?: number;
  cryo?: number;
  explosive?: number;
  isCrit?: boolean;
  homing?: boolean;
  life?: number;
  type?: 'laser' | 'normal';
  height?: number; // For laser type
  chainLightning?: number; // 连锁闪电剩余跳跃次数
  splitShot?: number; // 分裂弹标记
  chainTarget?: Enemy; // 连锁闪电目标
}

export class BulletPool {
  private pool: Bullet[] = [];
  private active: Bullet[] = [];

  create(x: number, y: number, vx: number, vy: number, radius: number, damage: number, color: string, options?: Partial<Bullet>): Bullet {
    let bullet: Bullet;
    
    if (this.pool.length > 0) {
      bullet = this.pool.pop()!;
    } else {
      bullet = {} as Bullet;
    }

    bullet.x = x;
    bullet.y = y;
    bullet.vx = vx;
    bullet.vy = vy;
    bullet.radius = radius;
    bullet.damage = damage;
    bullet.color = color;
    bullet.pierce = options?.pierce ?? 1;
    bullet.fire = options?.fire;
    bullet.cryo = options?.cryo;
    bullet.explosive = options?.explosive;
    bullet.isCrit = options?.isCrit;
    bullet.homing = options?.homing;
    bullet.life = options?.life;
    bullet.type = options?.type ?? 'normal';
    bullet.height = options?.height;
    bullet.chainLightning = options?.chainLightning;
    bullet.splitShot = options?.splitShot;
    bullet.chainTarget = options?.chainTarget;

    this.active.push(bullet);
    return bullet;
  }

  release(bullet: Bullet): void {
    const index = this.active.indexOf(bullet);
    if (index > -1) {
      this.active.splice(index, 1);
      // Reset bullet properties
      Object.keys(bullet).forEach(key => delete (bullet as any)[key]);
      this.pool.push(bullet);
    }
  }

  getAll(): Bullet[] {
    return this.active;
  }

  clear(): void {
    this.pool.push(...this.active);
    this.active = [];
  }
}
