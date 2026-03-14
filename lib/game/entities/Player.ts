import { ShipClass, ShipStats } from '../types';

export interface PlayerBuffs {
  multishot: number;
  fire: number;
  satellite: number;
  rapid_fire: number;
  heavy_caliber: number;
  piercing: number;
  cryo: number;
  sat_speed: number;
  shield: number;
  magnet: number;
  overclock: number;
  crit_rate: number;
  crit_dmg: number;
  vampirism: number;
  max_hp: number;
  energy_regen: number;
  skill_cd: number;
  explosive: number;
  homing: number;
  gold_rush: number;
  time_dilation: number;
  chain_lightning: number;
  armor_penetration: number;
  life_steal: number;
  barrage_storm: number;
  phase_shift: number;
  energy_burst: number;
  reflect_shield: number;
  death_mark: number;
  split_shot: number;
}

export class Player {
  x: number;
  y: number;
  radius: number;
  speed: number;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  attack: number;
  fireRate: number;
  lastFire: number;
  invulnerable: number;
  shipClass: ShipClass;
  level: number;
  xp: number;
  requiredXp: number;
  buffs: PlayerBuffs;
  shieldActive: boolean;
  shieldCooldown: number;
  lastHoming: number;
  critRate: number;

  constructor(stats: ShipStats, shipClass: ShipClass, canvasWidth: number, canvasHeight: number) {
    this.x = canvasWidth / 2;
    this.y = canvasHeight - 100;
    this.radius = 15;
    this.speed = stats.speed;
    this.hp = stats.maxHp;
    this.maxHp = stats.maxHp;
    this.energy = 0;
    this.maxEnergy = stats.maxEnergy;
    this.attack = stats.attack;
    this.fireRate = stats.fireRate;
    this.lastFire = 0;
    this.invulnerable = 0;
    this.shipClass = shipClass;
    this.level = 1;
    this.xp = 0;
    this.requiredXp = 10;
    this.critRate = stats.critRate;
    this.buffs = {
      multishot: 0,
      fire: 0,
      satellite: 0,
      rapid_fire: 0,
      heavy_caliber: 0,
      piercing: 0,
      cryo: 0,
      sat_speed: 0,
      shield: 0,
      magnet: 0,
      overclock: 0,
      crit_rate: 0,
      crit_dmg: 0,
      vampirism: 0,
      max_hp: 0,
      energy_regen: 0,
      skill_cd: 0,
      explosive: 0,
      homing: 0,
      gold_rush: 0,
      time_dilation: 0,
      chain_lightning: 0,
      armor_penetration: 0,
      life_steal: 0,
      barrage_storm: 0,
      phase_shift: 0,
      energy_burst: 0,
      reflect_shield: 0,
      death_mark: 0,
      split_shot: 0,
    };
    this.shieldActive = false;
    this.shieldCooldown = 0;
    this.lastHoming = 0;
  }

  getActualSpeed(): number {
    return this.speed * (1 + this.buffs.overclock * 0.15);
  }

  getActualFireRate(): number {
    return this.fireRate * (1 + this.buffs.rapid_fire * 0.2) * (1 - this.buffs.heavy_caliber * 0.1);
  }

  getActualAttack(): number {
    return this.attack * (1 + this.buffs.heavy_caliber * 0.3);
  }

  getCritChance(): number {
    return this.critRate + this.buffs.crit_rate * 0.1;
  }

  getCritDamage(): number {
    return 1.5 + this.buffs.crit_dmg * 0.5;
  }

  update(dt: number, canvasWidth: number, canvasHeight: number): void {
    if (this.invulnerable > 0) this.invulnerable -= dt;
    
    const actualRegen = 0.01 * (1 + this.buffs.energy_regen * 0.2);
    if (this.energy < this.maxEnergy) {
      this.energy += dt * actualRegen;
      this.energy = Math.min(this.maxEnergy, this.energy);
    }

    if (this.buffs.shield > 0 && !this.shieldActive) {
      this.shieldCooldown -= dt;
      if (this.shieldCooldown <= 0) {
        this.shieldActive = true;
      }
    }

    // Bounds check
    this.x = Math.max(this.radius, Math.min(canvasWidth - this.radius, this.x));
    this.y = Math.max(this.radius, Math.min(canvasHeight - this.radius, this.y));
  }
}
