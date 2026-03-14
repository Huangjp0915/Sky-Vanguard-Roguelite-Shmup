export type ShipClass = 'Phantom' | 'Colossus' | 'Nexus' | 'Titan' | 'Striker' | 'Scholar';

export interface ShipStats {
  hp: number;
  maxHp: number;
  attack: number;
  speed: number;
  defense: number;
  fireRate: number;
  critRate: number;
  energy: number;
  maxEnergy: number;
}

export interface ShipData {
  shipClass: ShipClass;
  level: number;
  upgrades: {
    attack: number;
    hp: number;
    speed: number;
    defense: number;
  };
}

export interface PlayerState {
  shipClass: ShipClass;
  stats: ShipStats;
  level: number;
  xp: number;
  score: number;
  combo: number;
  gold: number;
  techPoints: number;
  stamina: number;
  lastStaminaUpdate: number;
  synthesisStones: number;
  activeBuffs: string[];
  ships: Record<ShipClass, ShipData>;
}

export type EquipmentSlot = '主炮' | '副武器' | '引擎' | '装甲' | '核心' | '材料';
export type EquippableSlot = Exclude<EquipmentSlot, '材料'>; // 可装备的槽位（排除材料）
export type Rarity = '普通' | '优秀' | '精炼' | '史诗' | '传说' | '神话';

export interface Material {
  id: string;
  name: string;
  desc: string;
  effect: string; // 效果类型，如 'fire_damage', 'ice_slow', 'lightning_crit' 等
  value: number; // 效果数值
  icon?: string; // 图标标识
}

export interface Equipment {
  id: string;
  name: string;
  slot: EquipmentSlot;
  rarity: Rarity;
  stats: Partial<ShipStats>;
  setName?: string;
  materials?: Material[]; // 融合的材料
}

export interface ShopItem {
  id: string;
  type?: 'equipment' | 'synthesisStone' | 'material';
  equipment?: Equipment;
  material?: Material;
  price: number;
  purchased: boolean;
  slot?: EquipmentSlot; // 用于分类显示
}

export interface RouletteItem {
  id: string;
  equipment: Equipment;
  drawn: boolean;
}

export type TaskType = 'daily' | 'weekly' | 'achievement';

export interface Task {
  id: string;
  type: TaskType;
  desc: string;
  target: number;
  progress: number;
  rewardGold: number;
  rewardExp: number;
  rewardActivity?: number;
  rewardEquipmentRarity?: Rarity;
  completed: boolean;
  claimed: boolean;
  unlocked?: boolean; // 是否已解锁（用于成就系统）
  requiredAchievementId?: string; // 前置成就ID（完成该成就后才能解锁）
  stage?: number; // 成就阶段（1=第一阶段，2=第二阶段，以此类推）
}

export interface ActivityChest {
  id: string;
  requiredActivity: number;
  claimed: boolean;
}

export interface SignInRecord {
  daily: {
    lastSignInDate: string; // YYYY-MM-DD
    consecutiveDays: number; // 连续签到天数
  };
  weekly: {
    lastSignInWeek: string; // YYYY-WW (年份-周数)
    consecutiveWeeks: number; // 连续签到周数
  };
  monthly: {
    lastSignInMonth: string; // YYYY-MM
    consecutiveMonths: number; // 连续签到月数
  };
}

export interface TasksState {
  dailyActivity: number;
  weeklyActivity: number;
  dailyTasks: Task[];
  weeklyTasks: Task[];
  achievements: Task[];
  dailyChests: ActivityChest[];
  weeklyChests: ActivityChest[];
  lastLoginDate: string;
  signIn?: SignInRecord; // 签到记录
}

export interface EncounterEffect {
  id: string;
  name: string;
  description: string;
  type: 'positive' | 'negative' | 'neutral';
  icon?: string;
}

export interface GameSessionStats {
  wave: number;
  enemiesDefeated: number;
  elitesDefeated: number;
  bossesDefeated: number;
  skills: Array<{ id: string; level: number }>;
  encounter?: EncounterEffect;
}

export interface GameState {
  status: 'hangar' | 'playing' | 'upgrading' | 'gameover' | 'victory';
  stageProgress: number; // 0 to 100
  player: PlayerState;
  inventory: Equipment[];
  equipped: Record<EquippableSlot, Equipment | null>;
  shop: {
    items: ShopItem[];
    refreshCount: number;
    itemsByCategory?: Record<EquippableSlot, ShopItem[]>; // 按槽位分类的商店物品
    materials?: ShopItem[]; // 材料商店
    roulette: {
      items: RouletteItem[];
      drawCount: number;
    };
  };
  tasks: TasksState;
  currentEncounter?: EncounterEffect; // 当前对局的奇遇效果
  lastSessionStats?: GameSessionStats; // 上一次对局的统计
  unlockedShips?: ShipClass[]; // 已解锁的机型列表
}
