'use client';

import React, { useState, useEffect } from 'react';
import { GameState, ShipClass, ShipStats, Task, ActivityChest, EncounterEffect } from '@/lib/game/types';
import Hangar from '@/components/Hangar';
import Game from '@/components/Game';
import { motion, AnimatePresence } from 'motion/react';
import { updateTasks } from '@/lib/game/taskUtils';
import { getRandomEncounter } from '@/lib/game/encounterUtils';

// 技能列表（用于显示统计信息）
const ALL_SKILLS = [
  { id: 'multishot', title: '多重射击' },
  { id: 'fire', title: '燃烧弹' },
  { id: 'satellite', title: '战术卫星' },
  { id: 'rapid_fire', title: '急速射击' },
  { id: 'heavy_caliber', title: '重型口径' },
  { id: 'piercing', title: '穿甲弹' },
  { id: 'cryo', title: '冰冻弹' },
  { id: 'sat_speed', title: '超频马达' },
  { id: 'shield', title: '能量护盾' },
  { id: 'magnet', title: '磁性力场' },
  { id: 'overclock', title: '超频' },
  { id: 'crit_rate', title: '精密光学' },
  { id: 'crit_dmg', title: '致命打击' },
  { id: 'vampirism', title: '吸血' },
  { id: 'max_hp', title: '装甲强化' },
  { id: 'energy_regen', title: '反应堆升级' },
  { id: 'skill_cd', title: '高效能' },
  { id: 'explosive', title: '高爆弹' },
  { id: 'homing', title: '追踪导弹' },
  { id: 'gold_rush', title: '淘金热' },
  { id: 'time_dilation', title: '时间扭曲' },
  { id: 'chain_lightning', title: '连锁闪电' },
  { id: 'armor_penetration', title: '护甲穿透' },
  { id: 'life_steal', title: '生命汲取' },
  { id: 'barrage_storm', title: '弹幕风暴' },
  { id: 'phase_shift', title: '相位移动' },
  { id: 'energy_burst', title: '能量爆发' },
  { id: 'reflect_shield', title: '反射护盾' },
  { id: 'death_mark', title: '死亡标记' },
  { id: 'split_shot', title: '分裂弹' },
];

const INITIAL_STATS: Record<ShipClass, ShipStats> = {
  Phantom: { hp: 100, maxHp: 100, attack: 15, speed: 6, defense: 5, fireRate: 10, critRate: 0.2, energy: 0, maxEnergy: 100 },
  Colossus: { hp: 300, maxHp: 300, attack: 25, speed: 3, defense: 20, fireRate: 5, critRate: 0.05, energy: 0, maxEnergy: 100 },
  Nexus: { hp: 150, maxHp: 150, attack: 10, speed: 4.5, defense: 10, fireRate: 15, critRate: 0.1, energy: 0, maxEnergy: 100 },
  Titan: { hp: 250, maxHp: 250, attack: 30, speed: 5, defense: 25, fireRate: 8, critRate: 0.15, energy: 0, maxEnergy: 200 },
  Striker: { hp: 240, maxHp: 240, attack: 28, speed: 5.5, defense: 24, fireRate: 9, critRate: 0.18, energy: 0, maxEnergy: 0 }, // 能量为0，没有主动技能
  Scholar: { hp: 200, maxHp: 200, attack: 22, speed: 4.5, defense: 18, fireRate: 8, critRate: 0.12, energy: 0, maxEnergy: 0 }, // 能量为0，没有主动技能，经验值翻倍
};

