import { GameState, ShipClass, ShipStats, Equipment, EncounterEffect } from './types';
import { Player, PlayerBuffs } from './entities/Player';
import { Bullet, BulletPool } from './entities/Bullet';
import { Enemy, EnemyPool } from './entities/Enemy';
import { Particle, ParticlePool } from './entities/Particle';
import { Drop, DropPool } from './entities/Drop';
import { ALL_MATERIALS } from './itemUtils';
import { ENCOUNTER_EFFECTS, getRandomEncounter } from './encounterUtils';

export interface Boss {
  x: number;
  y: number;
  targetY: number;
  radius: number;
  hp: number;
  maxHp: number;
  phase: number;
  lastFire: number;
  parts: Array<{ id: string; xOffset: number; yOffset: number; hp: number; active: boolean }>;
  stateTimer: number;
  slowTimer: number;
  type: string;
}

export interface GameEngineCallbacks {
  onGameOver: (newState: GameState, stats: { 
    enemiesDefeated: number; 
    elitesDefeated: number;
    bossesDefeated: number;
    wave: number;
    skills: Array<{ id: string; level: number }>;
    encounter?: EncounterEffect;
  }) => void;
  onVictory: (newState: GameState, stats: { 
    enemiesDefeated: number; 
    elitesDefeated: number;
    bossesDefeated: number;
    wave: number;
    skills: Array<{ id: string; level: number }>;
    encounter?: EncounterEffect;
  }) => void;
  onUpgradeTrigger: () => void;
  onBossWarning: () => void;
  onRedFlash: () => void;
  onSkillUsed?: () => void;
  onScoreUpdate?: (score: number) => void;
}

export interface HUDState {
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  score: number;
  combo: number;
  progress: number;
  level: number;
  xp: number;
  requiredXp: number;
  playerBuffs: Record<string, number>;
  currentWave?: number; // 当前波数
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private initialState: GameState;
  private callbacks: GameEngineCallbacks;

  // Game state
  private player: Player;
  private bulletPool: BulletPool;
  private enemyPool: EnemyPool;
  private particlePool: ParticlePool;
  private dropPool: DropPool;
  private enemyBullets: Bullet[];
  private boss: Boss | null = null;

  // Game stats
  private gameTime = 0;
  private stageProgress = 0; // 现在代表波数进度（0-100）
  private currentWave = 1; // 当前波数
  private waveProgress = 0; // 当前波进度（0-100）
  private score = 0;
  private enemiesDefeated = 0;
  private elitesDefeated = 0;
  private bossesDefeated = 0;
  private combo = 0;
  private comboTimer = 0;
  private isPaused = false;
  private bossSpawned = false; // 防止Boss重复生成
  private waveEnemyMultiplier = 1.0; // 波数敌人强度倍数
  private currentEncounter?: EncounterEffect; // 当前奇遇效果
  public encounterMultipliers: {
    enemySpawnRate?: number;
    dropMultiplier?: number;
    speedMultiplier?: number;
    attackMultiplier?: number;
    hpMultiplier?: number;
    fireRateMultiplier?: number;
    xpMultiplier?: number;
    enemySpeedMultiplier?: number;
    energyMultiplier?: number;
    energyRegenMultiplier?: number;
    critRateMultiplier?: number;
    critDamageMultiplier?: number;
    enemyHpMultiplier?: number;
    scoreMultiplier?: number;
    randomTeleport?: boolean;
    teleportInterval?: number;
  } = {}; // 奇遇效果倍数
  
  // Material effects
  private materialEffects: {
    fireDamage: number;
    iceSlow: number;
    lightningCrit: number;
    poisonDot: number;
    holyHp: number;
    darkAttack: number;
    windSpeed: number;
    earthDefense: number;
    voidEnergy: number;
    chaosAll: number;
  };

  // Input
  private keys: { [key: string]: boolean } = { w: false, a: false, s: false, d: false, space: false, shift: false };
  private touch = { active: false, x: 0, y: 0 };

  // HUD update throttling
  private lastHudUpdate = 0;
  private readonly HUD_UPDATE_INTERVAL = 100; // Update HUD every 100ms

  // Animation frame
  private animationFrameId: number | null = null;
  private lastTime = performance.now();

  constructor(canvas: HTMLCanvasElement, initialState: GameState, callbacks: GameEngineCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Failed to get 2d context');
    this.ctx = ctx;
    this.initialState = initialState;
    this.callbacks = callbacks;

    // 确保 canvas 尺寸正确
    if (canvas.width === 0 || canvas.height === 0) {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    // Initialize material effects
    this.materialEffects = {
      fireDamage: 0,
      iceSlow: 0,
      lightningCrit: 0,
      poisonDot: 0,
      holyHp: 0,
      darkAttack: 0,
      windSpeed: 0,
      earthDefense: 0,
      voidEnergy: 0,
      chaosAll: 0,
    };

    // Initialize pools
    this.bulletPool = new BulletPool();
    this.enemyPool = new EnemyPool();
    this.particlePool = new ParticlePool();
    this.dropPool = new DropPool();
    this.enemyBullets = [];

    // Calculate stats with equipped items
    const finalStats = this.calculatePlayerStats(initialState);
    
    // Initialize player
    this.player = new Player(
      finalStats,
      initialState.player.shipClass,
      canvas.width,
      canvas.height
    );
    
    // 确保玩家位置正确（防止 canvas 尺寸为 0 导致的位置错误）
    // 只有在 canvas 尺寸有效时才进行位置检查
    if (canvas.width > 0 && canvas.height > 0) {
      if (this.player.x <= 0 || this.player.y <= 0 || this.player.x >= canvas.width || this.player.y >= canvas.height) {
        this.player.x = canvas.width / 2;
        this.player.y = Math.max(canvas.height - 100, this.player.radius + 10);
      }
    }
    
    // Apply material effects
    this.applyMaterialEffects(initialState);
    
    // 应用奇遇效果
    if (initialState.currentEncounter) {
      this.currentEncounter = initialState.currentEncounter;
      const effect = ENCOUNTER_EFFECTS.find(e => e.id === initialState.currentEncounter!.id);
      if (effect) {
        effect.apply(this);
      }
    }

    this.setupInput();
  }
  
  private calculatePlayerStats(state: GameState): ShipStats {
    // 使用INITIAL_STATS确保基础属性正确
    const INITIAL_STATS: Record<ShipClass, ShipStats> = {
      Phantom: { hp: 100, maxHp: 100, attack: 15, speed: 6, defense: 5, fireRate: 10, critRate: 0.2, energy: 0, maxEnergy: 100 },
      Colossus: { hp: 300, maxHp: 300, attack: 25, speed: 3, defense: 20, fireRate: 5, critRate: 0.05, energy: 0, maxEnergy: 100 },
      Nexus: { hp: 150, maxHp: 150, attack: 10, speed: 4.5, defense: 10, fireRate: 15, critRate: 0.1, energy: 0, maxEnergy: 100 },
      Titan: { hp: 250, maxHp: 250, attack: 30, speed: 5, defense: 25, fireRate: 8, critRate: 0.15, energy: 0, maxEnergy: 200 },
      Striker: { hp: 240, maxHp: 240, attack: 28, speed: 5.5, defense: 24, fireRate: 9, critRate: 0.18, energy: 0, maxEnergy: 0 }, // 能量为0，没有主动技能
      Scholar: { hp: 200, maxHp: 200, attack: 22, speed: 4.5, defense: 18, fireRate: 8, critRate: 0.12, energy: 0, maxEnergy: 0 }, // 能量为0，没有主动技能，经验值翻倍
    };
    
    const baseStats = INITIAL_STATS[state.player.shipClass];
    const stats = { ...baseStats };
    
    // Apply equipment stats
    Object.values(state.equipped).forEach(equip => {
      if (equip && equip.stats) {
        if (equip.stats.attack) stats.attack += equip.stats.attack;
        if (equip.stats.maxHp) stats.maxHp += equip.stats.maxHp;
        if (equip.stats.speed) stats.speed += equip.stats.speed;
        if (equip.stats.defense) stats.defense += equip.stats.defense;
        if (equip.stats.fireRate) stats.fireRate += equip.stats.fireRate;
        if (equip.stats.critRate) stats.critRate += equip.stats.critRate;
        if (equip.stats.energy) stats.maxEnergy += equip.stats.energy;
      }
    });
    
    return stats;
  }
  
  private applyMaterialEffects(state: GameState): void {
    // Reset material effects
    this.materialEffects = {
      fireDamage: 0,
      iceSlow: 0,
      lightningCrit: 0,
      poisonDot: 0,
      holyHp: 0,
      darkAttack: 0,
      windSpeed: 0,
      earthDefense: 0,
      voidEnergy: 0,
      chaosAll: 0,
    };
    
    // Collect materials from all equipped items
    Object.values(state.equipped).forEach(equip => {
      if (equip && equip.materials) {
        equip.materials.forEach(mat => {
          switch (mat.effect) {
            case 'fire_damage':
              this.materialEffects.fireDamage += mat.value;
              break;
            case 'ice_slow':
              this.materialEffects.iceSlow += mat.value;
              break;
            case 'lightning_crit':
              this.materialEffects.lightningCrit += mat.value;
              break;
            case 'poison_dot':
              this.materialEffects.poisonDot += mat.value;
              break;
            case 'holy_hp':
              this.materialEffects.holyHp += mat.value;
              this.player.maxHp += mat.value;
              this.player.hp += mat.value;
              break;
            case 'dark_attack':
              this.materialEffects.darkAttack += mat.value;
              this.player.attack += mat.value;
              break;
            case 'wind_speed':
              this.materialEffects.windSpeed += mat.value;
              this.player.speed += mat.value;
              break;
            case 'earth_defense':
              this.materialEffects.earthDefense += mat.value;
              break;
            case 'void_energy':
              this.materialEffects.voidEnergy += mat.value;
              this.player.maxEnergy += mat.value;
              break;
            case 'chaos_all':
              this.materialEffects.chaosAll += mat.value;
              this.player.attack += mat.value;
              this.player.maxHp += mat.value;
              this.player.speed += mat.value;
              this.player.maxEnergy += mat.value;
              break;
          }
        });
      }
    });
    
    // Apply crit rate bonus
    if (this.materialEffects.lightningCrit > 0) {
      this.player.critRate += this.materialEffects.lightningCrit / 100;
    }
  }

  private setupInput(): void {
    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      if (key in this.keys) {
        this.keys[key] = true;
      }
      if (e.key === 'Escape') {
        this.togglePause();
      }
      // 空格键触发主动技能
      if (e.key === ' ' || e.key === 'Space') {
        e.preventDefault();
        this.triggerSkill();
      }
      // Shift键触发闪避技能
      if (e.key === 'Shift') {
        this.triggerDodge();
      }
    });

