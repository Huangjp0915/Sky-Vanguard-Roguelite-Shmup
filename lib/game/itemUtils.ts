import { Equipment, EquipmentSlot, EquippableSlot, Rarity, Material } from './types';

// 稀有度颜色定义
export const RARITY_COLORS: Record<Rarity, string> = {
  '普通': 'text-white bg-white/20',
  '优秀': 'text-green-400 bg-green-500/20',
  '精炼': 'text-blue-400 bg-blue-500/20',
  '史诗': 'text-purple-400 bg-purple-500/20',
  '传说': 'text-orange-400 bg-orange-500/20',
  '神话': 'text-red-500 bg-red-500/20',
};

// 稀有度倍数定义
export const RARITY_MULTIPLIERS: Record<Rarity, number> = {
  '普通': 1,
  '优秀': 1.5,
  '精炼': 2.5,
  '史诗': 4,
  '传说': 7,
  '神话': 12,
};

// 11种材料定义（包括合成石）
export const ALL_MATERIALS: Material[] = [
  { id: 'fire_stone', name: '火焰石', desc: '融合后攻击附加火焰伤害', effect: 'fire_damage', value: 10, icon: '🔥' },
  { id: 'ice_crystal', name: '寒冰水晶', desc: '融合后攻击有概率冰冻敌人', effect: 'ice_slow', value: 20, icon: '❄️' },
  { id: 'lightning_core', name: '雷电核心', desc: '融合后提升暴击率', effect: 'lightning_crit', value: 5, icon: '⚡' },
  { id: 'poison_gem', name: '剧毒宝石', desc: '融合后攻击附加持续伤害', effect: 'poison_dot', value: 15, icon: '💚' },
  { id: 'holy_shard', name: '神圣碎片', desc: '融合后提升生命值上限', effect: 'holy_hp', value: 50, icon: '✨' },
  { id: 'dark_essence', name: '暗影精华', desc: '融合后提升攻击力', effect: 'dark_attack', value: 20, icon: '🌑' },
  { id: 'wind_feather', name: '疾风之羽', desc: '融合后提升移动速度', effect: 'wind_speed', value: 10, icon: '💨' },
  { id: 'earth_scale', name: '大地鳞片', desc: '融合后提升防御力', effect: 'earth_defense', value: 15, icon: '🛡️' },
  { id: 'void_fragment', name: '虚空碎片', desc: '融合后提升能量上限', effect: 'void_energy', value: 30, icon: '🌀' },
  { id: 'chaos_orb', name: '混沌之球', desc: '融合后随机提升所有属性', effect: 'chaos_all', value: 10, icon: '💫' },
  { id: 'synthesis_stone', name: '合成石', desc: '用于装备合成和材料融合，提升成功率', effect: 'synthesis_boost', value: 1, icon: '💎' },
];

// 根据槽位和稀有度概率生成装备
export const generateEquipmentBySlot = (slot: EquipmentSlot, rarity?: Rarity): Equipment => {
  if (!rarity) {
    // 按概率生成稀有度：普通70%，优秀50%，精炼30%，史诗5%，传说1%，神话0.001%
    const rand = Math.random() * 100;
    if (rand <= 0.001) rarity = '神话';
    else if (rand <= 1.001) rarity = '传说';
    else if (rand <= 6.001) rarity = '史诗';
    else if (rand <= 36.001) rarity = '精炼';
    else if (rand <= 86.001) rarity = '优秀';
    else rarity = '普通';
  }

  const mult = RARITY_MULTIPLIERS[rarity];
  const stats: any = {};
  
  if (slot === '主炮' || slot === '副武器') stats.attack = Math.floor((Math.random() * 5 + 5) * mult);
  if (slot === '装甲') stats.maxHp = Math.floor((Math.random() * 20 + 20) * mult);
  if (slot === '引擎') stats.speed = Math.floor((Math.random() * 1 + 1) * mult);
  if (slot === '核心') stats.energy = Math.floor((Math.random() * 10 + 10) * mult);

  return {
    id: Math.random().toString(36).substr(2, 9),
    name: `${rarity} ${slot}`,
    slot,
    rarity,
    stats
  };
};