const INITIAL_DAILY_TASKS: Task[] = [
  { id: 'd1', type: 'daily', desc: '登录游戏', target: 1, progress: 1, rewardGold: 100, rewardExp: 50, rewardActivity: 20, completed: true, claimed: false },
  { id: 'd2', type: 'daily', desc: '进行1次游戏', target: 1, progress: 0, rewardGold: 200, rewardExp: 100, rewardActivity: 30, completed: false, claimed: false },
  { id: 'd3', type: 'daily', desc: '击败100个敌人', target: 100, progress: 0, rewardGold: 300, rewardExp: 150, rewardActivity: 20, completed: false, claimed: false },
  { id: 'd4', type: 'daily', desc: '升级1次战机', target: 1, progress: 0, rewardGold: 200, rewardExp: 100, rewardActivity: 15, completed: false, claimed: false },
  { id: 'd5', type: 'daily', desc: '抽取1次轮盘', target: 1, progress: 0, rewardGold: 300, rewardExp: 100, rewardActivity: 15, completed: false, claimed: false },
  { id: 'd6', type: 'daily', desc: '使用5次主动技能', target: 5, progress: 0, rewardGold: 250, rewardExp: 120, rewardActivity: 20, completed: false, claimed: false },
  { id: 'd7', type: 'daily', desc: '获得5000分', target: 5000, progress: 0, rewardGold: 400, rewardExp: 200, rewardActivity: 25, completed: false, claimed: false },
  { id: 'd8', type: 'daily', desc: '购买3件商店物品', target: 3, progress: 0, rewardGold: 350, rewardExp: 150, rewardActivity: 20, completed: false, claimed: false },
  { id: 'd9', type: 'daily', desc: '装备2件装备', target: 2, progress: 0, rewardGold: 250, rewardExp: 100, rewardActivity: 15, completed: false, claimed: false },
  { id: 'd10', type: 'daily', desc: '合成1次装备', target: 1, progress: 0, rewardGold: 400, rewardExp: 180, rewardActivity: 25, completed: false, claimed: false },
];

const INITIAL_WEEKLY_TASKS: Task[] = [
  { id: 'w1', type: 'weekly', desc: '累计登录3天', target: 3, progress: 1, rewardGold: 500, rewardExp: 300, rewardActivity: 20, completed: false, claimed: false },
  { id: 'w2', type: 'weekly', desc: '进行10次游戏', target: 10, progress: 0, rewardGold: 1000, rewardExp: 500, rewardActivity: 30, completed: false, claimed: false },
  { id: 'w3', type: 'weekly', desc: '击败1000个敌人', target: 1000, progress: 0, rewardGold: 1500, rewardExp: 800, rewardActivity: 20, completed: false, claimed: false },
  { id: 'w4', type: 'weekly', desc: '获得1件史诗装备', target: 1, progress: 0, rewardGold: 2000, rewardExp: 1000, rewardActivity: 15, completed: false, claimed: false },
  { id: 'w5', type: 'weekly', desc: '消耗5000金币', target: 5000, progress: 0, rewardGold: 1000, rewardExp: 500, rewardActivity: 15, completed: false, claimed: false },
];