    window.addEventListener('keyup', (e) => {
      const key = e.key.toLowerCase();
      if (key in this.keys) {
        this.keys[key] = false;
      }
    });

    // Touch controls
    this.canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.touch.active = true;
      this.touch.x = e.touches[0].clientX;
      this.touch.y = e.touches[0].clientY;
    }, { passive: false });

    this.canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      this.touch.x = e.touches[0].clientX;
      this.touch.y = e.touches[0].clientY;
    }, { passive: false });

    this.canvas.addEventListener('touchend', (e) => {
      e.preventDefault();
      this.touch.active = false;
    }, { passive: false });
  }

  start(): void {
    this.lastTime = performance.now();
    this.loop();
  }

  stop(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private loop = (time: number = performance.now()): void => {
    const dt = time - this.lastTime;
    this.lastTime = time;
    
    this.update(dt);
    this.draw();
    
    this.animationFrameId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    if (this.isPaused) return;

    this.gameTime += dt;
    // 无限模式：不再基于时间增加进度，而是基于击败敌人

    // Update player
    this.updatePlayer(dt);
    
    // Update entities
    this.updateBullets(dt);
    this.updateEnemyBullets(dt);
    this.updateEnemies(dt);
    this.updateBoss(dt);
    this.updateDrops(dt);
    this.updateParticles(dt);

    // Spawning
    this.updateSpawning();

    // Collisions
    this.checkCollisions();

    // Combo timer
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Game over check
    if (this.player.hp <= 0) {
      this.isPaused = true;
      setTimeout(() => {
        // 收集技能信息
        const skills: Array<{ id: string; level: number }> = [];
        Object.entries(this.player.buffs).forEach(([id, level]) => {
          if (typeof level === 'number' && level > 0) {
            skills.push({ id, level });
          }
        });
        
        this.callbacks.onGameOver(this.getGameState(), {
          enemiesDefeated: this.enemiesDefeated,
          elitesDefeated: this.elitesDefeated,
          bossesDefeated: this.bossesDefeated,
          wave: this.currentWave,
          skills,
          encounter: this.currentEncounter,
        });
      }, 1000);
    }

      // Update HUD (throttled)
      const now = performance.now();
      if (now - this.lastHudUpdate > this.HUD_UPDATE_INTERVAL) {
        this.lastHudUpdate = now;
        // HUD update will be handled by getHUDState()
        // 通知分数更新
        this.callbacks.onScoreUpdate?.(this.score);
      }
  }

  private updatePlayer(dt: number): void {
    // Movement
    let dx = 0, dy = 0;
    if (this.keys['w']) dy -= 1;
    if (this.keys['s']) dy += 1;
    if (this.keys['a']) dx -= 1;
    if (this.keys['d']) dx += 1;

    if (dx !== 0 && dy !== 0) {
      const length = Math.hypot(dx, dy);
      dx /= length;
      dy /= length;
    }

    const actualSpeed = this.player.getActualSpeed();
    
    // Touch movement (优先于键盘移动)
    let movedByTouch = false;
    if (this.touch.active) {
      const touchDx = this.touch.x - this.player.x;
      const touchDy = this.touch.y - this.player.y;
      const touchDist = Math.hypot(touchDx, touchDy);
      if (touchDist > 5) {
        // 触摸移动也使用actualSpeed，确保速度一致
        this.player.x += (touchDx / touchDist) * actualSpeed * (dt / 16);
        this.player.y += (touchDy / touchDist) * actualSpeed * (dt / 16);
        movedByTouch = true;
      }
    }
    
    // 如果没有触摸移动或触摸距离太近，使用键盘移动
    if (!movedByTouch && (dx !== 0 || dy !== 0)) {
      this.player.x += dx * actualSpeed * (dt / 16);
      this.player.y += dy * actualSpeed * (dt / 16);
    }
    
    // 确保玩家不会超出边界（只有在 canvas 尺寸有效时才进行边界检查）
    if (this.canvas.width > 0 && this.canvas.height > 0) {
      this.player.x = Math.max(this.player.radius, Math.min(this.canvas.width - this.player.radius, this.player.x));
      this.player.y = Math.max(this.player.radius, Math.min(this.canvas.height - this.player.radius, this.player.y));
    }

    // 更新玩家状态（但不在这里做边界检查，因为我们在移动后已经做了）
    if (this.player.invulnerable > 0) this.player.invulnerable -= dt;
    
    // Striker 和 Scholar 没有主动技能，能量条不增加
    if (this.player.shipClass !== 'Striker' && this.player.shipClass !== 'Scholar') {
      const actualRegen = 0.01 * (1 + this.player.buffs.energy_regen * 0.2);
      if (this.player.energy < this.player.maxEnergy) {
        this.player.energy += dt * actualRegen;
        this.player.energy = Math.min(this.player.maxEnergy, this.player.energy);
      }
    }

    if (this.player.buffs.shield > 0 && !this.player.shieldActive) {
      this.player.shieldCooldown -= dt;
      if (this.player.shieldCooldown <= 0) {
        this.player.shieldActive = true;
      }
    }

    // Auto fire
    this.firePlayerBullet();

    // Homing missiles
    if (this.player.buffs.homing > 0 && this.gameTime - this.player.lastHoming > 2000) {
      this.player.lastHoming = this.gameTime;
      for (let i = 0; i < this.player.buffs.homing; i++) {
        this.bulletPool.create(
          this.player.x,
          this.player.y,
          (Math.random() - 0.5) * 10,
          -5,
          5,
          this.player.attack * 2,
          '#f97316',
          { homing: true, life: 300 }
        );
      }
    }
  }

  private firePlayerBullet(): void {
    const now = performance.now();
    let actualFireRate = this.player.getActualFireRate();
    // 应用奇遇效果的射速倍数
    if (this.encounterMultipliers.fireRateMultiplier) {
      actualFireRate *= this.encounterMultipliers.fireRateMultiplier;
    }
    
    if (now - this.player.lastFire > 1000 / actualFireRate) {
      this.player.lastFire = now;
      
      const createBullet = (offsetX: number, angle: number) => {
        let dmg = this.player.getActualAttack();
        // 应用材料效果：暗影精华增加攻击力
        dmg += this.materialEffects.darkAttack;
        
        // 应用材料效果：雷电核心增加暴击率
        const critChance = this.player.getCritChance() + (this.materialEffects.lightningCrit / 100);
        const isCrit = Math.random() < critChance;
        if (isCrit) dmg *= this.player.getCritDamage();

        // 应用材料效果：火焰石 - 添加火焰伤害
        const fireDamage = this.player.buffs.fire > 0 ? this.player.buffs.fire : 0;
        const hasFire = fireDamage > 0 || this.materialEffects.fireDamage > 0;
        
        // 应用材料效果：寒冰水晶 - 添加冰冻效果
        const hasIce = this.player.buffs.cryo > 0 || this.materialEffects.iceSlow > 0;
        
        // 应用材料效果：剧毒宝石 - 添加持续伤害
        const hasPoison = this.materialEffects.poisonDot > 0;

        // 应用死亡标记伤害加成
        let finalDmg = dmg;
        // 注意：死亡标记在碰撞时应用，这里只是创建子弹
        
        // 应用弹幕风暴：额外发射子弹
        const barrageCount = this.player.buffs.barrage_storm || 0;
        
        // 创建主子弹
        this.bulletPool.create(
          this.player.x + offsetX,
          this.player.y - 20,
          Math.sin(angle) * 15,
          -Math.cos(angle) * 15,
          isCrit ? 6 : 4,
          finalDmg,
          isCrit ? '#fbbf24' : (this.player.shipClass === 'Phantom' ? '#a855f7' : this.player.shipClass === 'Colossus' ? '#ef4444' : this.player.shipClass === 'Titan' ? '#f59e0b' : this.player.shipClass === 'Striker' ? '#10b981' : this.player.shipClass === 'Scholar' ? '#6366f1' : '#3b82f6'),
          {
            pierce: (this.player.shipClass === 'Colossus' ? 2 : 1) + this.player.buffs.piercing,
            fire: hasFire ? (fireDamage || this.materialEffects.fireDamage) : undefined,
            cryo: hasIce ? (this.player.buffs.cryo || this.materialEffects.iceSlow) : undefined,
            explosive: this.player.buffs.explosive,
            isCrit,
            chainLightning: this.player.buffs.chain_lightning || 0,
            splitShot: this.player.buffs.split_shot || 0,
          }
        );
        
        // 弹幕风暴：额外发射子弹
        for (let i = 0; i < barrageCount; i++) {
          const spreadAngle = (Math.random() - 0.5) * 0.3;
          this.bulletPool.create(
            this.player.x + offsetX + (Math.random() - 0.5) * 10,
            this.player.y - 20,
            Math.sin(angle + spreadAngle) * 15,
            -Math.cos(angle + spreadAngle) * 15,
            3,
            finalDmg * 0.7,
            '#888888',
            {
              pierce: (this.player.shipClass === 'Colossus' ? 2 : 1) + this.player.buffs.piercing,
              fire: hasFire ? (fireDamage || this.materialEffects.fireDamage) : undefined,
              cryo: hasIce ? (this.player.buffs.cryo || this.materialEffects.iceSlow) : undefined,
              explosive: this.player.buffs.explosive,
              chainLightning: this.player.buffs.chain_lightning || 0,
              splitShot: this.player.buffs.split_shot || 0,
            }
          );
        }
      };

      createBullet(0, 0);
      
      // Striker 被动技能：每次攻击发射额外两个子弹
      if (this.player.shipClass === 'Striker') {
        createBullet(-20, -0.15);
        createBullet(20, 0.15);
      }
      
      if (this.player.buffs.multishot > 0) {
        createBullet(-15, -0.1);
        createBullet(15, 0.1);
      }
      if (this.player.buffs.multishot > 1) {
        createBullet(-30, -0.2);
        createBullet(30, 0.2);
      }
      if (this.player.buffs.multishot > 2) {
        createBullet(-45, -0.3);
        createBullet(45, 0.3);
      }
    }
  }

  private updateBullets(dt: number): void {
    const bullets = this.bulletPool.getAll();
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      
      if (b.type === 'laser') {
        b.x = this.player.x;
        b.y = this.player.y - (b.height || 0) / 2;
        if (b.life) {
          b.life--;
          if (b.life <= 0) {
            this.bulletPool.release(b);
            continue;
          }
        }
        continue;
      }

      if (b.homing) {
        // 优先追踪Boss，如果没有Boss则追踪敌人
        let target: { x: number; y: number } | null = null;
        let minDist = Infinity;

        // 优先选择Boss作为目标
        if (this.boss) {
          const d = Math.hypot(this.boss.x - b.x, this.boss.y - b.y);
          if (d < minDist) {
            minDist = d;
            target = this.boss;
          }
        }

        // 如果没有Boss或Boss距离太远，选择最近的敌人
        const enemies = this.enemyPool.getAll();
        enemies.forEach(e => {
          const d = Math.hypot(e.x - b.x, e.y - b.y);
          if (d < minDist) {
            minDist = d;
            target = e;
          }
        });

        if (target) {
          const angle = Math.atan2(target.y - b.y, target.x - b.x);
          b.vx += Math.cos(angle) * 0.5;
          b.vy += Math.sin(angle) * 0.5;
          const speed = Math.hypot(b.vx, b.vy);
          if (speed > 0) {
            b.vx = (b.vx / speed) * 10;
            b.vy = (b.vy / speed) * 10;
          }
        }
      }

      b.x += b.vx * (dt / 16);
      b.y += b.vy * (dt / 16);
      
      if (b.life) {
        b.life--;
        if (b.life <= 0) {
          this.bulletPool.release(b);
          continue;
        }
      }
      
      if (b.y < -50 || b.y > this.canvas.height + 50 || b.x < -50 || b.x > this.canvas.width + 50) {
        this.bulletPool.release(b);
      }
    }
  }

  private updateEnemyBullets(dt: number): void {
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      b.x += b.vx * (dt / 16);
      b.y += b.vy * (dt / 16);
      
      if (b.y > this.canvas.height + 50 || b.x < -50 || b.x > this.canvas.width + 50) {
        this.enemyBullets.splice(i, 1);
      } else if (this.player.invulnerable <= 0 && Math.hypot(this.player.x - b.x, this.player.y - b.y) < this.player.radius + b.radius) {
        if (this.player.shieldActive) {
          this.player.shieldActive = false;
          this.player.shieldCooldown = 30000;
          this.player.invulnerable = 1000;
          this.enemyBullets.splice(i, 1);
          for (let p = 0; p < 20; p++) {
            this.particlePool.create(
              this.player.x,
              this.player.y,
              (Math.random() - 0.5) * 10,
              (Math.random() - 0.5) * 10,
              30,
              30,
              { color: '#60a5fa' }
            );
          }
        } else {
          this.player.hp -= b.damage;
          this.enemyBullets.splice(i, 1);
          this.callbacks.onRedFlash();
          this.combo = 0;
        }
      }
    }
  }

  private updateEnemies(dt: number): void {
    const enemies = this.enemyPool.getAll();
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      
      // 应用时间扭曲技能效果
      const timeDilation = this.player.buffs.time_dilation || 0;
      let speedMultiplier = 1 - (timeDilation * 0.15);
      
      let currentSpeed = e.speed * speedMultiplier;
      if (e.slowTimer > 0) {
        e.slowTimer -= dt;
        currentSpeed *= 0.5;
      }
      
      // 更新死亡标记计时器
      if (e.marked && e.markedTimer) {
        e.markedTimer -= dt;
        if (e.markedTimer <= 0) {
          e.marked = false;
        }
      }
      
      // 清除连锁闪电标记
      if (e.chainTarget) {
        e.chainTarget = false;
      }
      
      // 应用材料效果：火焰石 - 持续火焰伤害
      if (e.onFire && e.onFire > 0) {
        e.onFire -= dt;
        const fireDamage = this.materialEffects.fireDamage > 0 ? this.materialEffects.fireDamage : this.player.attack * 0.1;
        if (Math.random() < 0.1) e.hp -= fireDamage;
      }
      
      // 应用材料效果：剧毒宝石 - 持续毒伤害
      if (e.poisoned && e.poisonTimer && e.poisonTimer > 0) {
        e.poisonTimer -= dt;
        if (Math.random() < 0.2) {
          e.hp -= this.materialEffects.poisonDot;
        }
        if (e.poisonTimer <= 0) {
          e.poisoned = false;
        }
      }

      e.stateTimer += dt;

      // Movement patterns
      if (e.subType === 'weaver') {
        e.x = e.startX + Math.sin(e.stateTimer * 0.003) * 50;
        e.y += currentSpeed * (dt / 16);
      } else if (e.subType === 'chaser') {
        const angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
        e.x += Math.cos(angle) * currentSpeed * (dt / 16);
        e.y += Math.sin(angle) * currentSpeed * (dt / 16);
      } else if (e.subType === 'teleporter') {
        if (e.stateTimer > 2000) {
          e.stateTimer = 0;
          e.y += 100;
          for (let p = 0; p < 10; p++) {
            this.particlePool.create(
              e.x,
              e.y,
              (Math.random() - 0.5) * 5,
              (Math.random() - 0.5) * 5,
              20,
              20,
              { color: '#a855f7' }
            );
          }
        }
      } else if (e.subType === 'elite_charger') {
        if (e.stateTimer > 3000) {
          e.stateTimer = 0;
          e.speed = 10;
        }
        if (e.speed > 4) e.speed -= 0.1 * (dt / 16);
        e.y += e.speed * (dt / 16);
      } else if (e.subType === 'splitter') {
        // 分裂者：直线移动
        e.y += currentSpeed * (dt / 16);
      } else if (e.subType === 'spinner') {
        // 旋转者：旋转移动
        e.x = e.startX + Math.cos(e.stateTimer * 0.005) * 80;
        e.y += currentSpeed * (dt / 16);
      } else if (e.subType === 'sniper') {
        // 狙击手：缓慢移动，远距离射击
        e.y += currentSpeed * (dt / 16);
      } else if (e.subType === 'swarmer') {
        // 蜂群：快速移动
        const angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
        e.x += Math.cos(angle) * currentSpeed * 0.3 * (dt / 16);
        e.y += currentSpeed * (dt / 16);
      } else if (e.subType === 'exploder') {
        // 自爆者：接近玩家时自爆
        const dist = Math.hypot(this.player.x - e.x, this.player.y - e.y);
        if (dist < 80) {
          // 自爆
          this.player.hp -= 20;
          e.hp = 0;
          for (let p = 0; p < 30; p++) {
            this.particlePool.create(
              e.x,
              e.y,
              (Math.random() - 0.5) * 15,
              (Math.random() - 0.5) * 15,
              40,
              40,
              { color: '#ff4444' }
            );
          }
        } else {
          const angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
          e.x += Math.cos(angle) * currentSpeed * 0.5 * (dt / 16);
          e.y += currentSpeed * (dt / 16);
        }
      } else if (e.subType === 'healer') {
        // 治疗者：治疗附近敌人
        e.y += currentSpeed * (dt / 16);
        if (e.stateTimer > 3000) {
          e.stateTimer = 0;
          enemies.forEach(otherE => {
            if (otherE !== e && Math.hypot(otherE.x - e.x, otherE.y - e.y) < 100) {
              otherE.hp = Math.min(otherE.maxHp, otherE.hp + 10);
            }
          });
        }
      } else if (e.subType === 'vortex') {
        // 漩涡：吸引玩家和子弹
        const pullStrength = 0.02;
        const dx = e.x - this.player.x;
        const dy = e.y - this.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < 200) {
          this.player.x += (dx / dist) * pullStrength * (dt / 16);
          this.player.y += (dy / dist) * pullStrength * (dt / 16);
        }
        e.y += currentSpeed * 0.3 * (dt / 16);
      } else if (e.subType === 'phase_shifter') {
        // 相位移动者：周期性瞬移
        if (e.stateTimer > 3000) {
          e.stateTimer = 0;
          e.x = Math.random() * (this.canvas.width - 40) + 20;
          e.y = Math.max(e.y - 50, 50);
          for (let p = 0; p < 15; p++) {
            this.particlePool.create(
              e.x,
              e.y,
              (Math.random() - 0.5) * 8,
              (Math.random() - 0.5) * 8,
              25,
              25,
              { color: '#00ffff' }
            );
          }
        }
        e.y += currentSpeed * (dt / 16);
      } else if (e.subType === 'elite_berserker') {
        // 狂战士：低血量时速度翻倍
        if (e.hp < e.maxHp * 0.3) {
          currentSpeed *= 2;
        }
        const angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
        e.x += Math.cos(angle) * currentSpeed * (dt / 16);
        e.y += Math.sin(angle) * currentSpeed * (dt / 16);
      } else if (e.subType === 'elite_shield') {
        // 护盾精英：护盾破碎前免疫伤害（在碰撞检测中处理）
        e.y += currentSpeed * (dt / 16);
      } else if (e.subType === 'elite_mage') {
        // 法师：发射魔法弹幕
        e.y += currentSpeed * (dt / 16);
      } else if (e.subType === 'elite_assassin') {
        // 刺客：高速移动
        const angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
        e.x += Math.cos(angle) * currentSpeed * (dt / 16);
        e.y += Math.sin(angle) * currentSpeed * (dt / 16);
      } else if (e.subType === 'elite_commander') {
        // 指挥官：召唤小怪
        e.y += currentSpeed * (dt / 16);
        if (e.stateTimer > 5000) {
          e.stateTimer = 0;
          // 召唤小怪
          for (let i = 0; i < 2; i++) {
            this.enemyPool.create({
              x: e.x + (Math.random() - 0.5) * 60,
              y: e.y + 30,
              radius: 12,
              hp: 30,
              maxHp: 30,
              speed: 2,
              type: 'basic',
              subType: 'basic',
              lastFire: 0,
              slowTimer: 0,
              shield: 0,
              stateTimer: 0,
              startX: e.x,
            });
          }
        }
      } else {
        e.y += currentSpeed * (dt / 16);
      }

      // Enemy shooting logic (simplified for brevity)
      if (this.gameTime - e.lastFire > 2000) {
        e.lastFire = this.gameTime;
        if (e.subType === 'shooter' || e.subType === 'basic' || e.subType === 'tank' || e.subType === 'shielded') {
          const angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
          this.enemyBullets.push({
            x: e.x,
            y: e.y,
            vx: Math.cos(angle) * 4,
            vy: Math.sin(angle) * 4,
            radius: 4,
            damage: 5,
            color: '#f87171',
            pierce: 0,
          });
        }
      }

      if (e.y > this.canvas.height + 50) {
        this.enemyPool.release(e);
      }
    }
  }

  private updateBoss(dt: number): void {
    if (!this.boss) return;

    if (this.boss.y < this.boss.targetY) {
      this.boss.y += 2 * (dt / 16);
    } else {
      this.boss.stateTimer += dt;
      this.boss.x = this.canvas.width / 2 + Math.sin(this.gameTime * 0.001) * 100;

      // Boss phase logic
      if (this.boss.phase === 1 && this.boss.hp <= this.boss.maxHp * 0.7) {
        this.boss.phase = 2;
        this.boss.stateTimer = 0;
      }
      if (this.boss.phase === 2 && this.boss.hp <= this.boss.maxHp * 0.3) {
        this.boss.phase = 3;
        this.boss.stateTimer = 0;
      }

      // Boss攻击逻辑
      this.updateBossAttacks(dt);
    }
  }

  private updateBossAttacks(dt: number): void {
    if (!this.boss) return;

    // Phase 1: Defense
    if (this.boss.phase === 1) {
      if (this.boss.type === 'boss_destroyer') {
        if (this.boss.stateTimer > 2000) {
          this.boss.stateTimer = 0;
          for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
            this.enemyBullets.push({
              x: this.boss.x,
              y: this.boss.y,
              vx: Math.cos(a) * 4,
              vy: Math.sin(a) * 4,
              radius: 6,
              damage: 15,
              color: '#a855f7',
              pierce: 0,
            });
          }
        }
      } else if (this.boss.type === 'boss_carrier') {
        if (this.boss.stateTimer > 3000) {
          this.boss.stateTimer = 0;
          this.enemyPool.create({
            x: this.boss.x,
            y: this.boss.y + 50,
            radius: 15,
            hp: 100,
            maxHp: 100,
            speed: 3,
            type: 'basic',
            subType: 'chaser',
            lastFire: 0,
            slowTimer: 0,
            shield: 0,
            stateTimer: 0,
            startX: this.boss.x,
          });
        }
      } else if (this.boss.type === 'boss_core') {
        if (this.boss.stateTimer > 1500) {
          this.boss.stateTimer = 0;
          const angle = Math.atan2(this.player.y - this.boss.y, this.player.x - this.boss.x);
          for (let i = -2; i <= 2; i++) {
            this.enemyBullets.push({
              x: this.boss.x,
              y: this.boss.y,
              vx: Math.cos(angle + i * 0.2) * 5,
              vy: Math.sin(angle + i * 0.2) * 5,
              radius: 5,
              damage: 10,
              color: '#3b82f6',
              pierce: 0,
            });
          }
        }
      } else if (this.boss.type === 'boss_void') {
        // 虚空Boss Phase 1: 相位移动 + 虚空弹幕
        if (this.boss.stateTimer > 4000) {
          this.boss.stateTimer = 0;
          // 相位移动
          this.boss.x = Math.random() * (this.canvas.width - 200) + 100;
          // 发射虚空弹幕
          for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) {
            this.enemyBullets.push({
              x: this.boss.x,
              y: this.boss.y,
              vx: Math.cos(a) * 3,
              vy: Math.sin(a) * 3,
              radius: 5,
              damage: 12,
              color: '#8b5cf6',
              pierce: 0,
            });
          }
        }
      } else if (this.boss.type === 'boss_chaos') {
        // 混沌Boss Phase 1: 随机攻击模式
        if (this.boss.stateTimer > 2000) {
          this.boss.stateTimer = 0;
          const attackMode = Math.floor(Math.random() * 3);
          if (attackMode === 0) {
            // 散射弹幕
            for (let a = 0; a < Math.PI * 2; a += Math.PI / 10) {
              this.enemyBullets.push({
                x: this.boss.x,
                y: this.boss.y,
                vx: Math.cos(a) * 4,
                vy: Math.sin(a) * 4,
                radius: 5,
                damage: 10,
                color: '#ff6b6b',
                pierce: 0,
              });
            }
          } else if (attackMode === 1) {
            // 追踪弹幕
            const angle = Math.atan2(this.player.y - this.boss.y, this.player.x - this.boss.x);
            for (let i = -3; i <= 3; i++) {
              this.enemyBullets.push({
                x: this.boss.x,
                y: this.boss.y,
                vx: Math.cos(angle + i * 0.15) * 6,
                vy: Math.sin(angle + i * 0.15) * 6,
                radius: 6,
                damage: 15,
                color: '#ffa500',
                pierce: 0,
              });
            }
          } else {
            // 召唤小怪
            for (let i = 0; i < 3; i++) {
              this.enemyPool.create({
                x: this.boss.x + (Math.random() - 0.5) * 100,
                y: this.boss.y + 50,
                radius: 12,
                hp: 50,
                maxHp: 50,
                speed: 2,
                type: 'basic',
                subType: 'chaser',
                lastFire: 0,
                slowTimer: 0,
                shield: 0,
                stateTimer: 0,
                startX: this.boss.x,
              });
            }
          }
        }
      }

      // Parts攻击逻辑
      let partsActive = false;
      this.boss.parts.forEach((p) => {
        if (p.active) {
          partsActive = true;
          if (Math.random() < 0.05) {
            const angle = Math.atan2(this.player.y - (this.boss!.y + p.yOffset), this.player.x - (this.boss!.x + p.xOffset));
            this.enemyBullets.push({
              x: this.boss!.x + p.xOffset,
              y: this.boss!.y + p.yOffset,
              vx: Math.cos(angle) * 5,
              vy: Math.sin(angle) * 5,
              radius: 4,
              damage: 10,
              color: '#ef4444',
              pierce: 0,
            });
          }
        }
      });

      // 强制阶段转换
      const phaseThreshold = this.boss.maxHp * 0.7;
      if (!partsActive && this.boss.hp > phaseThreshold) {
        this.boss.hp = phaseThreshold;
      }
      if (this.boss.hp <= phaseThreshold) {
        this.boss.phase = 2;
        this.boss.stateTimer = 0;
      }
    }
    // Phase 2: Aggressive
    else if (this.boss.phase === 2) {
      if (this.boss.type === 'boss_destroyer') {
        if (this.boss.stateTimer > 3000) {
          this.boss.stateTimer = 0;
          this.particlePool.create(this.boss.x, this.boss.y, 0, 0, 60, 60, { type: 'warning', radius: 100 });
          setTimeout(() => {
            if (this.boss && this.boss.phase === 2) {
              this.enemyBullets.push({
                x: this.boss.x,
                y: this.boss.y,
                vx: 0,
                vy: 15,
                radius: 30,
                damage: 40,
                color: '#ef4444',
                pierce: 0,
                type: 'laser',
                height: 800,
              });
            }
          }, 1000);
        }
      } else if (this.boss.type === 'boss_carrier') {
        if (this.boss.stateTimer > 4000) {
          this.boss.stateTimer = 0;
          for (let i = 0; i < 3; i++) {
            this.enemyBullets.push({
              x: this.boss.x + (i - 1) * 30,
              y: this.boss.y,
              vx: (Math.random() - 0.5) * 5,
              vy: 5,
              radius: 8,
              damage: 20,
              color: '#f97316',
              pierce: 0,
              homing: true,
              life: 200,
            });
          }
        }
      } else if (this.boss.type === 'boss_void') {
        // 虚空Boss Phase 2: 召唤虚空裂缝 + 相位移动
        if (this.boss.stateTimer > 3000) {
          this.boss.stateTimer = 0;
          // 相位移动
          this.boss.x = Math.random() * (this.canvas.width - 200) + 100;
          // 召唤虚空裂缝（生成多个敌人）
          for (let i = 0; i < 4; i++) {
            this.enemyPool.create({
              x: this.boss.x + (Math.random() - 0.5) * 150,
              y: this.boss.y + 30,
              radius: 10,
              hp: 40,
              maxHp: 40,
              speed: 2.5,
              type: 'basic',
              subType: 'phase_shifter',
              lastFire: 0,
              slowTimer: 0,
              shield: 0,
              stateTimer: 0,
              startX: this.boss.x,
            });
          }
        }
      } else if (this.boss.type === 'boss_chaos') {
        // 混沌Boss Phase 2: 更频繁的随机攻击
        if (this.boss.stateTimer > 1500) {
          this.boss.stateTimer = 0;
          const attackMode = Math.floor(Math.random() * 4);
          if (attackMode === 0 || attackMode === 1) {
            // 密集弹幕
            for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
              this.enemyBullets.push({
                x: this.boss.x,
                y: this.boss.y,
                vx: Math.cos(a) * 5,
                vy: Math.sin(a) * 5,
                radius: 6,
                damage: 12,
                color: '#ff6b6b',
                pierce: 0,
              });
            }
          } else if (attackMode === 2) {
            // 追踪弹幕
            const angle = Math.atan2(this.player.y - this.boss.y, this.player.x - this.boss.x);
            for (let i = -4; i <= 4; i++) {
              this.enemyBullets.push({
                x: this.boss.x,
                y: this.boss.y,
                vx: Math.cos(angle + i * 0.1) * 7,
                vy: Math.sin(angle + i * 0.1) * 7,
                radius: 7,
                damage: 18,
                color: '#ffa500',
                pierce: 0,
              });
            }
          } else {
            // 召唤更多小怪
            for (let i = 0; i < 5; i++) {
              this.enemyPool.create({
                x: this.boss.x + (Math.random() - 0.5) * 120,
                y: this.boss.y + 40,
                radius: 12,
                hp: 60,
                maxHp: 60,
                speed: 2.5,
                type: 'basic',
                subType: 'chaser',
                lastFire: 0,
                slowTimer: 0,
                shield: 0,
                stateTimer: 0,
                startX: this.boss.x,
              });
            }
          }
        }
      } else if (this.boss.type === 'boss_core') {
        if (this.boss.stateTimer > 2000) {
          this.boss.stateTimer = 0;
          for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
            this.enemyBullets.push({
              x: this.boss.x,
              y: this.boss.y,
              vx: Math.cos(a) * 6,
              vy: Math.sin(a) * 6,
              radius: 6,
              damage: 15,
              color: '#a855f7',
              pierce: 0,
            });
          }
        }
      }

      if (this.boss.hp <= this.boss.maxHp * 0.3) {
        this.boss.phase = 3;
        this.boss.stateTimer = 0;
      }
    }
    // Phase 3: Overload
    else if (this.boss.phase === 3) {
      if (this.boss.type === 'boss_destroyer') {
        if (this.boss.stateTimer > 1000) {
          this.boss.stateTimer = 0;
          const offset = this.gameTime * 0.01;
          for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
            this.enemyBullets.push({
              x: this.boss.x,
              y: this.boss.y,
              vx: Math.cos(a + offset) * 6,
              vy: Math.sin(a + offset) * 6,
              radius: 5,
              damage: 20,
              color: '#ef4444',
              pierce: 0,
            });
          }
        }
        // Phase 3特殊效果：吸引玩家（每10秒一次，持续2秒）
        const pullCycle = Math.floor(this.boss.stateTimer / 10000);
        const pullPhase = (this.boss.stateTimer % 10000);
        if (pullPhase > 8000 && pullPhase < 10000) {
          const angle = Math.atan2(this.boss.y - this.player.y, this.boss.x - this.player.x);
          this.player.x += Math.cos(angle) * 3;
          this.player.y += Math.sin(angle) * 3;
        }
      } else if (this.boss.type === 'boss_carrier') {
        if (this.boss.stateTimer > 2000) {
          this.boss.stateTimer = 0;
          this.enemyPool.create({
            x: this.boss.x + (Math.random() - 0.5) * 100,
            y: this.boss.y + 50,
            radius: 25,
            hp: 300,
            maxHp: 300,
            speed: 2,
            type: 'elite',
            subType: 'elite_charger',
            lastFire: 0,
            slowTimer: 0,
            shield: 0,
            stateTimer: 0,
            startX: this.boss.x,
          });
        }
      } else if (this.boss.type === 'boss_core') {
        if (this.boss.stateTimer > 500) {
          this.boss.stateTimer = 0;
          const offset = this.gameTime * 0.05;
          for (let a = 0; a < Math.PI * 2; a += Math.PI / 2) {
            this.enemyBullets.push({
              x: this.boss.x,
              y: this.boss.y,
              vx: Math.cos(a + offset) * 8,
              vy: Math.sin(a + offset) * 8,
              radius: 4,
              damage: 15,
              color: '#ef4444',
              pierce: 0,
            });
          }
        }
      }
    }
  }

  private updateDrops(dt: number): void {
    const drops = this.dropPool.getAll();
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.y += 2 * (dt / 16);

      const magnetRadius = 150 * (1 + this.player.buffs.magnet * 0.5);
      const dist = Math.hypot(this.player.x - d.x, this.player.y - d.y);
      if (dist < magnetRadius) {
        d.x += (this.player.x - d.x) * 0.1;
        d.y += (this.player.y - d.y) * 0.1;
      }

      if (dist < this.player.radius + 10) {
        if (d.type === 'xp') {
          // Scholar 被动技能：经验值翻倍
          let xpGain = d.value;
          if (this.player.shipClass === 'Scholar') {
            xpGain *= 2;
          }
          this.player.xp += xpGain;
          if (this.player.xp >= this.player.requiredXp) {
            this.player.level++;
            this.player.xp -= this.player.requiredXp;
            this.player.requiredXp = Math.floor(this.player.requiredXp * 1.5);
            this.callbacks.onUpgradeTrigger();
          }
        } else if (d.type === 'gold') {
          this.score += d.value;
        }
        this.dropPool.release(d);
      } else if (d.y > this.canvas.height + 50) {
        this.dropPool.release(d);
      }
    }
  }

  private updateParticles(dt: number): void {
    const particles = this.particlePool.getAll();
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      if (p.type === 'shockwave' || p.type === 'warning') {
        if (p.radius) p.radius += 5;
      } else {
        p.x += p.vx * (dt / 16);
        p.y += p.vy * (dt / 16);
      }
      p.life--;
      if (p.life <= 0) {
        this.particlePool.release(p);
      }
    }
  }

  private updateSpawning(): void {
    // 无限模式：根据波数进度生成敌人
    if (!this.boss && !this.bossSpawned) {
      // 如果进度满了且没有敌人了，召唤boss
      if (this.waveProgress >= 100) {
        // 等待所有敌人被击败
        if (this.enemyPool.getAll().length === 0) {
          this.spawnBoss();
          this.bossSpawned = true;
        }
      } else {
        // 正常生成敌人（进度未满时）
        const spawnRate = 0.02 + (this.currentWave - 1) * 0.005; // 波数越高生成越快
        if (Math.random() < spawnRate) this.spawnEnemy();
        
        // 每波生成精英怪（在进度30%和60%时）
        const eliteSpawnThreshold1 = 30;
        const eliteSpawnThreshold2 = 60;
        if ((this.waveProgress > eliteSpawnThreshold1 && this.waveProgress < eliteSpawnThreshold1 + 5 || 
             this.waveProgress > eliteSpawnThreshold2 && this.waveProgress < eliteSpawnThreshold2 + 5) && 
            this.enemyPool.getAll().filter(e => e.type === 'elite').length === 0) {
          this.spawnElite();
        }
      }
    }
  }

  private spawnEnemy(): void {
    // 原有10种 + 新增8种 = 18种小怪
    const types = [
      'basic', 'fast', 'tank', 'weaver', 'shooter', 'burst', 'chaser', 'bomber', 'shielded', 'teleporter',
      'splitter', 'spinner', 'sniper', 'swarmer', 'exploder', 'healer', 'vortex', 'phase_shifter'
    ];
    const type = types[Math.floor(Math.random() * types.length)];
    
    // 基础属性（会根据波数增强）
    let baseHp = 50;
    let baseSpeed = 2 + Math.random() * 2;
    let radius = 15;
    let shield = 0;
    
    // 原有类型
    if (type === 'fast') { baseSpeed = 5; baseHp = 20; }
    if (type === 'tank') { baseSpeed = 1.5; baseHp = 150; radius = 20; }
    if (type === 'shielded') { shield = 50; }
    
    // 新增8种小怪
    if (type === 'splitter') { baseHp = 40; baseSpeed = 2.5; radius = 12; } // 分裂者：死亡时分裂成2个小怪
    if (type === 'spinner') { baseHp = 60; baseSpeed = 1.5; radius = 18; } // 旋转者：旋转移动，发射环形弹幕
    if (type === 'sniper') { baseHp = 30; baseSpeed = 1; radius = 12; } // 狙击手：远距离高伤害射击
    if (type === 'swarmer') { baseHp = 15; baseSpeed = 4; radius = 10; } // 蜂群：低血量高速度，成群出现
    if (type === 'exploder') { baseHp = 35; baseSpeed = 2; radius = 14; } // 自爆者：接近玩家时自爆
    if (type === 'healer') { baseHp = 40; baseSpeed = 1.5; radius = 16; } // 治疗者：治疗附近敌人
    if (type === 'vortex') { baseHp = 70; baseSpeed = 0.5; radius = 25; } // 漩涡：吸引玩家和子弹
    if (type === 'phase_shifter') { baseHp = 45; baseSpeed = 2.5; radius = 14; } // 相位移动者：周期性瞬移
    
    // 根据波数增强敌人
    const hpMultiplier = 1 + (this.currentWave - 1) * 0.3; // 每波+30%血量
    const speedMultiplier = 1 + (this.currentWave - 1) * 0.05; // 每波+5%速度
    const hp = Math.floor(baseHp * hpMultiplier);
    const speed = baseSpeed * speedMultiplier;
    
    const enemy = this.enemyPool.create({
      x: Math.random() * (this.canvas.width - 40) + 20,
      y: -30,
      radius,
      hp,
      maxHp: hp,
      speed,
      type,
      subType: type,
      lastFire: 0,
      slowTimer: 0,
      shield,
      stateTimer: 0,
      startX: 0,
    });
    enemy.startX = enemy.x;
  }

  private spawnElite(): void {
    // 原有5种 + 新增5种 = 10种精英怪（但只随机5种）
    const types = [
      'elite_tank', 'elite_laser', 'elite_summoner', 'elite_sniper', 'elite_charger',
      'elite_shield', 'elite_berserker', 'elite_mage', 'elite_assassin', 'elite_commander'
    ];
    const type = types[Math.floor(Math.random() * types.length)];
    
    // 基础属性（会根据波数增强）
    let baseHp = 300;
    let baseSpeed = 1.5;
    let radius = 25;
    let baseShield = 100;
    
    // 原有精英怪
    if (type === 'elite_tank') { baseHp = 800; baseSpeed = 1; baseShield = 200; radius = 35; }
    if (type === 'elite_charger') { baseHp = 200; baseSpeed = 4; baseShield = 0; }
    
    // 新增5种精英怪
    if (type === 'elite_shield') { baseHp = 500; baseSpeed = 1.5; baseShield = 300; radius = 28; } // 护盾精英：高护盾，护盾破碎前免疫伤害
    if (type === 'elite_berserker') { baseHp = 600; baseSpeed = 3; baseShield = 0; radius = 22; } // 狂战士：低血量时速度翻倍
    if (type === 'elite_mage') { baseHp = 400; baseSpeed = 1; baseShield = 150; radius = 20; } // 法师：发射魔法弹幕
    if (type === 'elite_assassin') { baseHp = 350; baseSpeed = 5; baseShield = 0; radius = 18; } // 刺客：高速移动，高暴击
    if (type === 'elite_commander') { baseHp = 450; baseSpeed = 1.2; baseShield = 100; radius = 26; } // 指挥官：召唤小怪
    
    // 根据波数增强精英怪
    const hpMultiplier = 1 + (this.currentWave - 1) * 0.4; // 每波+40%血量
    const speedMultiplier = 1 + (this.currentWave - 1) * 0.08; // 每波+8%速度
    const shieldMultiplier = 1 + (this.currentWave - 1) * 0.3; // 每波+30%护盾
    const hp = Math.floor(baseHp * hpMultiplier);
    const speed = baseSpeed * speedMultiplier;
    const shield = Math.floor(baseShield * shieldMultiplier);
    
    this.enemyPool.create({
      x: this.canvas.width / 2 + (Math.random() - 0.5) * 200,
      y: -50,
      radius,
      hp,
      maxHp: hp,
      speed,
      type: 'elite',
      subType: type,
      lastFire: 0,
      slowTimer: 0,
      shield,
      stateTimer: 0,
      startX: 0,
    });
  }

  private spawnBoss(): void {
    this.callbacks.onBossWarning();
    
    // 原有3种 + 新增2种 = 5种Boss
    const types = ['boss_destroyer', 'boss_carrier', 'boss_core', 'boss_void', 'boss_chaos'];
    const type = types[Math.floor(Math.random() * types.length)];

    // 基础Boss血量（会根据波数增强）
    let baseHp = 5000;
    let parts: Array<{ id: string; xOffset: number; yOffset: number; hp: number; active: boolean }> = [];
    
    // 根据波数增强Boss
    const bossHpMultiplier = 1 + (this.currentWave - 1) * 0.5; // 每波+50%血量
    
    if (type === 'boss_destroyer') {
      parts = [
        { id: 'left_gun', xOffset: -80, yOffset: 20, hp: 500, active: true },
        { id: 'right_gun', xOffset: 80, yOffset: 20, hp: 500, active: true },
      ];
    } else if (type === 'boss_carrier') {
      baseHp = 8000;
      parts = [
        { id: 'hangar_1', xOffset: -60, yOffset: 40, hp: 800, active: true },
        { id: 'hangar_2', xOffset: 60, yOffset: 40, hp: 800, active: true },
      ];
    } else if (type === 'boss_core') {
      baseHp = 4000;
      parts = [
        { id: 'shield_gen_1', xOffset: -50, yOffset: -50, hp: 600, active: true },
        { id: 'shield_gen_2', xOffset: 50, yOffset: -50, hp: 600, active: true },
        { id: 'shield_gen_3', xOffset: 0, yOffset: 60, hp: 600, active: true },
      ];
    } else if (type === 'boss_void') {
      // 虚空Boss：相位移动，召唤虚空裂缝
      baseHp = 6000;
      parts = [
        { id: 'void_core_1', xOffset: -60, yOffset: -40, hp: 800, active: true },
        { id: 'void_core_2', xOffset: 60, yOffset: -40, hp: 800, active: true },
        { id: 'void_portal', xOffset: 0, yOffset: 50, hp: 1000, active: true },
      ];
    } else if (type === 'boss_chaos') {
      // 混沌Boss：随机攻击模式，多阶段变换
      baseHp = 7000;
      parts = [
        { id: 'chaos_arm_1', xOffset: -70, yOffset: 0, hp: 900, active: true },
        { id: 'chaos_arm_2', xOffset: 70, yOffset: 0, hp: 900, active: true },
        { id: 'chaos_eye', xOffset: 0, yOffset: -60, hp: 1200, active: true },
      ];
    }

    // 应用波数倍数到Boss和parts
    const hp = Math.floor(baseHp * bossHpMultiplier);
    const enhancedParts = parts.map(p => ({
      ...p,
      hp: Math.floor(p.hp * bossHpMultiplier)
    }));

    this.boss = {
      x: this.canvas.width / 2,
      y: -100,
      targetY: 150,
      radius: 60,
      hp,
      maxHp: hp,
      phase: 1,
      lastFire: 0,
      parts: enhancedParts,
      stateTimer: 0,
      slowTimer: 0,
      type,
    };
  }

  private checkCollisions(): void {
    // Bullet vs Enemy collisions
    const bullets = this.bulletPool.getAll();
    const enemies = this.enemyPool.getAll();
    
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      
      for (let j = bullets.length - 1; j >= 0; j--) {
        const b = bullets[j];
        let isHit = false;

        if (b.type === 'laser') {
          if (Math.abs(e.x - b.x) < b.radius && e.y > b.y && e.y < b.y + (b.height || 0)) {
            isHit = true;
          }
        } else {
          if (Math.hypot(e.x - b.x, e.y - b.y) < e.radius + b.radius) {
            isHit = true;
          }
        }

        if (isHit) {
          // 应用护甲穿透技能
          let actualDamage = b.damage;
          const armorPenetration = this.player.buffs.armor_penetration || 0;
          
          // 应用死亡标记伤害加成
          if (e.marked) {
            const markBonus = this.player.buffs.death_mark || 0;
            actualDamage *= (1 + markBonus * 0.25);
          }
          
          if (e.shield && e.shield > 0) {
            // 护甲穿透：无视部分护盾
            const shieldDamage = actualDamage * (1 - armorPenetration * 0.2);
            e.shield -= shieldDamage;
            if (e.shield < 0) {
              e.hp += e.shield;
              e.shield = 0;
            }
          } else {
            e.hp -= actualDamage;
          }
          
          // 应用生命汲取（只在造成伤害时回复，避免负数）
          const lifeSteal = this.player.buffs.life_steal || 0;
          if (lifeSteal > 0 && actualDamage > 0 && e.hp > 0) {
            const healAmount = actualDamage * lifeSteal * 0.03;
            this.player.hp = Math.min(this.player.maxHp, Math.max(0, this.player.hp + healAmount));
          }
          
          // 应用死亡标记
          if (this.player.buffs.death_mark > 0 && !e.marked) {
            e.marked = true;
            e.markedTimer = 5000; // 5秒标记
          }

          // 应用材料效果：火焰石 - 点燃敌人
          if (b.fire) {
            e.onFire = 1000;
            // 火焰伤害立即生效
            e.hp -= (b.fire / 10);
          }
          
          // 应用材料效果：寒冰水晶 - 冰冻敌人
          if (b.cryo) {
            e.slowTimer = Math.max(e.slowTimer || 0, 2000);
          }
          
          // 应用材料效果：剧毒宝石 - 持续伤害
          if (this.materialEffects.poisonDot > 0 && !e.poisoned) {
            e.poisoned = true;
            e.poisonTimer = 3000; // 3秒持续伤害
          }
          
          if (b.explosive && Math.random() < 0.1) {
            this.particlePool.create(b.x, b.y, 0, 0, 1, 1, { type: 'shockwave', radius: 50 });
            enemies.forEach(otherE => {
              if (Math.hypot(otherE.x - b.x, otherE.y - b.y) < 50) {
                otherE.hp -= b.damage * 0.5;
              }
            });
          }

          for (let p = 0; p < 3; p++) {
            this.particlePool.create(
              b.x,
              b.y,
              (Math.random() - 0.5) * 5,
              (Math.random() - 0.5) * 5,
              20,
              20,
              { color: b.color }
            );
          }
          
          if (b.type !== 'laser') {
            b.pierce--;
            if (b.pierce <= 0) {
              this.bulletPool.release(b);
            }
          }

          // 检查敌人是否死亡（在应用伤害后）
          const enemyDied = e.hp <= 0;
          
          if (enemyDied) {
            // 分裂弹效果：在敌人死亡时创建分裂子弹
            if (b.splitShot && b.splitShot > 0) {
              const splitCount = b.splitShot + 1;
              for (let s = 0; s < splitCount; s++) {
                const splitAngle = (Math.PI * 2 / splitCount) * s;
                this.bulletPool.create(
                  e.x,
                  e.y,
                  Math.cos(splitAngle) * 10,
                  Math.sin(splitAngle) * 10,
                  3,
                  actualDamage * 0.5,
                  b.color,
                  {
                    pierce: 1,
                    fire: b.fire,
                    cryo: b.cryo,
                  }
                );
              }
            }
            
            this.enemiesDefeated++;
            if (e.type === 'elite') {
              this.elitesDefeated++;
            }
            this.score += e.type === 'elite' ? 500 : 50;
            this.combo++;
            this.comboTimer = 3000;
            
            // 无限模式：击败敌人增加波数进度
            if (!this.boss && !this.bossSpawned) {
              const progressGain = e.type === 'elite' ? 1 : 0.1; // 精英怪+1%，小怪+0.1%
              this.waveProgress = Math.min(100, this.waveProgress + progressGain);
            }
            
            if (this.player.buffs.vampirism > 0 && Math.random() < 0.01 * this.player.buffs.vampirism) {
              this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
            }

            const goldMult = (1 + this.player.buffs.gold_rush * 0.2) * (this.encounterMultipliers.dropMultiplier || 1.0);
            const xpValue = (e.type === 'elite' ? 50 : 5) * (this.encounterMultipliers.xpMultiplier || 1.0);
            this.dropPool.create(e.x, e.y, 'xp', xpValue);
            if (Math.random() < 0.3 || e.type === 'elite') {
              this.dropPool.create(
                e.x + 10,
                e.y,
                'gold',
                Math.floor((e.type === 'elite' ? 50 : 10) * goldMult)
              );
            }

            for (let p = 0; p < 10; p++) {
              this.particlePool.create(
                e.x,
                e.y,
                (Math.random() - 0.5) * 10,
                (Math.random() - 0.5) * 10,
                30,
                30,
                { color: '#fb923c' }
              );
            }
            
            this.enemyPool.release(e);
            break;
          }
        }
      }

      // Player vs Enemy collision
      if (e && this.player.invulnerable <= 0 && Math.hypot(this.player.x - e.x, this.player.y - e.y) < this.player.radius + e.radius) {
        if (this.player.shieldActive) {
          this.player.shieldActive = false;
          this.player.shieldCooldown = 30000;
          this.player.invulnerable = 1000;
          e.hp -= 50;
          for (let p = 0; p < 20; p++) {
            this.particlePool.create(
              this.player.x,
              this.player.y,
              (Math.random() - 0.5) * 10,
              (Math.random() - 0.5) * 10,
              30,
              30,
              { color: '#60a5fa' }
            );
          }
        } else {
          this.player.hp -= 20;
          e.hp = 0;
          this.enemyPool.release(e);
          this.callbacks.onRedFlash();
          this.combo = 0;
        }
      }
    }

    // Bullet vs Boss collisions
    if (this.boss) {
      for (let j = bullets.length - 1; j >= 0; j--) {
        const b = bullets[j];
        let hit = false;
        
        if (this.boss.phase === 1) {
          this.boss.parts.forEach((p) => {
            if (p.active && Math.hypot((this.boss!.x + p.xOffset) - b.x, (this.boss!.y + p.yOffset) - b.y) < 20 + b.radius) {
              p.hp -= b.damage;
              hit = true;
              if (p.hp <= 0) {
                p.active = false;
                for (let i = 0; i < 20; i++) {
                  this.particlePool.create(
                    this.boss!.x + p.xOffset,
                    this.boss!.y + p.yOffset,
                    (Math.random() - 0.5) * 10,
                    (Math.random() - 0.5) * 10,
                    40,
                    40,
                    { color: '#fb923c' }
                  );
                }
              }
            }
          });
        }

        if (!hit && Math.hypot(this.boss.x - b.x, this.boss.y - b.y) < this.boss.radius + b.radius) {
          this.boss.hp -= b.damage;
          hit = true;
        }

        if (hit) {
          for (let p = 0; p < 3; p++) {
            this.particlePool.create(
              b.x,
              b.y,
              (Math.random() - 0.5) * 5,
              (Math.random() - 0.5) * 5,
              20,
              20,
              { color: b.color }
            );
          }
          if (b.type !== 'laser') {
            this.bulletPool.release(b);
          }
          
          if (this.boss.hp <= 0) {
            this.score += 5000;
            for (let p = 0; p < 100; p++) {
              this.particlePool.create(
                this.boss.x,
                this.boss.y,
                (Math.random() - 0.5) * 20,
                (Math.random() - 0.5) * 20,
                100,
                100,
                { color: '#ef4444' }
              );
            }
            
            for (let i = 0; i < 20; i++) {
              this.dropPool.create(
                this.boss.x + (Math.random() - 0.5) * 100,
                this.boss.y + (Math.random() - 0.5) * 100,
                'xp',
                50
              );
            }
            for (let i = 0; i < 10; i++) {
              this.dropPool.create(
                this.boss.x + (Math.random() - 0.5) * 100,
                this.boss.y + (Math.random() - 0.5) * 100,
                'gold',
                100
              );
            }

            this.bossesDefeated++;
            this.boss = null;
            this.bossSpawned = false; // 重置bossSpawned，允许下一波生成Boss
            
            // 无限模式：进入下一波
            this.currentWave++;
            this.waveProgress = 0; // 重置波进度
            
            // 不调用onVictory，继续游戏（无限模式）
            // setTimeout(() => {
            //   this.callbacks.onVictory(this.getGameState(), {
            //     enemiesDefeated: this.enemiesDefeated,
            //     bossesDefeated: this.bossesDefeated,
            //   });
            // }, 3000);
            break;
          }
        }
      }
    }
  }

  private draw(): void {
    this.ctx.fillStyle = '#050505';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw stars background
    this.ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 50; i++) {
      const y = (this.gameTime * 0.05 + i * 20) % this.canvas.height;
      const x = (Math.sin(i * 123) * 0.5 + 0.5) * this.canvas.width;
      this.ctx.globalAlpha = Math.random() * 0.5 + 0.1;
      this.ctx.fillRect(x, y, 2, 2);
    }
    this.ctx.globalAlpha = 1.0;

    // Draw drops
    this.dropPool.getAll().forEach(d => {
      if (d.type === 'xp') {
        this.ctx.fillStyle = '#3b82f6';
        this.ctx.beginPath();
        this.ctx.arc(d.x, d.y, d.value > 10 ? 8 : 4, 0, Math.PI * 2);
        this.ctx.fill();
      } else {
        this.ctx.fillStyle = '#fbbf24';
        this.ctx.beginPath();
        this.ctx.arc(d.x, d.y, 6, 0, Math.PI * 2);
        this.ctx.fill();
      }
    });

    // Draw enemies
    this.enemyPool.getAll().forEach(e => {
      this.ctx.save();
      this.ctx.translate(e.x, e.y);
      if (e.type === 'elite') {
        this.ctx.fillStyle = '#4b5563';
        this.ctx.beginPath();
        this.ctx.moveTo(0, -e.radius);
        this.ctx.lineTo(e.radius, e.radius);
        this.ctx.lineTo(-e.radius, e.radius);
        this.ctx.fill();
        this.ctx.strokeStyle = '#60a5fa';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(0, 0, e.radius + 5, 0, Math.PI * 2);
        this.ctx.stroke();
      } else {
        this.ctx.fillStyle = '#9ca3af';
        this.ctx.beginPath();
        this.ctx.moveTo(0, e.radius);
        this.ctx.lineTo(e.radius, -e.radius);
        this.ctx.lineTo(-e.radius, -e.radius);
        this.ctx.fill();
      }
      this.ctx.restore();
    });

    // Draw boss
    if (this.boss) {
      this.ctx.save();
      this.ctx.translate(this.boss.x, this.boss.y);
      this.ctx.fillStyle = '#1f2937';
      this.ctx.beginPath();
      this.ctx.arc(0, 0, this.boss.radius, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.strokeStyle = this.boss.phase === 3 ? '#ef4444' : '#f59e0b';
      this.ctx.lineWidth = 4;
      this.ctx.stroke();
      
      this.ctx.fillStyle = this.boss.phase === 3 ? '#ef4444' : '#3b82f6';
      this.ctx.beginPath();
      this.ctx.arc(0, 0, 20, 0, Math.PI * 2);
      this.ctx.fill();

      if (this.boss.phase === 1) {
        this.boss.parts.forEach((p) => {
          if (p.active) {
            this.ctx.fillStyle = '#4b5563';
            this.ctx.fillRect(p.xOffset - 15, p.yOffset - 15, 30, 30);
            this.ctx.fillStyle = '#ef4444';
            this.ctx.fillRect(p.xOffset - 15, p.yOffset - 20, 30 * (p.hp / 500), 4);
          }
        });
      }
      
      this.ctx.fillStyle = '#ef4444';
      this.ctx.fillRect(-this.boss.radius, -this.boss.radius - 20, (this.boss.radius * 2) * (this.boss.hp / this.boss.maxHp), 8);
      
      this.ctx.restore();
    }

    // Draw player
    this.ctx.save();
    this.ctx.translate(this.player.x, this.player.y);
    if (this.player.invulnerable > 0 && Math.floor(this.gameTime / 100) % 2 === 0) {
      this.ctx.globalAlpha = 0.5;
    } else {
      this.ctx.globalAlpha = 1.0;
    }
    
    if (this.player.shipClass === 'Phantom') {
      this.ctx.fillStyle = '#a855f7';
      this.ctx.beginPath();
      this.ctx.moveTo(0, -this.player.radius * 1.5);
      this.ctx.lineTo(this.player.radius, this.player.radius);
      this.ctx.lineTo(0, this.player.radius * 0.5);
      this.ctx.lineTo(-this.player.radius, this.player.radius);
      this.ctx.fill();
    } else if (this.player.shipClass === 'Colossus') {
      this.ctx.fillStyle = '#ef4444';
      this.ctx.fillRect(-this.player.radius, -this.player.radius, this.player.radius * 2, this.player.radius * 2);
    } else if (this.player.shipClass === 'Titan') {
      // 泰坦：金色矩形，内部有橙色矩形
      this.ctx.fillStyle = '#f59e0b';
      this.ctx.fillRect(-this.player.radius, -this.player.radius, this.player.radius * 2, this.player.radius * 2);
      this.ctx.fillStyle = '#ea580c';
      this.ctx.fillRect(-this.player.radius * 0.7, -this.player.radius * 0.7, this.player.radius * 1.4, this.player.radius * 1.4);
    } else if (this.player.shipClass === 'Striker') {
      // 突击者：绿色六边形
      this.ctx.fillStyle = '#10b981';
      this.ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i;
        const x = Math.cos(angle) * this.player.radius;
        const y = Math.sin(angle) * this.player.radius;
        if (i === 0) this.ctx.moveTo(x, y);
        else this.ctx.lineTo(x, y);
      }
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.fillStyle = '#34d399';
      this.ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i;
        const x = Math.cos(angle) * this.player.radius * 0.6;
        const y = Math.sin(angle) * this.player.radius * 0.6;
        if (i === 0) this.ctx.moveTo(x, y);
        else this.ctx.lineTo(x, y);
      }
      this.ctx.closePath();
      this.ctx.fill();
    } else if (this.player.shipClass === 'Scholar') {
      // 学者：靛蓝色八角星
      this.ctx.fillStyle = '#6366f1';
      this.ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI / 4) * i - Math.PI / 2;
        const radius = i % 2 === 0 ? this.player.radius : this.player.radius * 0.6;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i === 0) this.ctx.moveTo(x, y);
        else this.ctx.lineTo(x, y);
      }
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.fillStyle = '#8b5cf6';
      this.ctx.beginPath();
      this.ctx.arc(0, 0, this.player.radius * 0.4, 0, Math.PI * 2);
      this.ctx.fill();
    } else {
      // Nexus
      this.ctx.fillStyle = '#3b82f6';
      this.ctx.beginPath();
      this.ctx.arc(0, 0, this.player.radius, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.fillStyle = '#000';
      this.ctx.beginPath();
      this.ctx.arc(0, 0, this.player.radius * 0.5, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // 绘制战术卫星（根据等级绘制多个）
    if (this.player.buffs.satellite > 0) {
      const satCount = this.player.buffs.satellite;
      const baseAngle = this.gameTime * 0.005;
      const satSpeed = 1 + (this.player.buffs.sat_speed || 0) * 0.2;
      
      for (let i = 0; i < satCount; i++) {
        const satAngle = baseAngle + (Math.PI * 2 / satCount) * i;
        const satRadius = 40;
        const satRelX = Math.cos(satAngle * satSpeed) * satRadius;
        const satRelY = Math.sin(satAngle * satSpeed) * satRadius;
        
        this.ctx.fillStyle = '#60a5fa';
        this.ctx.beginPath();
        this.ctx.arc(satRelX, satRelY, 5, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }
    
    // 重置 globalAlpha
    this.ctx.globalAlpha = 1.0;
    this.ctx.restore();
    
    // 绘制卫星射击线（在 restore 之后，使用绝对坐标）
    if (this.player.buffs.satellite > 0) {
      const satCount = this.player.buffs.satellite;
      const baseAngle = this.gameTime * 0.005;
      const satSpeed = 1 + (this.player.buffs.sat_speed || 0) * 0.2;
      const enemies = this.enemyPool.getAll();
      
      for (let i = 0; i < satCount; i++) {
        const satAngle = baseAngle + (Math.PI * 2 / satCount) * i;
        const satRadius = 40;
        const satX = this.player.x + Math.cos(satAngle * satSpeed) * satRadius;
        const satY = this.player.y + Math.sin(satAngle * satSpeed) * satRadius;
        
        if (enemies.length > 0) {
          // 优先选择Boss作为目标
          let target: { x: number; y: number } | null = null;
          if (this.boss) {
            target = this.boss;
          } else {
            target = enemies.reduce((nearest, e) => {
              const distNearest = Math.hypot(nearest.x - satX, nearest.y - satY);
              const distE = Math.hypot(e.x - satX, e.y - satY);
              return distE < distNearest ? e : nearest;
            });
          }
          
          const dist = Math.hypot(target.x - satX, target.y - satY);
          if (dist < 200) {
            this.ctx.strokeStyle = '#60a5fa';
            this.ctx.globalAlpha = 0.3;
            this.ctx.lineWidth = 1;
            this.ctx.beginPath();
            this.ctx.moveTo(satX, satY);
            this.ctx.lineTo(target.x, target.y);
            this.ctx.stroke();
            this.ctx.globalAlpha = 1.0;
          }
        }
      }
    }

    // Draw bullets
    this.bulletPool.getAll().forEach(b => {
      if (b.type === 'laser') {
        this.ctx.fillStyle = b.color;
        this.ctx.globalAlpha = (b.life || 0) / 60;
        this.ctx.fillRect(b.x - b.radius, b.y, b.radius * 2, b.height || 0);
        this.ctx.globalAlpha = 1.0;
      } else {
        this.ctx.fillStyle = b.color;
        this.ctx.beginPath();
        this.ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        this.ctx.fill();
      }
    });

    this.enemyBullets.forEach(b => {
      if (b.type === 'laser') {
        this.ctx.fillStyle = b.color;
        this.ctx.fillRect(b.x - b.radius, b.y, b.radius * 2, b.height || 0);
      } else {
        this.ctx.fillStyle = b.color;
        this.ctx.beginPath();
        this.ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        this.ctx.fill();
      }
    });

    // Draw particles
    this.particlePool.getAll().forEach(p => {
      if (p.type === 'shockwave') {
        this.ctx.strokeStyle = '#a855f7';
        this.ctx.lineWidth = 2;
        this.ctx.globalAlpha = (p.life || 0) / (p.maxLife || 1);
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.radius || 0, 0, Math.PI * 2);
        this.ctx.stroke();
      } else if (p.type === 'warning') {
        this.ctx.fillStyle = '#ef4444';
        this.ctx.globalAlpha = ((p.life || 0) / (p.maxLife || 1)) * 0.3;
        this.ctx.fillRect(p.x - (p.radius || 0), p.y, (p.radius || 0) * 2, this.canvas.height);
      } else {
        this.ctx.fillStyle = p.color || '#ffffff';
        this.ctx.globalAlpha = (p.life || 0) / (p.maxLife || 1);
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        this.ctx.fill();
      }
    });
    this.ctx.globalAlpha = 1.0;
  }

  // Public API
  togglePause(): void {
    this.isPaused = !this.isPaused;
  }

  triggerDodge(): void {
    const cost = 30 * (1 - this.player.buffs.skill_cd * 0.15);
    if (this.player.energy >= cost) {
      this.player.energy -= cost;
      this.player.invulnerable = 500;
      if (this.player.shipClass === 'Phantom') {
        this.player.y -= 150;
        this.particlePool.create(this.player.x, this.player.y, 0, 0, 1, 1, { type: 'shockwave', radius: 100 });
        this.enemyPool.getAll().forEach(e => {
          const dist = Math.hypot(e.x - this.player.x, e.y - this.player.y);
          if (dist < 100) e.hp -= this.player.attack * 5;
        });
      }
    }
  }

  triggerSkill(): void {
    // Striker 和 Scholar 没有主动技能，直接返回
    if (this.player.shipClass === 'Striker' || this.player.shipClass === 'Scholar') {
      return;
    }
    
    // 泰坦：必须能量条满了才能释放技能
    if (this.player.shipClass === 'Titan') {
      if (this.player.energy < this.player.maxEnergy) {
        return; // 如果能量未满，不执行技能
      }
      // 能量消耗在技能内部处理
    } else {
      // 其他机型：消耗固定能量
      const cost = 100 * (1 - this.player.buffs.skill_cd * 0.15);
      if (this.player.energy < cost) {
        return; // 如果能量不足，不执行技能
      }
      this.player.energy -= cost;
    }
    
    // 通知技能使用（只有在技能实际执行时才通知）
    this.callbacks.onSkillUsed?.();
    
    if (this.player.shipClass === 'Phantom') {
      // 幻影：虚空冲刺 - 根据方向键决定冲刺方向，对路径上的敌人造成伤害
      const dashDistance = 200;
      
      // 检测方向键
      let dashAngle = -Math.PI / 2; // 默认向上（前面）
      let hasDirection = false;
      
      if (this.keys['w'] || this.keys['W']) {
        dashAngle = -Math.PI / 2; // 向上
        hasDirection = true;
      } else if (this.keys['s'] || this.keys['S']) {
        dashAngle = Math.PI / 2; // 向下
        hasDirection = true;
      } else if (this.keys['a'] || this.keys['A']) {
        dashAngle = Math.PI; // 向左
        hasDirection = true;
      } else if (this.keys['d'] || this.keys['D']) {
        dashAngle = 0; // 向右
        hasDirection = true;
      }
      
      // 如果没有按方向键，默认向上
      if (!hasDirection) {
        dashAngle = -Math.PI / 2;
      }
      
      // 确保 canvas 尺寸有效
      if (this.canvas.width <= 0 || this.canvas.height <= 0) {
        // 如果 canvas 尺寸无效，不执行相位移动
        return;
      }
      const maxX = this.canvas.width - this.player.radius;
      const maxY = this.canvas.height - this.player.radius;
      const newX = Math.max(this.player.radius, Math.min(maxX, 
        this.player.x + Math.cos(dashAngle) * dashDistance));
      const newY = Math.max(this.player.radius, Math.min(maxY, 
        this.player.y + Math.sin(dashAngle) * dashDistance));
      
      // 对路径上的敌人造成伤害
      this.enemyPool.getAll().forEach(e => {
        const dist = Math.hypot(e.x - this.player.x, e.y - this.player.y);
        if (dist < 150) {
          e.hp -= this.player.attack * 8;
          // 击退效果
          const angle = Math.atan2(e.y - this.player.y, e.x - this.player.x);
          e.x += Math.cos(angle) * 30;
          e.y += Math.sin(angle) * 30;
        }
      });
      
      // 对Boss造成伤害
      if (this.boss) {
        const dist = Math.hypot(this.boss.x - this.player.x, this.boss.y - this.player.y);
        if (dist < 150) {
          this.boss.hp -= this.player.attack * 5;
        }
      }
      
      this.player.x = newX;
      this.player.y = newY;
      this.player.invulnerable = 1000; // 1秒无敌
      this.particlePool.create(this.player.x, this.player.y, 0, 0, 1, 1, { type: 'shockwave', radius: 150 });
      
    } else if (this.player.shipClass === 'Colossus') {
        // 巨像：过载护盾 - 吸收子弹并转化为激光（连接上下边框）
        this.player.invulnerable = 2000; // 2秒无敌
        // 清除附近的敌人子弹
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
          const eb = this.enemyBullets[i];
          const dist = Math.hypot(eb.x - this.player.x, eb.y - this.player.y);
          if (dist < 200) {
            this.enemyBullets.splice(i, 1);
            // 生成粒子效果
            this.particlePool.create(eb.x, eb.y, 0, 0, 20, 20, { color: '#60a5fa' });
          }
        }
        // 发射激光（从顶部到底部，连接上下边框）
        const laserHeight = this.canvas.height; // 激光高度等于画布高度
        const laserY = 0; // 从顶部开始
        this.bulletPool.create(
          this.player.x,
          laserY,
          0,
          0,
          40,
          this.player.attack * 10,
          '#ef4444',
          { type: 'laser', height: laserHeight, life: 60 }
        );
        
      } else if (this.player.shipClass === 'Nexus') {
        // 枢纽：纳米风暴 - 发射大量追踪无人机
        for (let i = 0; i < 8; i++) {
          const angle = (Math.PI * 2 * i) / 8;
          this.bulletPool.create(
            this.player.x,
            this.player.y,
            Math.cos(angle) * 5,
            Math.sin(angle) * 5,
            6,
            this.player.attack * 3,
            '#3b82f6',
            { homing: true, life: 300 }
          );
        }
        // 额外效果：短暂提升射速
      } else if (this.player.shipClass === 'Titan') {
        // 泰坦：毁灭打击 - 消耗所有能量，全屏秒杀除Boss外的所有敌人
        // 消耗所有能量
        this.player.energy = 0;
        
        // 获取所有敌人（不包括Boss）
        const enemies = this.enemyPool.getAll();
        const enemiesToKill: typeof enemies = [];
        
        // 收集需要击杀的敌人（全屏范围内，不包括Boss）
        enemies.forEach(e => {
          // 检查敌人是否在屏幕内（全屏范围）
          if (e.x >= -50 && e.x <= this.canvas.width + 50 && 
              e.y >= -50 && e.y <= this.canvas.height + 50) {
            enemiesToKill.push(e);
          }
        });
        
        // 击杀敌人并生成战利品
        enemiesToKill.forEach(e => {
          // 记录敌人类型和位置
          const wasElite = e.type === 'elite';
          const enemyX = e.x;
          const enemyY = e.y;
          
          // 击杀敌人
          e.hp = 0;
          
          // 更新统计数据
          this.enemiesDefeated++;
          if (wasElite) {
            this.elitesDefeated++;
          }
          this.score += wasElite ? 500 : 50;
          this.combo++;
          this.comboTimer = 3000;
          
          // 无限模式：击败敌人增加波数进度
          if (!this.boss && !this.bossSpawned) {
            const progressGain = wasElite ? 1 : 0.1; // 精英怪+1%，小怪+0.1%
            this.waveProgress = Math.min(100, this.waveProgress + progressGain);
          }
          
          // 吸血效果
          if (this.player.buffs.vampirism > 0 && Math.random() < 0.01 * this.player.buffs.vampirism) {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
          }
          
          // 生成战利品掉落
          const goldMult = (1 + this.player.buffs.gold_rush * 0.2) * (this.encounterMultipliers.dropMultiplier || 1.0);
          const xpValue = (wasElite ? 50 : 5) * (this.encounterMultipliers.xpMultiplier || 1.0);
          this.dropPool.create(enemyX, enemyY, 'xp', xpValue);
          if (Math.random() < 0.3 || wasElite) {
            this.dropPool.create(
              enemyX + 10,
              enemyY,
              'gold',
              Math.floor((wasElite ? 50 : 10) * goldMult)
            );
          }
          
          // 生成爆炸效果
          for (let p = 0; p < 15; p++) {
            this.particlePool.create(
              enemyX,
              enemyY,
              (Math.random() - 0.5) * 8,
              (Math.random() - 0.5) * 8,
              30,
              30,
              { color: '#fbbf24' }
            );
          }
          
          // 释放敌人对象
          this.enemyPool.release(e);
        });
        
        // 清除屏幕内的敌人子弹
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
          const eb = this.enemyBullets[i];
          if (eb.x >= -50 && eb.x <= this.canvas.width + 50 && 
              eb.y >= -50 && eb.y <= this.canvas.height + 50) {
            this.enemyBullets.splice(i, 1);
            this.particlePool.create(eb.x, eb.y, 0, 0, 15, 15, { color: '#fbbf24' });
          }
        }
        
        // 全屏闪光效果
        this.particlePool.create(this.canvas.width / 2, this.canvas.height / 2, 0, 0, 1, 1, { 
          type: 'shockwave', 
          radius: Math.max(this.canvas.width, this.canvas.height) 
        });
    }
  }

  selectUpgrade(skillId: string): void {
    if (skillId in this.player.buffs) {
      if (typeof (this.player.buffs as any)[skillId] === 'boolean') {
        (this.player.buffs as any)[skillId] = true;
      } else {
        (this.player.buffs as any)[skillId]++;
      }
    }
    if (skillId === 'max_hp') {
      this.player.maxHp += 20;
      this.player.hp += 20;
    }
    if (skillId === 'shield' && this.player.buffs.shield === 1) {
      this.player.shieldActive = true;
    }
    this.isPaused = false;
  }

  getHUDState(): HUDState {
    return {
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      energy: this.player.energy,
      maxEnergy: this.player.maxEnergy,
      score: this.score,
      combo: this.combo,
      progress: Math.min(100, this.waveProgress), // 无限模式：显示波数进度
      level: this.player.level,
      xp: this.player.xp,
      requiredXp: this.player.requiredXp,
      playerBuffs: { ...this.player.buffs },
      currentWave: this.currentWave, // 当前波数
    };
  }

  getGameState(): GameState {
    return {
      ...this.initialState,
      player: {
        ...this.initialState.player,
        score: this.score,
        combo: this.combo,
        level: this.player.level,
        xp: this.player.xp,
        gold: this.initialState.player.gold + Math.floor(this.score / 100),
      },
    };
  }

  getPlayer(): Player {
    return this.player;
  }

  getBoss(): Boss | null {
    return this.boss;
  }

  cleanup(): void {
    this.stop();
    window.removeEventListener('keydown', () => {});
    window.removeEventListener('keyup', () => {});
    this.bulletPool.clear();
    this.enemyPool.clear();
    this.particlePool.clear();
    this.dropPool.clear();
    this.enemyBullets = [];
  }
}
