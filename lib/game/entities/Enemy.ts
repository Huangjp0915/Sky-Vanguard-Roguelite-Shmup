export interface Enemy {
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  type: string;
  subType: string;
  lastFire: number;
  slowTimer: number;
  shield: number;
  stateTimer: number;
  startX: number;
  onFire?: number;
  poisoned?: boolean;
  poisonTimer?: number;
  marked?: boolean; // 死亡标记
  markedTimer?: number; // 标记持续时间
  chainTarget?: boolean; // 连锁闪电目标标记
}

export class EnemyPool {
  private pool: Enemy[] = [];
  private active: Enemy[] = [];

  create(config: Partial<Enemy> & { x: number; y: number; radius: number; hp: number; maxHp: number; speed: number; type: string; subType: string }): Enemy {
    let enemy: Enemy;
    
    if (this.pool.length > 0) {
      enemy = this.pool.pop()!;
    } else {
      enemy = {} as Enemy;
    }

    enemy.x = config.x;
    enemy.y = config.y;
    enemy.radius = config.radius;
    enemy.hp = config.hp;
    enemy.maxHp = config.maxHp;
    enemy.speed = config.speed;
    enemy.type = config.type;
    enemy.subType = config.subType;
    enemy.lastFire = config.lastFire ?? 0;
    enemy.slowTimer = config.slowTimer ?? 0;
    enemy.shield = config.shield ?? 0;
    enemy.stateTimer = config.stateTimer ?? 0;
    enemy.startX = config.startX ?? config.x;
    enemy.onFire = config.onFire;

    this.active.push(enemy);
    return enemy;
  }

  release(enemy: Enemy): void {
    const index = this.active.indexOf(enemy);
    if (index > -1) {
      this.active.splice(index, 1);
      // Reset enemy properties
      Object.keys(enemy).forEach(key => delete (enemy as any)[key]);
      this.pool.push(enemy);
    }
  }

  getAll(): Enemy[] {
    return this.active;
  }

  clear(): void {
    this.pool.push(...this.active);
    this.active = [];
  }
}