const INITIAL_ACHIEVEMENTS: Task[] = [
  // 第一阶段：新手成就（默认解锁）
  { id: 'a1', type: 'achievement', desc: '首次获得胜利', target: 1, progress: 0, rewardGold: 1000, rewardExp: 500, rewardEquipmentRarity: '优秀', completed: false, claimed: false, unlocked: true, stage: 1 },
  { id: 'a2', type: 'achievement', desc: '累计获得10000金币', target: 10000, progress: 0, rewardGold: 2000, rewardExp: 1000, rewardEquipmentRarity: '精炼', completed: false, claimed: false, unlocked: true, stage: 1 },
  { id: 'a3', type: 'achievement', desc: '战机达到10级', target: 10, progress: 1, rewardGold: 5000, rewardExp: 2000, rewardEquipmentRarity: '史诗', completed: false, claimed: false, unlocked: true, stage: 1 },
  { id: 'a4', type: 'achievement', desc: '击败10个BOSS', target: 10, progress: 0, rewardGold: 8000, rewardExp: 4000, rewardEquipmentRarity: '史诗', completed: false, claimed: false, unlocked: true, stage: 1 },
  { id: 'a5', type: 'achievement', desc: '累计登录7天', target: 7, progress: 0, rewardGold: 3000, rewardExp: 1500, rewardEquipmentRarity: '精炼', completed: false, claimed: false, unlocked: true, stage: 1 },
  
  // 第二阶段：进阶成就（需要完成第一阶段任意一个成就）
  { id: 'a6', type: 'achievement', desc: '累计获得50000金币', target: 50000, progress: 0, rewardGold: 5000, rewardExp: 2500, rewardEquipmentRarity: '史诗', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a2', stage: 2 },
  { id: 'a7', type: 'achievement', desc: '累计获得100000金币', target: 100000, progress: 0, rewardGold: 10000, rewardExp: 5000, rewardEquipmentRarity: '传说', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a6', stage: 2 },
  { id: 'a8', type: 'achievement', desc: '战机达到20级', target: 20, progress: 1, rewardGold: 8000, rewardExp: 4000, rewardEquipmentRarity: '史诗', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a3', stage: 2 },
  { id: 'a9', type: 'achievement', desc: '战机达到30级', target: 30, progress: 1, rewardGold: 15000, rewardExp: 7500, rewardEquipmentRarity: '传说', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a8', stage: 2 },
  { id: 'a10', type: 'achievement', desc: '击败50个BOSS', target: 50, progress: 0, rewardGold: 15000, rewardExp: 7500, rewardEquipmentRarity: '传说', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a4', stage: 2 },
  { id: 'a11', type: 'achievement', desc: '击败100个BOSS', target: 100, progress: 0, rewardGold: 30000, rewardExp: 15000, rewardEquipmentRarity: '神话', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a10', stage: 2 },
  { id: 'a12', type: 'achievement', desc: '累计登录30天', target: 30, progress: 0, rewardGold: 10000, rewardExp: 5000, rewardEquipmentRarity: '传说', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a5', stage: 2 },
  
  // 第三阶段：高级成就（需要完成第二阶段任意一个成就）
  { id: 'a13', type: 'achievement', desc: '获得10件史诗装备', target: 10, progress: 0, rewardGold: 20000, rewardExp: 10000, rewardEquipmentRarity: '传说', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a6', stage: 3 },
  { id: 'a14', type: 'achievement', desc: '获得5件传说装备', target: 5, progress: 0, rewardGold: 50000, rewardExp: 25000, rewardEquipmentRarity: '神话', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a13', stage: 3 },
  { id: 'a15', type: 'achievement', desc: '获得1件神话装备', target: 1, progress: 0, rewardGold: 100000, rewardExp: 50000, rewardEquipmentRarity: '神话', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a14', stage: 3 },
  { id: 'a16', type: 'achievement', desc: '累计击败1000个敌人', target: 1000, progress: 0, rewardGold: 15000, rewardExp: 7500, rewardEquipmentRarity: '史诗', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a6', stage: 3 },
  { id: 'a17', type: 'achievement', desc: '累计击败10000个敌人', target: 10000, progress: 0, rewardGold: 50000, rewardExp: 25000, rewardEquipmentRarity: '传说', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a16', stage: 3 },
  { id: 'a18', type: 'achievement', desc: '累计击败100000个敌人', target: 100000, progress: 0, rewardGold: 200000, rewardExp: 100000, rewardEquipmentRarity: '神话', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a17', stage: 3 },
  { id: 'a19', type: 'achievement', desc: '累计进行100次游戏', target: 100, progress: 0, rewardGold: 30000, rewardExp: 15000, rewardEquipmentRarity: '传说', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a6', stage: 3 },
  { id: 'a20', type: 'achievement', desc: '累计进行500次游戏', target: 500, progress: 0, rewardGold: 100000, rewardExp: 50000, rewardEquipmentRarity: '神话', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a19', stage: 3 },
  { id: 'a21', type: 'achievement', desc: '累计消耗100000金币', target: 100000, progress: 0, rewardGold: 50000, rewardExp: 25000, rewardEquipmentRarity: '传说', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a7', stage: 3 },
  { id: 'a22', type: 'achievement', desc: '累计消耗500000金币', target: 500000, progress: 0, rewardGold: 200000, rewardExp: 100000, rewardEquipmentRarity: '神话', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a21', stage: 3 },
  { id: 'a23', type: 'achievement', desc: '到达第10波', target: 10, progress: 0, rewardGold: 20000, rewardExp: 10000, rewardEquipmentRarity: '传说', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a1', stage: 3 },
  { id: 'a24', type: 'achievement', desc: '到达第50波', target: 50, progress: 0, rewardGold: 100000, rewardExp: 50000, rewardEquipmentRarity: '神话', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a23', stage: 3 },
  { id: 'a25', type: 'achievement', desc: '到达第100波', target: 100, progress: 0, rewardGold: 500000, rewardExp: 250000, rewardEquipmentRarity: '神话', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a24', stage: 3 },
  
  // 第四阶段：终极成就（需要完成第三阶段任意一个成就）
  { id: 'a26', type: 'achievement', desc: '解锁所有机型', target: 5, progress: 3, rewardGold: 200000, rewardExp: 100000, rewardEquipmentRarity: '神话', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a15', stage: 4 },
  { id: 'a27', type: 'achievement', desc: '累计获得1000000金币', target: 1000000, progress: 0, rewardGold: 500000, rewardExp: 250000, rewardEquipmentRarity: '神话', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a7', stage: 4 },
  { id: 'a28', type: 'achievement', desc: '累计击败1000个BOSS', target: 1000, progress: 0, rewardGold: 500000, rewardExp: 250000, rewardEquipmentRarity: '神话', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a11', stage: 4 },
  { id: 'a29', type: 'achievement', desc: '累计登录100天', target: 100, progress: 0, rewardGold: 300000, rewardExp: 150000, rewardEquipmentRarity: '神话', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a12', stage: 4 },
  { id: 'a30', type: 'achievement', desc: '获得10件神话装备', target: 10, progress: 0, rewardGold: 1000000, rewardExp: 500000, rewardEquipmentRarity: '神话', completed: false, claimed: false, unlocked: false, requiredAchievementId: 'a15', stage: 4 },
];

const INITIAL_DAILY_CHESTS: ActivityChest[] = [
  { id: 'dc1', requiredActivity: 40, claimed: false },
  { id: 'dc2', requiredActivity: 80, claimed: false },
  { id: 'dc3', requiredActivity: 100, claimed: false },
];

const INITIAL_WEEKLY_CHESTS: ActivityChest[] = [
  { id: 'wc1', requiredActivity: 40, claimed: false },
  { id: 'wc2', requiredActivity: 80, claimed: false },
  { id: 'wc3', requiredActivity: 100, claimed: false },
];

import { GameStorage } from '@/lib/game/storage';

const INITIAL_STATE: GameState = {
  status: 'hangar',
  stageProgress: 0,
  player: {
    shipClass: 'Phantom',
    stats: INITIAL_STATS.Phantom,
    level: 1,
    xp: 0,
    score: 0,
    combo: 0,
    gold: 0,
    techPoints: 0,
    stamina: 100,
    lastStaminaUpdate: 0, // 将在客户端初始化时更新
    synthesisStones: 0,
    activeBuffs: [],
    ships: {
      Phantom: { shipClass: 'Phantom', level: 1, upgrades: { attack: 0, hp: 0, speed: 0, defense: 0 } },
      Colossus: { shipClass: 'Colossus', level: 1, upgrades: { attack: 0, hp: 0, speed: 0, defense: 0 } },
      Nexus: { shipClass: 'Nexus', level: 1, upgrades: { attack: 0, hp: 0, speed: 0, defense: 0 } },
      Titan: { shipClass: 'Titan', level: 1, upgrades: { attack: 0, hp: 0, speed: 0, defense: 0 } },
      Striker: { shipClass: 'Striker', level: 1, upgrades: { attack: 0, hp: 0, speed: 0, defense: 0 } },
      Scholar: { shipClass: 'Scholar', level: 1, upgrades: { attack: 0, hp: 0, speed: 0, defense: 0 } },
    },
  },
  unlockedShips: ['Phantom', 'Colossus', 'Nexus'], // 默认解锁前三个机型
  inventory: [],
  equipped: {
    '主炮': null,
    '副武器': null,
    '引擎': null,
    '装甲': null,
    '核心': null,
  },
  shop: {
    items: [],
    refreshCount: 0,
    itemsByCategory: undefined,
    materials: undefined,
    roulette: {
      items: [],
      drawCount: 0,
    }
  },
  tasks: {
    dailyActivity: 0,
    weeklyActivity: 0,
    dailyTasks: INITIAL_DAILY_TASKS,
    weeklyTasks: INITIAL_WEEKLY_TASKS,
    achievements: INITIAL_ACHIEVEMENTS,
    dailyChests: INITIAL_DAILY_CHESTS,
    weeklyChests: INITIAL_WEEKLY_CHESTS,
    lastLoginDate: '', // 将在客户端初始化时更新
    signIn: {
      daily: { lastSignInDate: '', consecutiveDays: 0 },
      weekly: { lastSignInWeek: '', consecutiveWeeks: 0 },
      monthly: { lastSignInMonth: '', consecutiveMonths: 0 }
    }
  }
};

export default function Home() {
  // 使用固定的初始状态，避免 hydration 错误
  const [gameState, setGameState] = useState<GameState>(INITIAL_STATE);
  const [gameId, setGameId] = useState(0);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [showDailyGift, setShowDailyGift] = useState(false);
  const [dailyGiftReward, setDailyGiftReward] = useState<{ type: string, amount?: number, rarity?: string, name?: string } | null>(null);

  // 客户端挂载后加载保存的游戏
  useEffect(() => {
    // 初始化时间相关的值
    const now = Date.now();
    const today = new Date().toISOString().split('T')[0];
    
    // 加载保存的游戏
    const saved = GameStorage.load();
    if (saved) {
      // 如果保存的状态是游戏中，重置为机库状态（避免 hydration 问题）
      const loadedState = saved.status === 'playing' || saved.status === 'gameover' || saved.status === 'victory'
        ? { ...saved, status: 'hangar' as const }
        : saved;
      
      // 更新时间相关的值
      if (!loadedState.player.lastStaminaUpdate) {
        loadedState.player.lastStaminaUpdate = now;
      }
      if (!loadedState.tasks.lastLoginDate) {
        loadedState.tasks.lastLoginDate = today;
      }
      
      // 确保 unlockedShips 存在
      if (!loadedState.unlockedShips) {
        loadedState.unlockedShips = ['Phantom', 'Colossus', 'Nexus'];
      }
      
      // 确保所有机型数据存在（包括 Titan、Striker 和 Scholar）
      if (!loadedState.player.ships.Titan) {
        loadedState.player.ships.Titan = { shipClass: 'Titan', level: 1, upgrades: { attack: 0, hp: 0, speed: 0, defense: 0 } };
      }
      if (!loadedState.player.ships.Striker) {
        loadedState.player.ships.Striker = { shipClass: 'Striker', level: 1, upgrades: { attack: 0, hp: 0, speed: 0, defense: 0 } };
      }
      if (!loadedState.player.ships.Scholar) {
        loadedState.player.ships.Scholar = { shipClass: 'Scholar', level: 1, upgrades: { attack: 0, hp: 0, speed: 0, defense: 0 } };
      }
      
      // 合并新成就：如果保存的成就列表不完整，添加新成就
      if (!loadedState.tasks.achievements || loadedState.tasks.achievements.length < INITIAL_ACHIEVEMENTS.length) {
        const existingIds = new Set(loadedState.tasks.achievements?.map(a => a.id) || []);
        const newAchievements = INITIAL_ACHIEVEMENTS.filter(a => !existingIds.has(a.id));
        loadedState.tasks.achievements = [...(loadedState.tasks.achievements || []), ...newAchievements];
      }
      
      // 确保所有成就都有 stage 和 unlocked 属性
      loadedState.tasks.achievements = loadedState.tasks.achievements.map(achievement => {
        // 如果成就没有 stage 属性，从 INITIAL_ACHIEVEMENTS 中查找
        if (!achievement.stage) {
          const initialAchievement = INITIAL_ACHIEVEMENTS.find(a => a.id === achievement.id);
          if (initialAchievement) {
            achievement = { ...achievement, stage: initialAchievement.stage, unlocked: initialAchievement.unlocked };
          }
        }
        
        // 检查并解锁成就：如果前置成就已完成，则解锁
        if (achievement.unlocked === false && achievement.requiredAchievementId) {
          const requiredAchievement = loadedState.tasks.achievements.find(a => a.id === achievement.requiredAchievementId);
          if (requiredAchievement && requiredAchievement.claimed) {
            return { ...achievement, unlocked: true };
          }
        }
        
        return achievement;
      });
      
      setGameState(loadedState);
    } else {
      // 如果没有保存的游戏，初始化时间值
      setGameState(prev => ({
        ...prev,
        player: {
          ...prev.player,
          lastStaminaUpdate: now,
        },
        tasks: {
          ...prev.tasks,
          lastLoginDate: today,
        },
        unlockedShips: prev.unlockedShips || ['Phantom', 'Colossus', 'Nexus'],
      }));
    }
  }, []);

  useEffect(() => {
    // Trigger login task on mount
    const timer = setTimeout(() => {
      setGameState(prev => {
        const today = new Date().toISOString().split('T')[0];
        if (prev.tasks.lastLoginDate !== today) {
          // 只有今天还没有登录过，才更新登录任务
          let newState = { ...prev, tasks: { ...prev.tasks, lastLoginDate: today } };
          newState = updateTasks(newState, 'login');
          GameStorage.autoSave(newState);
          // 在状态更新后显示每日礼物
          setTimeout(() => setShowDailyGift(true), 0);
          return newState;
        }
        // 如果今天已经登录过，不再次更新任务进度
        return prev;
      });
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setGameState(prev => {
        const now = Date.now();
        const diffMinutes = Math.floor((now - prev.player.lastStaminaUpdate) / 60000);
        if (diffMinutes > 0 && prev.player.stamina < 100) {
          const newStamina = Math.min(100, prev.player.stamina + diffMinutes * 2);
          return {
            ...prev,
            player: {
              ...prev.player,
              stamina: newStamina,
              lastStaminaUpdate: prev.player.lastStaminaUpdate + diffMinutes * 60000
            }
          };
        } else if (prev.player.stamina >= 100 && now - prev.player.lastStaminaUpdate > 60000) {
          return {
            ...prev,
            player: {
              ...prev.player,
              lastStaminaUpdate: now
            }
          };
        }
        return prev;
      });
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleStart = (shipClass: ShipClass) => {
    if (gameState.player.stamina < 5) {
      setAlertMessage("体力不足！每次进入新游戏需要 5 点体力。");
      return;
    }
    setGameId(id => id + 1);
    
    // 抽取奇遇效果
    const encounter = getRandomEncounter();
    
    setGameState((prev) => {
      const newState: GameState = {
        ...prev,
        status: 'playing' as const,
        player: {
          ...prev.player,
          shipClass,
          stamina: prev.player.stamina - 5,
          stats: INITIAL_STATS[shipClass],
          score: 0,
          combo: 0,
        },
        stageProgress: 0,
        currentEncounter: encounter,
      };
      GameStorage.autoSave(newState);
      return newState;
    });
    
    // 显示奇遇效果弹窗
    setTimeout(() => {
      const typeColor = encounter.type === 'positive' ? 'text-green-400' : encounter.type === 'negative' ? 'text-red-400' : 'text-blue-400';
      const typeText = encounter.type === 'positive' ? '正面' : encounter.type === 'negative' ? '负面' : '中性';
      setAlertMessage(`🎲 本局奇遇：${encounter.name} (${typeText})\n${encounter.description}`);
    }, 100);
  };

  const handleGameOver = (newState: GameState, stats: { 
    enemiesDefeated: number; 
    elitesDefeated: number;
    bossesDefeated: number;
    wave: number;
    skills: Array<{ id: string; level: number }>;
    encounter?: EncounterEffect;
  }) => {
    let state: GameState = { 
      ...newState, 
      status: 'gameover',
      lastSessionStats: {
        wave: stats.wave,
        enemiesDefeated: stats.enemiesDefeated,
        elitesDefeated: stats.elitesDefeated,
        bossesDefeated: stats.bossesDefeated,
        skills: stats.skills,
        encounter: stats.encounter,
      },
    };
    state = updateTasks(state, 'play_game');
    state = updateTasks(state, 'defeat_enemy', stats.enemiesDefeated);
    state = updateTasks(state, 'defeat_boss', stats.bossesDefeated);
    state = updateTasks(state, 'reach_wave', stats.wave);
    GameStorage.saveImmediate(state);
    setGameState(state);
  };

  const handleVictory = (newState: GameState, stats: { 
    enemiesDefeated: number; 
    elitesDefeated: number;
    bossesDefeated: number;
    wave: number;
    skills: Array<{ id: string; level: number }>;
    encounter?: EncounterEffect;
  }) => {
    let state: GameState = { 
      ...newState, 
      status: 'victory',
      lastSessionStats: {
        wave: stats.wave,
        enemiesDefeated: stats.enemiesDefeated,
        elitesDefeated: stats.elitesDefeated,
        bossesDefeated: stats.bossesDefeated,
        skills: stats.skills,
        encounter: stats.encounter,
      },
    };
    state = updateTasks(state, 'play_game');
    state = updateTasks(state, 'defeat_enemy', stats.enemiesDefeated);
    state = updateTasks(state, 'defeat_boss', stats.bossesDefeated);
    state = updateTasks(state, 'victory');
    state = updateTasks(state, 'reach_wave', stats.wave);
    GameStorage.saveImmediate(state);
    setGameState(state);
  };

  const handleReturnToMenu = (newState: GameState) => {
    const state: GameState = { ...newState, status: 'hangar' as const };
    GameStorage.saveImmediate(state);
    setGameState(state);
  };

  const handleRestart = (newState: GameState) => {
    if (newState.player.stamina < 5) {
      setAlertMessage("体力不足！每次进入新游戏需要 5 点体力。");
      return;
    }
    setGameId(id => id + 1);
    const state: GameState = {
      ...newState,
      status: 'playing' as const,
      player: {
        ...newState.player,
        stamina: newState.player.stamina - 5,
        stats: INITIAL_STATS[newState.player.shipClass],
        score: 0,
        combo: 0,
      },
      stageProgress: 0,
    };
    GameStorage.saveImmediate(state);
    setGameState(state);
  };

  const returnToHangar = () => {
    setGameState((prev) => ({ ...prev, status: 'hangar' }));
  };

  return (
    <main className="min-h-screen bg-black text-white font-sans overflow-hidden relative">
      <AnimatePresence mode="wait">
        {gameState.status === 'hangar' && (
          <motion.div
            key="hangar"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0"
          >
            <Hangar gameState={gameState} setGameState={setGameState} onStart={handleStart} />
          </motion.div>
        )}

        {gameState.status === 'playing' && (
          <motion.div
            key="game"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0"
          >
            <Game
              key={`game-${gameId}`}
              initialState={gameState}
              onGameOver={handleGameOver}
              onVictory={handleVictory}
              onReturnToMenu={handleReturnToMenu}
              onRestart={handleRestart}
              onTaskUpdate={(event, value) => {
                setGameState(prev => updateTasks(prev, event, value || 1));
              }}
            />
          </motion.div>
        )}

        {gameState.status === 'gameover' && (
          <motion.div
            key="gameover"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 backdrop-blur-sm z-50 overflow-y-auto p-8"
          >
            <div className="max-w-2xl w-full">
              <h1 className="text-6xl font-black text-red-600 tracking-widest uppercase mb-4 text-center">任务失败</h1>
              <p className="text-xl text-gray-400 font-mono mb-8 text-center">得分: {gameState.player.score}</p>
              
              {/* 统计信息 */}
              {gameState.lastSessionStats && (
                <div className="bg-gray-900/80 border border-gray-700 rounded-2xl p-6 mb-6">
                  <h2 className="text-2xl font-bold text-white mb-4 text-center">本局统计</h2>
                  
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                      <div className="text-gray-400 text-sm mb-1">到达波数</div>
                      <div className="text-3xl font-bold text-white">{gameState.lastSessionStats.wave}</div>
                    </div>
                    <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                      <div className="text-gray-400 text-sm mb-1">击杀小怪</div>
                      <div className="text-3xl font-bold text-green-400">
                        {Math.max(0, gameState.lastSessionStats.enemiesDefeated - gameState.lastSessionStats.elitesDefeated - gameState.lastSessionStats.bossesDefeated)}
                      </div>
                    </div>
                    <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                      <div className="text-gray-400 text-sm mb-1">击杀精英</div>
                      <div className="text-3xl font-bold text-blue-400">{gameState.lastSessionStats.elitesDefeated}</div>
                    </div>
                    <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                      <div className="text-gray-400 text-sm mb-1">击杀Boss</div>
                      <div className="text-3xl font-bold text-purple-400">{gameState.lastSessionStats.bossesDefeated}</div>
                    </div>
                  </div>

                  {/* 获得的技能 */}
                  {gameState.lastSessionStats.skills && gameState.lastSessionStats.skills.length > 0 && (
                    <div className="mb-6">
                      <h3 className="text-lg font-bold text-white mb-3">获得的技能</h3>
                      <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                        {gameState.lastSessionStats.skills.map((skill) => {
                          const skillInfo = ALL_SKILLS.find(s => s.id === skill.id);
                          return (
                            <div key={skill.id} className="bg-gray-800/50 rounded-lg p-3 border border-gray-700">
                              <div className="flex justify-between items-center">
                                <span className="text-white font-medium">{skillInfo?.title || skill.id}</span>
                                <span className="text-blue-400 font-bold">Lv.{skill.level}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 奇遇效果 */}
                  {gameState.lastSessionStats.encounter && (
                    <div className="bg-purple-900/30 border border-purple-500/50 rounded-xl p-4">
                      <div className="text-purple-300 text-sm mb-1">本局奇遇</div>
                      <div className="text-xl font-bold text-purple-200">{gameState.lastSessionStats.encounter.name}</div>
                      <div className="text-gray-300 text-sm mt-2">{gameState.lastSessionStats.encounter.description}</div>
                    </div>
                  )}
                </div>
              )}

              <button
                onClick={returnToHangar}
                className="w-full px-8 py-4 bg-white text-black font-bold uppercase tracking-widest hover:bg-gray-200 transition-colors rounded-xl"
              >
                返回机库
              </button>
            </div>
          </motion.div>
        )}

        {gameState.status === 'victory' && (
          <motion.div
            key="victory"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 backdrop-blur-sm z-50 overflow-y-auto p-8"
          >
            <div className="max-w-2xl w-full">
              <h1 className="text-6xl font-black text-yellow-400 tracking-widest uppercase mb-4 text-center">任务完成</h1>
              <p className="text-xl text-gray-400 font-mono mb-8 text-center">得分: {gameState.player.score}</p>
              
              {/* 统计信息 */}
              {gameState.lastSessionStats && (
                <div className="bg-gray-900/80 border border-gray-700 rounded-2xl p-6 mb-6">
                  <h2 className="text-2xl font-bold text-white mb-4 text-center">本局统计</h2>
                  
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                      <div className="text-gray-400 text-sm mb-1">到达波数</div>
                      <div className="text-3xl font-bold text-white">{gameState.lastSessionStats.wave}</div>
                    </div>
                    <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                      <div className="text-gray-400 text-sm mb-1">击杀小怪</div>
                      <div className="text-3xl font-bold text-green-400">
                        {Math.max(0, gameState.lastSessionStats.enemiesDefeated - gameState.lastSessionStats.elitesDefeated - gameState.lastSessionStats.bossesDefeated)}
                      </div>
                    </div>
                    <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                      <div className="text-gray-400 text-sm mb-1">击杀精英</div>
                      <div className="text-3xl font-bold text-blue-400">{gameState.lastSessionStats.elitesDefeated}</div>
                    </div>
                    <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                      <div className="text-gray-400 text-sm mb-1">击杀Boss</div>
                      <div className="text-3xl font-bold text-purple-400">{gameState.lastSessionStats.bossesDefeated}</div>
                    </div>
                  </div>

                  {/* 获得的技能 */}
                  {gameState.lastSessionStats.skills && gameState.lastSessionStats.skills.length > 0 && (
                    <div className="mb-6">
                      <h3 className="text-lg font-bold text-white mb-3">获得的技能</h3>
                      <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                        {gameState.lastSessionStats.skills.map((skill) => {
                          const skillInfo = ALL_SKILLS.find(s => s.id === skill.id);
                          return (
                            <div key={skill.id} className="bg-gray-800/50 rounded-lg p-3 border border-gray-700">
                              <div className="flex justify-between items-center">
                                <span className="text-white font-medium">{skillInfo?.title || skill.id}</span>
                                <span className="text-blue-400 font-bold">Lv.{skill.level}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 奇遇效果 */}
                  {gameState.lastSessionStats.encounter && (
                    <div className="bg-purple-900/30 border border-purple-500/50 rounded-xl p-4">
                      <div className="text-purple-300 text-sm mb-1">本局奇遇</div>
                      <div className="text-xl font-bold text-purple-200">{gameState.lastSessionStats.encounter.name}</div>
                      <div className="text-gray-300 text-sm mt-2">{gameState.lastSessionStats.encounter.description}</div>
                    </div>
                  )}
                </div>
              )}

              <button
                onClick={returnToHangar}
                className="w-full px-8 py-4 bg-white text-black font-bold uppercase tracking-widest hover:bg-gray-200 transition-colors rounded-xl"
              >
                返回机库
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {alertMessage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100]"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-900 border border-gray-700 p-6 rounded-2xl w-full max-w-sm flex flex-col items-center shadow-2xl"
            >
              <h3 className="text-xl font-bold text-white mb-6 text-center">
                {alertMessage}
              </h3>
              <button
                onClick={() => setAlertMessage(null)}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-colors"
              >
                确定
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