// 生成商店物品（按槽位分类，每个槽位5个装备）
export const generateShopItemsByCategory = (): Record<EquippableSlot, Equipment[]> => {
  const slots: EquippableSlot[] = ['主炮', '副武器', '引擎', '装甲', '核心'];
  const result: Record<EquippableSlot, Equipment[]> = {} as any;
  
  slots.forEach(slot => {
    result[slot] = [];
    // 每个槽位生成5个装备，按稀有度概率分布
    const rarityProbs = [
      { rarity: '普通' as Rarity, prob: 0.70 },
      { rarity: '优秀' as Rarity, prob: 0.50 },
      { rarity: '精炼' as Rarity, prob: 0.30 },
      { rarity: '史诗' as Rarity, prob: 0.05 },
      { rarity: '传说' as Rarity, prob: 0.01 },
      { rarity: '神话' as Rarity, prob: 0.001 },
    ];
    
    for (let i = 0; i < 5; i++) {
      const rand = Math.random();
      let cumulative = 0;
      let selectedRarity: Rarity = '普通';
      
      for (const { rarity, prob } of rarityProbs) {
        cumulative += prob;
        if (rand <= cumulative) {
          selectedRarity = rarity;
          break;
        }
      }
      
      result[slot].push(generateEquipmentBySlot(slot, selectedRarity));
    }
  });
  
  return result;
};

export const createSynthesisStone = (): Equipment => ({
  id: Math.random().toString(36).substr(2, 9),
  name: '合成石',
  slot: '材料',
  rarity: '精炼',
  stats: {}
});

export const generateEquipment = (isRouletteGuaranteed: boolean = false): Equipment => {
  const slots: EquipmentSlot[] = ['主炮', '副武器', '引擎', '装甲', '核心'];
  const slot = slots[Math.floor(Math.random() * slots.length)];
  
  let probs = {
    '普通': 0.639,
    '优秀': 0.20,
    '精炼': 0.10,
    '史诗': 0.05,
    '传说': 0.01,
    '神话': 0.001
  };

  if (isRouletteGuaranteed) {
    probs = {
      '普通': 0,
      '优秀': 0,
      '精炼': 0,
      '史诗': 0,
      '传说': 0.90,
      '神话': 0.10
    };
  }

  const rand = Math.random();
  let cumulative = 0;
  let rarity: Rarity = '普通';
  
  for (const [r, p] of Object.entries(probs)) {
    cumulative += p;
    if (rand <= cumulative) {
      rarity = r as Rarity;
      break;
    }
  }

  const mult = RARITY_MULTIPLIERS[rarity];
  const stats: any = {};
  
  if (slot === '主炮' || slot === '副武器') stats.attack = Math.floor((Math.random() * 5 + 5) * mult);
  if (slot === '装甲') stats.maxHp = Math.floor((Math.random() * 20 + 20) * mult);
  if (slot === '引擎') stats.speed = Math.floor((Math.random() * 1 + 1) * mult);
  if (slot === '核心') stats.energy = Math.floor((Math.random() * 10 + 10) * mult);

  return {
    id: Math.random().toString(36).substr(2, 9),
    name: `${rarity} ${slot}`,
    slot,
    rarity,
    stats
  };
};

export const generateChestEquipment = (): Equipment => {
  const slots: EquipmentSlot[] = ['主炮', '副武器', '引擎', '装甲', '核心'];
  const slot = slots[Math.floor(Math.random() * slots.length)];
  
  const rand = Math.random() * 100;
  let rarity: Rarity = '普通';
  if (rand <= 0.1) rarity = '神话';
  else if (rand <= 1.1) rarity = '传说';
  else if (rand <= 6.1) rarity = '史诗';
  else if (rand <= 16.1) rarity = '精炼';
  else if (rand <= 36.1) rarity = '优秀';
  else rarity = '普通';

  const mult = RARITY_MULTIPLIERS[rarity];
  const stats: any = {};
  
  if (slot === '主炮' || slot === '副武器') stats.attack = Math.floor((Math.random() * 5 + 5) * mult);
  if (slot === '装甲') stats.maxHp = Math.floor((Math.random() * 20 + 20) * mult);
  if (slot === '引擎') stats.speed = Math.floor((Math.random() * 1 + 1) * mult);
  if (slot === '核心') stats.energy = Math.floor((Math.random() * 10 + 10) * mult);

  return {
    id: Math.random().toString(36).substr(2, 9),
    name: `${rarity} ${slot}`,
    slot,
    rarity,
    stats
  };
};
