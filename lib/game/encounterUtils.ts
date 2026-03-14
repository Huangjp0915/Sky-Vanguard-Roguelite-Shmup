// 奇遇效果系统

export interface EncounterEffect {
  id: string;
  name: string;
  description: string;
  type: 'positive' | 'negative' | 'neutral';
  apply: (engine: any) => void; // GameEngine实例
  icon?: string;
}

// 20种奇遇效果
export const ENCOUNTER_EFFECTS: EncounterEffect[] = [
  {
    id: 'double_enemies',
    name: '敌潮涌动',
    description: '本局敌人数量翻倍',
    type: 'negative',
    icon: '👹',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.enemySpawnRate = 2.0;
    }
  },
  {
    id: 'double_drops',
    name: '财源滚滚',
    description: '本局敌人掉落翻倍',
    type: 'positive',
    icon: '💰',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.dropMultiplier = 2.0;
    }
  },
  {
    id: 'slow_movement',
    name: '重力异常',
    description: '本局移动速度降低50%',
    type: 'negative',
    icon: '🐌',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.speedMultiplier = 0.5;
    }
  },
  {
    id: 'fast_movement',
    name: '疾风之力',
    description: '本局移动速度提升50%',
    type: 'positive',
    icon: '💨',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.speedMultiplier = 1.5;
    }
  },
  {
    id: 'double_damage',
    name: '狂暴之力',
    description: '本局攻击力翻倍',
    type: 'positive',
    icon: '⚔️',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.attackMultiplier = 2.0;
    }
  },
  {
    id: 'half_damage',
    name: '虚弱诅咒',
    description: '本局攻击力减半',
    type: 'negative',
    icon: '💀',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.attackMultiplier = 0.5;
    }
  },
  {
    id: 'double_hp',
    name: '钢铁之躯',
    description: '本局最大生命值翻倍',
    type: 'positive',
    icon: '🛡️',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.hpMultiplier = 2.0;
      if (engine.player) {
        engine.player.maxHp *= 2;
        engine.player.hp *= 2;
      }
    }
  },
  {
    id: 'half_hp',
    name: '脆弱诅咒',
    description: '本局最大生命值减半',
    type: 'negative',
    icon: '💔',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.hpMultiplier = 0.5;
      if (engine.player) {
        engine.player.maxHp = Math.floor(engine.player.maxHp * 0.5);
        engine.player.hp = Math.min(engine.player.hp, engine.player.maxHp);
      }
    }
  },
  {
    id: 'double_fire_rate',
    name: '急速射击',
    description: '本局射速翻倍',
    type: 'positive',
    icon: '🔫',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.fireRateMultiplier = 2.0;
    }
  },
  {
    id: 'half_fire_rate',
    name: '卡壳',
    description: '本局射速减半',
    type: 'negative',
    icon: '🔧',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.fireRateMultiplier = 0.5;
    }
  },
  {
    id: 'double_xp',
    name: '经验加成',
    description: '本局经验值翻倍',
    type: 'positive',
    icon: '⭐',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.xpMultiplier = 2.0;
    }
  },
  {
    id: 'enemy_faster',
    name: '敌人加速',
    description: '本局敌人移动速度提升50%',
    type: 'negative',
    icon: '👻',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.enemySpeedMultiplier = 1.5;
    }
  },
  {
    id: 'enemy_slower',
    name: '敌人减速',
    description: '本局敌人移动速度降低30%',
    type: 'positive',
    icon: '❄️',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.enemySpeedMultiplier = 0.7;
    }
  },
  {
    id: 'double_energy',
    name: '能量充沛',
    description: '本局能量上限翻倍',
    type: 'positive',
    icon: '⚡',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.energyMultiplier = 2.0;
      if (engine.player) {
        engine.player.maxEnergy *= 2;
        engine.player.energy *= 2;
      }
    }
  },
  {
    id: 'no_energy_regen',
    name: '能量枯竭',
    description: '本局能量无法自然恢复',
    type: 'negative',
    icon: '🔋',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.energyRegenMultiplier = 0;
    }
  },
  {
    id: 'double_crit',
    name: '致命一击',
    description: '本局暴击率和暴击伤害翻倍',
    type: 'positive',
    icon: '🎯',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.critRateMultiplier = 2.0;
      engine.encounterMultipliers.critDamageMultiplier = 2.0;
    }
  },
  {
    id: 'enemy_tankier',
    name: '敌人强化',
    description: '本局敌人血量提升50%',
    type: 'negative',
    icon: '🛡️',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.enemyHpMultiplier = 1.5;
    }
  },
  {
    id: 'enemy_weaker',
    name: '敌人削弱',
    description: '本局敌人血量降低30%',
    type: 'positive',
    icon: '💉',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.enemyHpMultiplier = 0.7;
    }
  },
  {
    id: 'double_score',
    name: '分数加成',
    description: '本局分数翻倍',
    type: 'positive',
    icon: '🏆',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.scoreMultiplier = 2.0;
    }
  },
  {
    id: 'random_teleport',
    name: '空间扭曲',
    description: '本局每30秒随机传送一次',
    type: 'neutral',
    icon: '🌀',
    apply: (engine) => {
      engine.encounterMultipliers = engine.encounterMultipliers || {};
      engine.encounterMultipliers.randomTeleport = true;
      engine.encounterMultipliers.teleportInterval = 30000; // 30秒
    }
  },
];

// 随机抽取一个奇遇效果
export function getRandomEncounter(): EncounterEffect {
  const randomIndex = Math.floor(Math.random() * ENCOUNTER_EFFECTS.length);
  return ENCOUNTER_EFFECTS[randomIndex];
}
