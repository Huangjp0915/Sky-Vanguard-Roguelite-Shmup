export interface Drop {
  x: number;
  y: number;
  type: 'xp' | 'gold';
  value: number;
}

export class DropPool {
  private pool: Drop[] = [];
  private active: Drop[] = [];

  create(x: number, y: number, type: 'xp' | 'gold', value: number): Drop {
    let drop: Drop;
    
    if (this.pool.length > 0) {
      drop = this.pool.pop()!;
    } else {
      drop = {} as Drop;
    }

    drop.x = x;
    drop.y = y;
    drop.type = type;
    drop.value = value;

    this.active.push(drop);
    return drop;
  }

  release(drop: Drop): void {
    const index = this.active.indexOf(drop);
    if (index > -1) {
      this.active.splice(index, 1);
      Object.keys(drop).forEach(key => delete (drop as any)[key]);
      this.pool.push(drop);
    }
  }

  getAll(): Drop[] {
    return this.active;
  }

  clear(): void {
    this.pool.push(...this.active);
    this.active = [];
  }
}
