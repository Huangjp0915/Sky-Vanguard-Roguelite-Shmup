'use client';

import React, { useState, useEffect, useRef } from 'react';
import { GameState, ShipClass, Equipment, EquipmentSlot, EquippableSlot, Rarity, ShopItem, ShipData, ShipStats, RouletteItem } from '@/lib/game/types';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Shield, Zap, Crosshair, Settings, ChevronRight, ChevronLeft, ShoppingCart, Wrench, Swords, ArrowUpCircle, PackageOpen, RefreshCw, Gift, CheckCircle, Target, Coins, Star } from 'lucide-react';

import { updateTasks } from '@/lib/game/taskUtils';
import { RARITY_COLORS, RARITY_MULTIPLIERS, createSynthesisStone, generateEquipment, generateChestEquipment, ALL_MATERIALS, generateShopItemsByCategory, generateEquipmentBySlot } from '@/lib/game/itemUtils';
import { GameStorage } from '@/lib/game/storage';

interface HangarProps {
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  onStart: (shipClass: ShipClass) => void;
}

const SHIPS = [
  {
    id: 'Phantom' as ShipClass,
    name: '幻影',
    role: '敏捷 / 爆发',
    desc: '极快的速度，高暴击率。技能：虚空冲刺（无敌冲刺+范围伤害）。',
    color: 'from-purple-600 to-fuchsia-600',
    baseStats: { attack: 80, speed: 100, defense: 40, fireRate: 90, critRate: 80 },
    price: 0, // 免费
    unlocked: true
  },
  {
    id: 'Colossus' as ShipClass,
    name: '巨像',
    role: '重装 / 坦克',
    desc: '高生命值，穿透攻击。技能：过载护盾（吸收子弹转化为激光）。',
    color: 'from-red-600 to-orange-600',
    baseStats: { attack: 100, speed: 40, defense: 100, fireRate: 50, critRate: 30 },
    price: 0, // 免费
    unlocked: true
  },
  {
    id: 'Nexus' as ShipClass,
    name: '枢纽',
    role: '科技 / 控制',
    desc: '自动炮塔，连锁伤害。技能：纳米风暴（追踪无人机群）。',
    color: 'from-blue-600 to-cyan-600',
    baseStats: { attack: 60, speed: 70, defense: 60, fireRate: 70, critRate: 50 },
    price: 0, // 免费
    unlocked: true
  },
  {
    id: 'Titan' as ShipClass,
    name: '泰坦',
    role: '毁灭 / 终极',
    desc: '超强属性，超高能量。技能：毁灭打击（直接击杀屏幕内所有敌人）。',
    color: 'from-yellow-600 to-orange-600',
    baseStats: { attack: 120, speed: 60, defense: 80, fireRate: 70, critRate: 60 },
    price: 10000, // 需要购买
    unlocked: false
  },
  {
    id: 'Striker' as ShipClass,
    name: '突击者',
    role: '火力 / 压制',
    desc: '强大的火力输出，每次攻击发射额外两个子弹。无主动技能，专注于持续输出。',
    color: 'from-green-600 to-emerald-600',
    baseStats: { attack: 115, speed: 65, defense: 75, fireRate: 75, critRate: 70 },
    price: 0, // 不需要购买
    loginDays: 7, // 需要累计登录7天
    unlocked: false
  },
  {
    id: 'Scholar' as ShipClass,
    name: '学者',
    role: '成长 / 学习',
    desc: '平衡的属性，经验值获取翻倍。无主动技能，专注于快速成长。',
    color: 'from-indigo-600 to-violet-600',
    baseStats: { attack: 90, speed: 70, defense: 70, fireRate: 80, critRate: 60 },
    price: 5000, // 需要购买
    unlocked: false
  }
];



type Tab = 'shop' | 'equipment' | 'stage' | 'upgrade' | 'tasks';

export default function Hangar({ gameState, setGameState, onStart }: HangarProps) {
  const [activeTab, setActiveTab] = useState<Tab>('stage');
  const [selectedShipIndex, setSelectedShipIndex] = useState(0);
  const [shopInitialized, setShopInitialized] = useState(false);
  const initializationAttemptedRef = useRef(false);
  
  // Roulette state
  const [isSpinning, setIsSpinning] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // Sell state
  const [isSelling, setIsSelling] = useState(false);
  const [selectedForSell, setSelectedForSell] = useState<string[]>([]);

  // Upgrade state
  const [upgradeTab, setUpgradeTab] = useState<'ship' | 'equipment'>('ship');
  const [selectedEquip1, setSelectedEquip1] = useState<Equipment | null>(null);
  const [selectedEquip2, setSelectedEquip2] = useState<Equipment | null>(null); // 用于装备合成
  const [selectedMaterials, setSelectedMaterials] = useState<Equipment[]>([]); // 用于材料融合（最多5个）
  const [selectedSynthesisStone, setSelectedSynthesisStone] = useState<Equipment | null>(null);
  
  // 购买机型确认弹窗
  const [showPurchaseConfirm, setShowPurchaseConfirm] = useState(false);
  const [purchasingShip, setPurchasingShip] = useState<ShipClass | null>(null);
  const [fusionMode, setFusionMode] = useState<'merge' | 'fuse'>('merge'); // merge=合成装备, fuse=融合材料

  // Task state
  const [taskTab, setTaskTab] = useState<'daily' | 'weekly' | 'achievement'>('daily');
  
  // Sign in state
  const [showSignInModal, setShowSignInModal] = useState(false);
  const [signInTab, setSignInTab] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ type: 'merge', rate: number, cost: number, currentIdx: number } | null>(null);
  const [chestReward, setChestReward] = useState<{ gold: number; xp: number; equipment: Equipment | null } | null>(null);

  const ship = SHIPS[selectedShipIndex];
  const shipData = gameState.player.ships[ship.id];
  
  // 计算累计登录天数（从任务系统中获取）
  const getTotalLoginDays = (): number => {
    const loginTask = gameState.tasks.dailyTasks.find(t => t.desc.includes('累计登录')) || 
                     gameState.tasks.weeklyTasks.find(t => t.desc.includes('累计登录'));
    return loginTask ? loginTask.progress : 0;
  };
  
  // 检查并自动解锁满足登录天数要求的机型
  useEffect(() => {
    const totalLoginDays = getTotalLoginDays();
    const strikerShip = SHIPS.find(s => s.id === 'Striker');
    
    if (strikerShip && (strikerShip as any).loginDays && totalLoginDays >= (strikerShip as any).loginDays) {
      // 如果 Striker 满足登录天数要求但未解锁，则自动解锁
      if (!gameState.unlockedShips?.includes('Striker')) {
        setGameState(prev => ({
          ...prev,
          unlockedShips: [...(prev.unlockedShips || ['Phantom', 'Colossus', 'Nexus']), 'Striker'],
        }));
      }
    }
  }, [gameState.tasks.dailyTasks, gameState.tasks.weeklyTasks, gameState.unlockedShips]);
  
  // 检查并解锁成就
  useEffect(() => {
    setGameState(prev => {
      let newState = { ...prev, tasks: { ...prev.tasks, achievements: [...prev.tasks.achievements] } };
      let hasChanges = false;
      
      // 检查每个成就是否应该解锁
      newState.tasks.achievements = newState.tasks.achievements.map(ach => {
        if (ach.unlocked === false && ach.requiredAchievementId) {
          const requiredAchievement = newState.tasks.achievements.find(a => a.id === ach.requiredAchievementId);
          if (requiredAchievement && requiredAchievement.claimed) {
            hasChanges = true;
            return { ...ach, unlocked: true };
          }
        }
        return ach;
      });
      
      // 更新解锁机型数量成就
      const unlockedCount = newState.unlockedShips?.length || 3;
      newState.tasks.achievements = newState.tasks.achievements.map(ach => {
        if (ach.desc.includes('解锁所有机型') && unlockedCount > ach.progress) {
          hasChanges = true;
          return { ...ach, progress: unlockedCount };
        }
        return ach;
      });
      
      if (hasChanges) {
        GameStorage.autoSave(newState);
      }
      return hasChanges ? newState : prev;
    });
  }, [gameState.tasks.achievements, gameState.unlockedShips]);
  
  // 判断是否解锁：已解锁列表包含 || 免费机型 || 满足登录天数要求
  const isUnlocked = (gameState.unlockedShips?.includes(ship.id)) ?? 
    ((ship.price === 0 && !(ship as any).loginDays) || 
    ((ship as any).loginDays && getTotalLoginDays() >= (ship as any).loginDays));

  const nextShip = () => setSelectedShipIndex((i) => (i + 1) % SHIPS.length);
  const prevShip = () => setSelectedShipIndex((i) => (i - 1 + SHIPS.length) % SHIPS.length);

  const handleUpgradeStat = (stat: keyof ShipData['upgrades']) => {
    const currentLevel = shipData.upgrades[stat];
    const cost = (currentLevel + 1) * 100;
    if (gameState.player.gold < cost) {
      setAlertMessage("金币不足！");
      return;
    }
    // 双重检查，防止金币为负数
    if (gameState.player.gold - cost < 0) {
      setAlertMessage("金币不足！");
      return;
    }
    setGameState(prev => {
      const newGold = prev.player.gold - cost;
      if (newGold < 0) {
        return prev;
      }
      let newState = {
        ...prev,
        player: {
          ...prev.player,
          gold: newGold,
          ships: {
            ...prev.player.ships,
            [ship.id]: {
              ...prev.player.ships[ship.id],
              upgrades: {
                ...prev.player.ships[ship.id].upgrades,
                [stat]: currentLevel + 1
              }
            }
          }
        }
      };
      newState = updateTasks(newState, 'spend_gold', cost);
      newState = updateTasks(newState, 'upgrade_ship');
      
      // Calculate total ship level
      const totalLevel = Object.values(newState.player.ships[ship.id].upgrades).reduce((a, b) => a + b, 0);
      newState = updateTasks(newState, 'ship_level', totalLevel);
      
      // 保存状态
      GameStorage.autoSave(newState);
      return newState;
    });
  };

  // 购买机型
  const handlePurchaseShip = (shipClass: ShipClass) => {
    const shipInfo = SHIPS.find(s => s.id === shipClass);
    if (!shipInfo || !shipInfo.price) return;
    
    if (gameState.player.gold < shipInfo.price) {
      setAlertMessage(`金币不足！需要 ${shipInfo.price} 金币。`);
      return;
    }
    
    setPurchasingShip(shipClass);
    setShowPurchaseConfirm(true);
  };
  
  // 确认购买机型
  const confirmPurchaseShip = () => {
    if (!purchasingShip) return;
    
    const shipInfo = SHIPS.find(s => s.id === purchasingShip);
    if (!shipInfo || !shipInfo.price) return;
    
    if (gameState.player.gold < shipInfo.price) {
      setAlertMessage(`金币不足！需要 ${shipInfo.price} 金币。`);
      setShowPurchaseConfirm(false);
      setPurchasingShip(null);
      return;
    }
    
    setGameState(prev => {
      const newUnlockedShips = [...(prev.unlockedShips || ['Phantom', 'Colossus', 'Nexus']), purchasingShip];
      const newState = {
        ...prev,
        player: {
          ...prev.player,
          gold: prev.player.gold - shipInfo.price,
        },
        unlockedShips: newUnlockedShips,
        tasks: {
          ...prev.tasks,
          achievements: [...prev.tasks.achievements]
        }
      };
      
      // 更新解锁机型数量成就
      const unlockedCount = newUnlockedShips.length;
      newState.tasks.achievements = newState.tasks.achievements.map(ach => {
        if (ach.desc.includes('解锁所有机型') && unlockedCount > ach.progress) {
          return { ...ach, progress: unlockedCount };
        }
        return ach;
      });
      
      // 保存状态
      GameStorage.saveImmediate(newState);
      return newState;
    });
    
    setAlertMessage(`成功解锁 ${shipInfo.name}！`);
    setShowPurchaseConfirm(false);
    setPurchasingShip(null);
  };

  const refreshShop = () => {
    const cost = 100;
    if (gameState.player.gold < cost) {
      setAlertMessage("金币不足！");
      return;
    }
    // 双重检查
    if (gameState.player.gold - cost < 0) {
      setAlertMessage("金币不足！");
      return;
    }
    setGameState(prev => {
      const newGold = prev.player.gold - cost;
      if (newGold < 0) {
        return prev;
      }
      const newCount = prev.shop.refreshCount + 1;
      
      // 刷新按槽位分类的商店物品
      const itemsByCategory = generateShopItemsByCategory();
      const itemsByCategoryShop: Record<EquippableSlot, ShopItem[]> = {} as any;
      
      Object.entries(itemsByCategory).forEach(([slot, equipments]) => {
        itemsByCategoryShop[slot as EquippableSlot] = equipments.map(eq => ({
          id: Math.random().toString(36).substr(2, 9),
          type: 'equipment' as const,
          equipment: eq,
          slot: eq.slot,
          price: Math.floor(RARITY_MULTIPLIERS[eq.rarity] * 100),
          purchased: false
        }));
      });

      // 刷新材料商店（随机选择10种材料中的一部分，每次刷新随机）
      const shuffledMaterials = [...ALL_MATERIALS].sort(() => Math.random() - 0.5);
      // 每次刷新随机显示5-10种材料
      const materialCount = 5 + Math.floor(Math.random() * 6); // 5-10种
      const refreshedMaterials = shuffledMaterials.slice(0, materialCount).map(mat => ({
        id: mat.id,
        type: 'material' as const,
        material: mat,
        price: 500 + Math.floor(Math.random() * 500), // 500-1000金币
        purchased: false // 刷新时重置购买状态
      }));

      let newState: GameState = {
        ...prev,
        player: { ...prev.player, gold: newGold },
        shop: {
          ...prev.shop,
          itemsByCategory: itemsByCategoryShop,
          materials: refreshedMaterials,
          refreshCount: newCount
        }
      };
      newState = updateTasks(newState, 'spend_gold', 100);
      // 保存状态
      GameStorage.autoSave(newState);
      return newState;
    });
  };

  const buyShopItem = (item: ShopItem, category?: EquipmentSlot | 'materials') => {
    // 查找物品（从itemsByCategory或materials中）
    let currentItem: ShopItem | undefined;
    if (category === 'materials') {
      currentItem = gameState.shop.materials?.find(i => i.id === item.id);
    } else if (category && category !== '材料' && gameState.shop.itemsByCategory?.[category as EquippableSlot]) {
      currentItem = gameState.shop.itemsByCategory[category as EquippableSlot].find(i => i.id === item.id);
    } else {
      currentItem = gameState.shop.items.find(i => i.id === item.id);
    }
    
    if (!currentItem || currentItem.purchased) return;
    if (gameState.player.gold < currentItem.price) {
      setAlertMessage("金币不足！");
      return;
    }
    // 双重检查
    if (gameState.player.gold - currentItem.price < 0) {
      setAlertMessage("金币不足！");
      return;
    }
    setGameState(prev => {
      const newGold = prev.player.gold - currentItem.price;
      if (newGold < 0) {
        return prev;
      }
      let newState = { ...prev };
      
      // 更新购买状态
      if (category === 'materials' && newState.shop.materials) {
        newState.shop.materials = newState.shop.materials.map(i => i.id === item.id ? { ...i, purchased: true } : i);
      } else if (category && category !== '材料' && newState.shop.itemsByCategory?.[category as EquippableSlot]) {
        const equippableCategory = category as EquippableSlot;
        newState.shop.itemsByCategory = {
          ...newState.shop.itemsByCategory,
          [equippableCategory]: newState.shop.itemsByCategory[equippableCategory].map(i => i.id === item.id ? { ...i, purchased: true } : i)
        };
      } else {
        newState.shop.items = newState.shop.items.map(i => i.id === item.id ? { ...i, purchased: true } : i);
      }
      
      newState.player = { ...newState.player, gold: newGold };
      
      // 添加到背包
      if (currentItem.equipment) {
        newState.inventory = [...newState.inventory, currentItem.equipment];
        newState = updateTasks(newState, 'obtain_equipment', 1, currentItem.equipment.rarity);
      } else if (currentItem.material) {
        // 材料作为装备添加到背包（slot为材料）
        // 如果是合成石，使用createSynthesisStone创建
        let materialAsEquipment: Equipment;
        if (currentItem.material.id === 'synthesis_stone' || currentItem.material.name === '合成石') {
          materialAsEquipment = createSynthesisStone();
        } else {
          materialAsEquipment = {
            id: currentItem.material.id + '_' + Date.now(), // 确保唯一ID
            name: currentItem.material.name,
            slot: '材料',
            rarity: '精炼',
            stats: {}
          };
        }
        newState.inventory = [...newState.inventory, materialAsEquipment];
      }
      
      newState = updateTasks(newState, 'spend_gold', currentItem.price);
      newState = updateTasks(newState, 'buy_item', 1);
      // 保存状态
      GameStorage.autoSave(newState);
      return newState;
    });
  };

  const equipItem = (item: Equipment) => {
    // 材料不能被装备
    if (item.slot === '材料') {
      setAlertMessage("材料只能在装备合成界面使用！");
      return;
    }
    
    setGameState(prev => {
      const equippableSlot = item.slot as EquippableSlot;
      const currentEquipped = prev.equipped[equippableSlot];
      const newInventory = prev.inventory.filter(i => i.id !== item.id);
      if (currentEquipped) {
        newInventory.push(currentEquipped);
      }
      let newState = {
        ...prev,
        inventory: newInventory,
        equipped: {
          ...prev.equipped,
          [equippableSlot]: item
        }
      };
      newState = updateTasks(newState, 'equip_item', 1);
      // 保存状态
      GameStorage.autoSave(newState);
      return newState;
    });
  };

  const unequipItem = (slot: EquippableSlot) => {
    setGameState(prev => {
      const item = prev.equipped[slot];
      if (!item) return prev;
      const newState = {
        ...prev,
        inventory: [...prev.inventory, item],
        equipped: {
          ...prev.equipped,
          [slot]: null
        }
      };
      // 保存状态
      GameStorage.autoSave(newState);
      return newState;
    });
  };

  const generateRouletteItems = () => {
    const items: RouletteItem[] = [];
    const guaranteedIndex = Math.floor(Math.random() * 14); // 14 items total
    
    for (let i = 0; i < 14; i++) {
      items.push({
        id: Math.random().toString(36).substr(2, 9),
        equipment: generateEquipment(i === guaranteedIndex),
        drawn: false
      });
    }
    return items;
  };

  const spinRoulette = async () => {
    const drawCost = 100 + (gameState.shop.roulette.drawCount * 100);
    if (gameState.player.gold < drawCost || isSpinning) {
      if (gameState.player.gold < drawCost) {
        setAlertMessage("金币不足！");
      }
      return;
    }
    // 双重检查
    if (gameState.player.gold - drawCost < 0) {
      setAlertMessage("金币不足！");
      return;
    }

    setIsSpinning(true);
    
    // Deduct gold
    setGameState(prev => {
      const newGold = prev.player.gold - drawCost;
      if (newGold < 0) {
        setIsSpinning(false);
        return prev;
      }
      let newState = {
        ...prev,
        player: { ...prev.player, gold: newGold }
      };
      newState = updateTasks(newState, 'spend_gold', drawCost);
      newState = updateTasks(newState, 'spin_roulette');
      return newState;
    });

    const availableIndices = gameState.shop.roulette.items
      .map((item, index) => ({ item, index }))
      .filter(x => !x.item.drawn)
      .map(x => x.index);

    if (availableIndices.length === 0) return;

    const targetIndex = availableIndices[Math.floor(Math.random() * availableIndices.length)];
    
    const targetIdxInAvailable = availableIndices.indexOf(targetIndex);
    const startIdx = activeIndex !== null && availableIndices.includes(activeIndex) ? activeIndex : availableIndices[0];
    const currentIdxInAvailable = availableIndices.indexOf(startIdx);
    
    const totalSteps = availableIndices.length * 4 + targetIdxInAvailable - currentIdxInAvailable;
    
    let currentStep = currentIdxInAvailable;
    let delay = 50;

    for (let i = 0; i <= totalSteps; i++) {
      const displayIdx = availableIndices[currentStep % availableIndices.length];
      setActiveIndex(displayIdx);
      currentStep++;
      
      if (i > totalSteps - 10) {
        delay += 30;
      }
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }

    // Award item
    const wonItem = gameState.shop.roulette.items[targetIndex];
    
    setGameState(prev => {
      const newRouletteItems = [...prev.shop.roulette.items];
      newRouletteItems[targetIndex] = { ...newRouletteItems[targetIndex], drawn: true };
      
      const allDrawn = newRouletteItems.every(item => item.drawn);
      
      let newState = {
        ...prev,
        inventory: [...prev.inventory, wonItem.equipment],
        shop: {
          ...prev.shop,
          roulette: {
            items: allDrawn ? generateRouletteItems() : newRouletteItems,
            drawCount: allDrawn ? 0 : prev.shop.roulette.drawCount + 1
          }
        }
      };
      
      newState = updateTasks(newState, 'obtain_equipment', 1, wonItem.equipment.rarity);
      // 保存状态
      GameStorage.autoSave(newState);
      return newState;
    });

    setIsSpinning(false);
  };

  const hasHighRarityLeft = gameState.shop.roulette?.items.some(item => !item.drawn && ['史诗', '传说', '神话'].includes(item.equipment.rarity));
  const canEarlyRefresh = !hasHighRarityLeft && gameState.shop.roulette?.items.some(item => !item.drawn);

  const forceRefreshRoulette = () => {
    setGameState(prev => ({
      ...prev,
      shop: {
        ...prev.shop,
        roulette: {
          items: generateRouletteItems(),
          drawCount: 0
        }
      }
    }));
    setActiveIndex(null);
  };

  const toggleSellSelection = (id: string) => {
    setSelectedForSell(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const confirmSell = () => {
    let totalGold = 0;
    const itemsToSell = gameState.inventory.filter(i => selectedForSell.includes(i.id));
    itemsToSell.forEach(item => {
      totalGold += Math.floor(RARITY_MULTIPLIERS[item.rarity] * 100 / 2);
    });

    setGameState(prev => {
      const newState = {
        ...prev,
        player: { ...prev.player, gold: prev.player.gold + totalGold },
        inventory: prev.inventory.filter(i => !selectedForSell.includes(i.id))
      };
      // 保存状态
      GameStorage.autoSave(newState);
      return newState;
    });
    setIsSelling(false);
    setSelectedForSell([]);
  };

  const selectEquipForUpgrade = (equip: Equipment) => {
    // 合成石选择逻辑
    if (equip.name === '合成石' && equip.slot === '材料') {
      if (selectedSynthesisStone?.id === equip.id) {
        setSelectedSynthesisStone(null);
      } else {
        setSelectedSynthesisStone(equip);
      }
      return;
    }

    // 如果选择的是材料（非合成石）
    if (equip.slot === '材料' && equip.name !== '合成石') {
      const materialIndex = selectedMaterials.findIndex(m => m.id === equip.id);
      if (materialIndex >= 0) {
        // 取消选择
        setSelectedMaterials(prev => prev.filter((_, i) => i !== materialIndex));
        setFusionMode('fuse');
      } else if (selectedMaterials.length < 5) {
        // 添加到材料列表
        setSelectedMaterials(prev => [...prev, equip]);
        setFusionMode('fuse');
      }
      return;
    }

    // 装备选择逻辑
    if (selectedEquip1?.id === equip.id) {
      setSelectedEquip1(null);
      setSelectedEquip2(null);
      setSelectedMaterials([]);
      setFusionMode('merge');
    } else if (selectedEquip2?.id === equip.id) {
      setSelectedEquip2(null);
      setFusionMode('merge');
    } else if (!selectedEquip1) {
      setSelectedEquip1(equip);
      setSelectedEquip2(null);
      setSelectedMaterials([]);
      setFusionMode('merge');
    } else if (!selectedEquip2 && fusionMode === 'merge') {
      // 装备合成模式
      if (selectedEquip1.slot === equip.slot && selectedEquip1.rarity === equip.rarity && selectedEquip1.rarity !== '神话') {
        setSelectedEquip2(equip);
        setSelectedMaterials([]);
      }
    }
  };

  const mergeEquipment = () => {
    // 材料融合模式
    if (fusionMode === 'fuse' && selectedEquip1 && selectedMaterials.length > 0) {
      executeFusion();
      return;
    }

    // 装备合成模式
    if (!selectedEquip1 || !selectedEquip2) return;
    
    const rarities: Rarity[] = ['普通', '优秀', '精炼', '史诗', '传说', '神话'];
    const currentIdx = rarities.indexOf(selectedEquip1.rarity);
    if (currentIdx === -1 || currentIdx === rarities.length - 1) return;

    const rates = [100, 90, 70, 50, 30];
    const costs = [100, 200, 400, 800, 1600];
    const cost = costs[currentIdx];
    let rate = rates[currentIdx];
    if (selectedSynthesisStone) rate += 15;

    if (currentIdx >= 3) { // 史诗到传说，传说到神话
      setConfirmAction({ type: 'merge', rate: Math.min(100, rate), cost, currentIdx });
      return;
    }

    executeMerge(rate, cost, currentIdx);
  };

  const executeFusion = () => {
    if (!selectedEquip1 || selectedMaterials.length === 0) return;
    
    // 融合成功率：第1个100%，第2个70%，第3个30%，第4个10%，第5个1%
    const fusionRates = [100, 70, 30, 10, 1];
    const baseCost = 200;
    let totalCost = baseCost * selectedMaterials.length;
    
    // 合成石增加成功率
    let synthesisBonus = selectedSynthesisStone ? 10 : 0;
    
    // 先检查金币
    if (gameState.player.gold < totalCost) {
      setAlertMessage("金币不足！");
      return;
    }
    
    if (gameState.player.gold - totalCost < 0) {
      setAlertMessage("金币不足！");
      return;
    }
    
    // 先计算融合结果
    const fusedMaterials: any[] = [];
    selectedMaterials.forEach((material, index) => {
      const successRate = Math.min(100, fusionRates[index] + synthesisBonus);
      const isSuccess = Math.random() * 100 <= successRate;
      
      if (isSuccess) {
        // 找到材料对应的Material对象
        const mat = ALL_MATERIALS.find(m => m.id === material.id || m.name === material.name);
        if (mat) {
          fusedMaterials.push(mat);
        }
      }
    });
    
    // 保存融合结果，用于在外部显示
    const fusionResult = {
      successCount: fusedMaterials.length,
      totalCount: selectedMaterials.length
    };
    
    setGameState(prev => {
      const newGold = prev.player.gold - totalCost;
      let newState = { ...prev };
      newState.player.gold = newGold;
      
      // 找到要融合的装备
      const equipIndex = newState.inventory.findIndex(e => e.id === selectedEquip1.id);
      if (equipIndex === -1) return prev;
      
      const equip = { ...newState.inventory[equipIndex] };
      
      // 更新装备，添加融合的材料
      equip.materials = [...(equip.materials || []), ...fusedMaterials];
      newState.inventory[equipIndex] = equip;
      
      // 移除已使用的材料
      const materialIds = selectedMaterials.map(m => m.id);
      newState.inventory = newState.inventory.filter(i => !materialIds.includes(i.id));
      
      // 如果使用了合成石，也移除
      if (selectedSynthesisStone) {
        newState.inventory = newState.inventory.filter(i => i.id !== selectedSynthesisStone.id);
      }
      
      newState = updateTasks(newState, 'spend_gold', totalCost);
      newState = updateTasks(newState, 'merge_equipment', 1);
      
      // 保存状态
      GameStorage.autoSave(newState);
      return newState;
    });
    
    // 在状态更新外部显示提示信息和重置选择
    setAlertMessage(`融合完成！成功融合 ${fusionResult.successCount}/${fusionResult.totalCount} 个材料`);
    
    // 重置选择
    setSelectedEquip1(null);
    setSelectedMaterials([]);
    setSelectedSynthesisStone(null);
    setFusionMode('merge');
  };

  const executeMerge = (rate: number, cost: number, currentIdx: number) => {
    if (gameState.player.gold < cost) {
      setAlertMessage("金币不足！");
      return;
    }
    // 双重检查
    if (gameState.player.gold - cost < 0) {
      setAlertMessage("金币不足！");
      return;
    }
    const isSuccess = Math.random() * 100 <= rate;
    const rarities: Rarity[] = ['普通', '优秀', '精炼', '史诗', '传说', '神话'];

    setGameState(prev => {
      const newGold = prev.player.gold - cost;
      if (newGold < 0) {
        return prev;
      }
      let newState = { ...prev };
      newState.player.gold = newGold;
      newState = updateTasks(newState, 'spend_gold', cost);
      
      newState.inventory = newState.inventory.filter(i => 
        i.id !== selectedEquip1?.id && 
        i.id !== selectedEquip2?.id && 
        i.id !== selectedSynthesisStone?.id
      );

      if (isSuccess) {
        const newRarity = rarities[currentIdx + 1];
        const newEquip = generateEquipment();
        newEquip.slot = selectedEquip1!.slot;
        newEquip.rarity = newRarity;
        newEquip.name = `${newRarity} ${newEquip.slot}`;
        
        const mult = RARITY_MULTIPLIERS[newRarity];
        if (newEquip.slot === '主炮' || newEquip.slot === '副武器') newEquip.stats.attack = Math.floor((Math.random() * 5 + 5) * mult);
        if (newEquip.slot === '装甲') newEquip.stats.maxHp = Math.floor((Math.random() * 20 + 20) * mult);
        if (newEquip.slot === '引擎') newEquip.stats.speed = Math.floor((Math.random() * 1 + 1) * mult);
        if (newEquip.slot === '核心') newEquip.stats.energy = Math.floor((Math.random() * 10 + 10) * mult);
        
        newState.inventory.push(newEquip);
        newState = updateTasks(newState, 'obtain_equipment', 1, newRarity);
      }
      
      newState = updateTasks(newState, 'merge_equipment', 1);
      // 保存状态
      GameStorage.autoSave(newState);
      return newState;
    });
    
    if (isSuccess) {
      setAlertMessage("合成成功！");
    } else {
      setAlertMessage("合成失败！装备已损坏。");
    }
    
    setSelectedEquip1(null);
    setSelectedEquip2(null);
    setSelectedSynthesisStone(null);
  };

  const claimTaskReward = (taskId: string, type: 'daily' | 'weekly' | 'achievement') => {
    setGameState(prev => {
      let newState = { ...prev, tasks: { ...prev.tasks, dailyTasks: [...prev.tasks.dailyTasks], weeklyTasks: [...prev.tasks.weeklyTasks], achievements: [...prev.tasks.achievements] } };
      const taskList = type === 'daily' ? newState.tasks.dailyTasks : type === 'weekly' ? newState.tasks.weeklyTasks : newState.tasks.achievements;
      const taskIndex = taskList.findIndex(t => t.id === taskId);
      if (taskIndex === -1) return prev;
      
      const task = taskList[taskIndex];
      if (task.progress < task.target || task.claimed) return prev;
      
      // 检查成就是否已解锁
      if (type === 'achievement' && task.unlocked === false) {
        setAlertMessage("该成就尚未解锁！");
        return prev;
      }

      const updatedTask = { ...task, claimed: true, completed: true };
      taskList[taskIndex] = updatedTask;
      
      // 如果这是成就，检查并解锁后续成就
      if (type === 'achievement') {
        newState.tasks.achievements = newState.tasks.achievements.map(ach => {
          if (ach.requiredAchievementId === taskId && ach.unlocked === false) {
            return { ...ach, unlocked: true };
          }
          return ach;
        });
      }
      
      newState.player = { ...newState.player, gold: newState.player.gold + task.rewardGold, xp: newState.player.xp + task.rewardExp };
      newState = updateTasks(newState, 'earn_gold', task.rewardGold);
      
      if (type === 'daily' && task.rewardActivity) newState.tasks.dailyActivity += task.rewardActivity;
      if (type === 'weekly' && task.rewardActivity) newState.tasks.weeklyActivity += task.rewardActivity;
      
      if (task.rewardEquipmentRarity) {
        const eq = generateEquipment();
        eq.rarity = task.rewardEquipmentRarity;
        const mult = RARITY_MULTIPLIERS[eq.rarity];
        if (eq.slot === '主炮' || eq.slot === '副武器') eq.stats.attack = Math.floor((Math.random() * 5 + 5) * mult);
        if (eq.slot === '装甲') eq.stats.maxHp = Math.floor((Math.random() * 20 + 20) * mult);
        if (eq.slot === '引擎') eq.stats.speed = Math.floor((Math.random() * 1 + 1) * mult);
        if (eq.slot === '核心') eq.stats.energy = Math.floor((Math.random() * 10 + 10) * mult);
      newState.inventory = [...newState.inventory, eq];
      newState = updateTasks(newState, 'obtain_equipment', 1, eq.rarity);
      }
      
      // 保存状态
      GameStorage.saveImmediate(newState);
      return newState;
    });
  };

  const refreshTask = (taskId: string, type: 'daily' | 'weekly') => {
    const cost = 50;
    if (gameState.player.gold < cost) {
      setAlertMessage("金币不足！");
      return;
    }
    // 双重检查
    if (gameState.player.gold - cost < 0) {
      setAlertMessage("金币不足！");
      return;
    }
    setGameState(prev => {
      const newGold = prev.player.gold - cost;
      if (newGold < 0) {
        setAlertMessage("金币不足！");
        return prev;
      }
      let newState = { ...prev, tasks: { ...prev.tasks, dailyTasks: [...prev.tasks.dailyTasks], weeklyTasks: [...prev.tasks.weeklyTasks] } };
      newState.player = { ...newState.player, gold: newGold };
      newState = updateTasks(newState, 'spend_gold', 50);
      
      const taskList = type === 'daily' ? newState.tasks.dailyTasks : newState.tasks.weeklyTasks;
      const taskIndex = taskList.findIndex(t => t.id === taskId);
      if (taskIndex === -1) return prev;
      
      const oldTask = taskList[taskIndex];
      
      // Generate a new random task of the same type
      const possibleTasks = type === 'daily' ? [
        { desc: '进行3次游戏', target: 3, rewardGold: 300, rewardExp: 150, rewardActivity: 30 },
        { desc: '击败500个敌人', target: 500, rewardGold: 400, rewardExp: 200, rewardActivity: 20 },
        { desc: '升级2次战机', target: 2, rewardGold: 300, rewardExp: 150, rewardActivity: 20 },
        { desc: '抽取3次轮盘', target: 3, rewardGold: 500, rewardExp: 200, rewardActivity: 25 },
        { desc: '消耗1000金币', target: 1000, rewardGold: 200, rewardExp: 100, rewardActivity: 15 },
      ] : [
        { desc: '进行20次游戏', target: 20, rewardGold: 1500, rewardExp: 800, rewardActivity: 40 },
        { desc: '击败5000个敌人', target: 5000, rewardGold: 2000, rewardExp: 1000, rewardActivity: 30 },
        { desc: '获得3件史诗装备', target: 3, rewardGold: 3000, rewardExp: 1500, rewardActivity: 25 },
        { desc: '消耗20000金币', target: 20000, rewardGold: 1500, rewardExp: 800, rewardActivity: 20 },
      ];
      
      const randomTask = possibleTasks[Math.floor(Math.random() * possibleTasks.length)];
      
      taskList[taskIndex] = {
        ...oldTask,
        desc: randomTask.desc,
        target: randomTask.target,
        progress: 0,
        rewardGold: randomTask.rewardGold,
        rewardExp: randomTask.rewardExp,
        rewardActivity: randomTask.rewardActivity,
        completed: false,
        claimed: false
      };
      
      // 保存状态
      GameStorage.autoSave(newState);
      return newState;
    });
  };

  const claimChest = (chestId: string, type: 'daily' | 'weekly') => {
    // 先检查是否可以领取
    const chestList = type === 'daily' ? gameState.tasks.dailyChests : gameState.tasks.weeklyChests;
    const chestIndex = chestList.findIndex(c => c.id === chestId);
    if (chestIndex === -1) return;
    
    const chest = chestList[chestIndex];
    const activity = type === 'daily' ? gameState.tasks.dailyActivity : gameState.tasks.weeklyActivity;
    
    if (activity < chest.requiredActivity || chest.claimed) return;
    
    // 计算奖励
    const rewardGold = 500;
    const rewardXp = 200;
    const eq = generateChestEquipment();
    
    // 更新游戏状态
    setGameState(prev => {
      let newState = { ...prev, tasks: { ...prev.tasks, dailyChests: [...prev.tasks.dailyChests], weeklyChests: [...prev.tasks.weeklyChests] } };
      const newChestList = type === 'daily' ? newState.tasks.dailyChests : newState.tasks.weeklyChests;
      const newChestIndex = newChestList.findIndex(c => c.id === chestId);
      
      if (newChestIndex === -1) return prev;
      
      newChestList[newChestIndex] = { ...newChestList[newChestIndex], claimed: true };
      
      newState.player = { ...newState.player, gold: newState.player.gold + rewardGold, xp: newState.player.xp + rewardXp };
      newState = updateTasks(newState, 'earn_gold', rewardGold);
      
      newState.inventory = [...newState.inventory, eq];
      newState = updateTasks(newState, 'obtain_equipment', 1, eq.rarity);
      
      // 保存状态
      GameStorage.saveImmediate(newState);
      return newState;
    });
    
    // 在状态更新外部显示奖励弹窗
    setChestReward({ gold: rewardGold, xp: rewardXp, equipment: eq });
  };

  // 获取ISO周数的辅助函数
  const getISOWeek = (date: Date): string => {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
    return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  };

  // 签到功能
  const handleSignIn = (type: 'daily' | 'weekly' | 'monthly') => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0]; // YYYY-MM-DD
    const weekStr = getISOWeek(today); // YYYY-WW
    const monthStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`; // YYYY-MM
    
    // 先检查是否可以签到
    const signIn = gameState.tasks.signIn || {
      daily: { lastSignInDate: '', consecutiveDays: 0 },
      weekly: { lastSignInWeek: '', consecutiveWeeks: 0 },
      monthly: { lastSignInMonth: '', consecutiveMonths: 0 }
    };
    
    let canSignIn = false;
    let newSignIn = { ...signIn };
    
    if (type === 'daily') {
      if (signIn.daily.lastSignInDate !== todayStr) {
        canSignIn = true;
        // 检查是否连续签到
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];
        if (signIn.daily.lastSignInDate === yesterdayStr) {
          newSignIn.daily.consecutiveDays = signIn.daily.consecutiveDays + 1;
        } else {
          newSignIn.daily.consecutiveDays = 1;
        }
        newSignIn.daily.lastSignInDate = todayStr;
      }
    } else if (type === 'weekly') {
      if (signIn.weekly.lastSignInWeek !== weekStr) {
        canSignIn = true;
        // 检查是否连续签到
        const lastWeek = new Date(today);
        lastWeek.setDate(lastWeek.getDate() - 7);
        const lastWeekStr = getISOWeek(lastWeek);
        if (signIn.weekly.lastSignInWeek === lastWeekStr) {
          newSignIn.weekly.consecutiveWeeks = signIn.weekly.consecutiveWeeks + 1;
        } else {
          newSignIn.weekly.consecutiveWeeks = 1;
        }
        newSignIn.weekly.lastSignInWeek = weekStr;
      }
    } else if (type === 'monthly') {
      if (signIn.monthly.lastSignInMonth !== monthStr) {
        canSignIn = true;
        // 检查是否连续签到
        const lastMonth = new Date(today);
        lastMonth.setMonth(lastMonth.getMonth() - 1);
        const lastMonthStr = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, '0')}`;
        if (signIn.monthly.lastSignInMonth === lastMonthStr) {
          newSignIn.monthly.consecutiveMonths = signIn.monthly.consecutiveMonths + 1;
        } else {
          newSignIn.monthly.consecutiveMonths = 1;
        }
        newSignIn.monthly.lastSignInMonth = monthStr;
      }
    }
    
    if (!canSignIn) {
      setAlertMessage(`今日已签到！`);
      return;
    }
    
    // 生成奖励（与活跃度宝箱一致）
    const rewardGold = 500;
    const rewardXp = 200;
    const eq = generateChestEquipment();
    
    setGameState(prev => {
      let newState: GameState = {
        ...prev,
        tasks: {
          ...prev.tasks,
          signIn: newSignIn
        },
        player: {
          ...prev.player,
          gold: prev.player.gold + rewardGold,
          xp: prev.player.xp + rewardXp
        }
      };
      
      newState = updateTasks(newState, 'earn_gold', rewardGold);
      newState.inventory = [...newState.inventory, eq];
      newState = updateTasks(newState, 'obtain_equipment', 1, eq.rarity);
      
      // 保存状态
      GameStorage.saveImmediate(newState);
      return newState;
    });
    
    // 在状态更新外部显示奖励弹窗
    setChestReward({ gold: rewardGold, xp: rewardXp, equipment: eq });
  };

  // Initialize shop and roulette if empty
  useEffect(() => {
    // 如果已经初始化过，不再执行
    if (initializationAttemptedRef.current) {
      return;
    }
    
    // 使用 setTimeout 确保在状态加载后执行
    const timer = setTimeout(() => {
      // 标记已尝试初始化（无论是否真的初始化了）
      initializationAttemptedRef.current = true;
      
      setGameState(prev => {
        // 检查是否需要初始化
        const needsItemsByCategory = !prev.shop.itemsByCategory || Object.keys(prev.shop.itemsByCategory || {}).length === 0;
        const needsMaterials = !prev.shop.materials || prev.shop.materials.length === 0;
        const needsRoulette = !prev.shop.roulette || prev.shop.roulette.items.length === 0;
        
        // 如果都不需要初始化，直接返回
        if (!needsItemsByCategory && !needsMaterials && !needsRoulette) {
          return prev;
        }

      // 创建新状态对象
      const newState = { 
        ...prev,
        shop: {
          ...prev.shop,
          itemsByCategory: prev.shop.itemsByCategory,
          materials: prev.shop.materials,
        }
      };

      // 初始化按槽位分类的商店物品
      if (needsItemsByCategory) {
        try {
          const itemsByCategory = generateShopItemsByCategory();
          const itemsByCategoryShop: Record<EquippableSlot, ShopItem[]> = {} as any;
          
          Object.entries(itemsByCategory).forEach(([slot, equipments]) => {
            if (equipments && equipments.length > 0) {
              itemsByCategoryShop[slot as EquippableSlot] = equipments.map(eq => ({
                id: Math.random().toString(36).substr(2, 9),
                type: 'equipment' as const,
                equipment: eq,
                slot: eq.slot,
                price: Math.floor(RARITY_MULTIPLIERS[eq.rarity] * 100),
                purchased: false
              }));
            }
          });
          
          // 确保所有槽位都有数据
          const slots: EquippableSlot[] = ['主炮', '副武器', '引擎', '装甲', '核心'];
          slots.forEach(slot => {
            if (!itemsByCategoryShop[slot] || itemsByCategoryShop[slot].length === 0) {
              // 如果某个槽位没有数据，生成默认数据
              const defaultEquipments = Array.from({ length: 5 }).map(() => generateEquipmentBySlot(slot));
              itemsByCategoryShop[slot] = defaultEquipments.map(eq => ({
                id: Math.random().toString(36).substr(2, 9),
                type: 'equipment' as const,
                equipment: eq,
                slot: eq.slot,
                price: Math.floor(RARITY_MULTIPLIERS[eq.rarity] * 100),
                purchased: false
              }));
            }
          });
          
          newState.shop.itemsByCategory = itemsByCategoryShop;
        } catch (error) {
          console.error('Error initializing shop items:', error);
          // 如果出错，至少创建一个空对象
          newState.shop.itemsByCategory = {} as Record<EquippableSlot, ShopItem[]>;
        }
      }

      // 初始化材料商店（随机选择10种材料中的一部分）
      if (needsMaterials) {
        const shuffledMaterials = [...ALL_MATERIALS].sort(() => Math.random() - 0.5);
        // 每次初始化随机显示5-10种材料
        const materialCount = 5 + Math.floor(Math.random() * 6); // 5-10种
        newState.shop.materials = shuffledMaterials.slice(0, materialCount).map(mat => ({
          id: mat.id,
          type: 'material' as const,
          material: mat,
          price: 500 + Math.floor(Math.random() * 500), // 500-1000金币
          purchased: false
        }));
      }

      // 初始化轮盘
      if (needsRoulette) {
        newState.shop.roulette = {
          items: generateRouletteItems(),
          drawCount: 0
        };
      }

        return newState;
      });
    }, 200); // 延迟200ms执行，确保状态已加载
    
    return () => clearTimeout(timer);
  }, []); // 只在组件挂载时执行一次
  
  // 监听商店状态，当商店数据准备好后设置初始化标志
  useEffect(() => {
    const hasItemsByCategory = gameState.shop.itemsByCategory && Object.keys(gameState.shop.itemsByCategory).length > 0;
    const hasMaterials = gameState.shop.materials && gameState.shop.materials.length > 0;
    const hasRoulette = gameState.shop.roulette && gameState.shop.roulette.items.length > 0;
    
    if ((hasItemsByCategory || hasMaterials) && hasRoulette && !shopInitialized) {
      setShopInitialized(true);
    }
  }, [gameState.shop.itemsByCategory, gameState.shop.materials, gameState.shop.roulette, shopInitialized]);

  // Roulette Grid Layout (14 items: 5 top, 5 bottom, 2 left, 2 right)
  // Indices:
  // 0  1  2  3  4
  // 13          5
  // 12          6
  // 11 10 9  8  7
  const getRouletteGrid = () => {
    const items = gameState.shop.roulette?.items || [];
    if (items.length === 0) return null;

    const renderItem = (index: number) => {
      const item = items[index];
      const isActive = activeIndex === index;
      return (
        <div 
          key={index} 
          className={`w-20 h-20 rounded-xl border-2 flex flex-col items-center justify-center relative transition-all duration-200 ${
            isActive ? 'border-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.8)] scale-110 z-10 bg-gray-800' : 
            item.drawn ? 'border-gray-800 bg-gray-900 opacity-50 grayscale' : 
            'border-gray-700 bg-gray-800'
          }`}
        >
          {item.drawn && <div className="absolute inset-0 bg-black/60 rounded-xl flex items-center justify-center z-20"><span className="text-red-500 font-bold rotate-[-15deg]">已抽取</span></div>}
          <div className={`text-[10px] px-1 rounded mb-1 ${RARITY_COLORS[item.equipment.rarity]}`}>
            {item.equipment.rarity}
          </div>
          <div className="text-xs font-bold text-center leading-tight">{item.equipment.name}</div>
        </div>
      );
    };

    return (
      <div className="grid grid-cols-5 gap-2 p-4 bg-gray-900/50 rounded-2xl border border-gray-700">
        {/* Top Row */}
        {renderItem(0)}{renderItem(1)}{renderItem(2)}{renderItem(3)}{renderItem(4)}
        {/* Middle Rows */}
        {renderItem(13)}<div className="col-span-3 row-span-2 flex items-center justify-center">
          <button 
            onClick={spinRoulette}
            disabled={isSpinning || gameState.player.gold < 100 + (gameState.shop.roulette.drawCount * 100)}
            className="w-48 h-48 rounded-full bg-gradient-to-br from-yellow-500 to-orange-600 border-4 border-yellow-300 shadow-[0_0_30px_rgba(234,179,8,0.5)] flex flex-col items-center justify-center hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:grayscale disabled:hover:scale-100"
          >
            <Gift size={48} className="text-white mb-2 drop-shadow-md" />
            <span className="text-2xl font-black text-white drop-shadow-md tracking-widest">抽取</span>
            <span className="text-sm font-bold text-yellow-100 mt-1">{100 + (gameState.shop.roulette.drawCount * 100)} G</span>
          </button>
        </div>{renderItem(5)}
        {renderItem(12)}{renderItem(6)}
        {/* Bottom Row */}
        {renderItem(11)}{renderItem(10)}{renderItem(9)}{renderItem(8)}{renderItem(7)}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans overflow-hidden flex flex-col">
      {/* Header */}
      <header className="p-6 border-b border-white/10 flex justify-between items-center bg-black/50 backdrop-blur-md z-10">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center border border-white/20">
            <Zap className="text-yellow-400" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-widest uppercase">天穹先锋</h1>
            <p className="text-xs text-gray-400 font-mono">Lv. {gameState.player.level} 指挥官</p>
          </div>
        </div>
        <div className="flex gap-6 font-mono text-sm">
          <div className="flex items-center gap-2">
            <span className="text-green-400 font-bold">体力</span>
            <span>{gameState.player.stamina} / 100</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-yellow-400 font-bold">金币</span>
            <span>{gameState.player.gold.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-purple-400 font-bold">合成石</span>
            <span>{gameState.inventory.filter(e => e.slot === '材料').length}</span>
          </div>
          <button
            onClick={() => setShowSignInModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-lg hover:from-yellow-600 hover:to-orange-600 transition-all shadow-lg"
          >
            <Gift className="w-5 h-5" />
            <span className="font-bold">签到</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 relative overflow-hidden pb-24">
        <AnimatePresence mode="wait">
          
          {/* STAGE TAB */}
          {activeTab === 'stage' && (
            <motion.div key="stage" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col lg:flex-row pb-20">
              <div className="flex-1 relative flex items-center justify-center min-h-[400px]">
                <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_80%)]" />
                <button onClick={prevShip} className="absolute left-8 p-4 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 z-20 backdrop-blur-md"><ChevronLeft /></button>
                <motion.div key={ship.id} initial={{ scale: 0.8, opacity: 0, rotateY: -30 }} animate={{ scale: 1, opacity: 1, rotateY: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 20 }} className="relative z-10 flex flex-col items-center">
                  <div className={`w-64 h-64 rounded-full bg-gradient-to-br ${ship.color} opacity-20 blur-3xl absolute`} />
                  <div className="w-48 h-48 relative flex justify-center items-center">
                    {ship.id === 'Phantom' && <div className="w-0 h-0 border-l-[60px] border-l-transparent border-r-[60px] border-r-transparent border-b-[120px] border-b-purple-500 drop-shadow-[0_0_30px_rgba(168,85,247,0.5)]" />}
                    {ship.id === 'Colossus' && <div className="w-32 h-32 bg-red-500 rounded-sm drop-shadow-[0_0_30px_rgba(239,68,68,0.5)]" />}
                    {ship.id === 'Nexus' && <div className="w-32 h-32 bg-blue-500 rounded-full drop-shadow-[0_0_30px_rgba(59,130,246,0.5)] flex items-center justify-center"><div className="w-16 h-16 bg-black rounded-full" /></div>}
                    {ship.id === 'Titan' && <div className="w-36 h-36 bg-yellow-500 rounded-lg drop-shadow-[0_0_30px_rgba(234,179,8,0.5)] flex items-center justify-center"><div className="w-20 h-20 bg-orange-600 rounded-lg" /></div>}
                    {ship.id === 'Striker' && <div className="w-32 h-32 bg-green-500 drop-shadow-[0_0_30px_rgba(16,185,129,0.5)]" style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}><div className="w-20 h-20 bg-emerald-400 m-auto mt-2" style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }} /></div>}
                    {ship.id === 'Scholar' && <div className="w-32 h-32 bg-indigo-500 drop-shadow-[0_0_30px_rgba(99,102,241,0.5)]" style={{ clipPath: 'polygon(50% 0%, 71% 21%, 100% 21%, 79% 50%, 100% 79%, 71% 79%, 50% 100%, 29% 79%, 0% 79%, 21% 50%, 0% 21%, 29% 21%)' }}><div className="w-20 h-20 bg-violet-500 m-auto mt-2 rounded-full" /></div>}
                  </div>
                  <div className="mt-12 text-center">
                    <h2 className="text-4xl font-black tracking-tighter uppercase italic">{ship.name}</h2>
                    <p className="text-blue-400 font-mono text-sm mt-2">{ship.role}</p>
                  </div>
                </motion.div>
                <button onClick={nextShip} className="absolute right-8 p-4 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 z-20 backdrop-blur-md"><ChevronRight /></button>
              </div>
              <div className="w-full lg:w-1/3 p-8 border-l border-white/10 bg-black/40 flex flex-col justify-between z-10 backdrop-blur-md overflow-y-auto">
                <div>
                  <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-6">战机规格</h2>
                  <div className="space-y-4">
                    {Object.entries(ship.baseStats).map(([stat, value]) => {
                      const upgradeLvl = shipData.upgrades[stat as keyof ShipData['upgrades']] || 0;
                      const totalValue = value + upgradeLvl * 5;
                      const statNames: Record<string, string> = { attack: '攻击', speed: '速度', defense: '防御', fireRate: '射速', critRate: '暴击' };
                      return (
                        <div key={stat}>
                          <div className="flex justify-between text-xs font-mono mb-1 uppercase text-gray-400">
                            <span>{statNames[stat] || stat}</span>
                            <span className="text-white">{totalValue}</span>
                          </div>
                          <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
                            <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, totalValue)}%` }} className={`h-full bg-gradient-to-r ${ship.color}`} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <div className="mt-8 p-4 rounded-xl bg-blue-900/20 border border-blue-500/30">
                    <h3 className="text-xs font-bold text-blue-400 uppercase mb-2">核心技能</h3>
                    <p className="text-sm text-gray-300 leading-relaxed">{ship.desc}</p>
                  </div>
                </div>
                <div className="mt-8">
                  {isUnlocked ? (
                    <button onClick={() => onStart(ship.id)} className="w-full py-6 rounded-xl bg-white text-black font-black text-xl tracking-widest uppercase hover:bg-gray-200 transition-colors flex items-center justify-center gap-3 group">
                      <Play className="fill-black group-hover:scale-110 transition-transform" />
                      开始游戏
                    </button>
                  ) : (ship as any).loginDays ? (
                    <div className="w-full py-6 rounded-xl bg-gray-800 border border-gray-700 flex flex-col items-center gap-2">
                      <div className="text-sm text-gray-400 mb-1">累计登录解锁</div>
                      <div className="w-full bg-gray-900 rounded-full h-3 overflow-hidden">
                        <div 
                          className="bg-green-500 h-full transition-all duration-300"
                          style={{ width: `${Math.min(100, (getTotalLoginDays() / (ship as any).loginDays) * 100)}%` }}
                        />
                      </div>
                      <div className="text-sm text-gray-300">
                        {getTotalLoginDays()} / {(ship as any).loginDays} 天
                      </div>
                    </div>
                  ) : (
                    <button 
                      onClick={() => handlePurchaseShip(ship.id)} 
                      className="w-full py-6 rounded-xl bg-yellow-600 text-white font-black text-xl tracking-widest uppercase hover:bg-yellow-500 transition-colors flex items-center justify-center gap-3 group"
                    >
                      <Coins className="group-hover:scale-110 transition-transform" />
                      购买解锁 ({ship.price?.toLocaleString()} 金币)
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* UPGRADE TAB */}
          {activeTab === 'upgrade' && (
            <motion.div key="upgrade" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 p-8 flex flex-col items-center pb-20 overflow-y-auto">
              <div className="flex gap-4 mb-8">
                <button onClick={() => setUpgradeTab('ship')} className={`px-6 py-2 rounded-full font-bold uppercase tracking-widest transition-colors ${upgradeTab === 'ship' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>战机升级</button>
                <button onClick={() => setUpgradeTab('equipment')} className={`px-6 py-2 rounded-full font-bold uppercase tracking-widest transition-colors ${upgradeTab === 'equipment' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>装备合成</button>
              </div>

              {upgradeTab === 'ship' && (
                <div className="flex gap-8 items-center w-full max-w-4xl">
                  <button onClick={prevShip} className="p-4 rounded-full bg-white/5 hover:bg-white/10 border border-white/10"><ChevronLeft /></button>
                  <div className="flex-1 p-8 rounded-2xl bg-gray-900 border border-gray-700 flex flex-col items-center">
                    <div className="w-32 h-32 relative flex justify-center items-center mb-4">
                      {ship.id === 'Phantom' && <div className="w-0 h-0 border-l-[40px] border-l-transparent border-r-[40px] border-r-transparent border-b-[80px] border-b-purple-500 drop-shadow-[0_0_20px_rgba(168,85,247,0.5)]" />}
                      {ship.id === 'Colossus' && <div className="w-24 h-24 bg-red-500 rounded-sm drop-shadow-[0_0_20px_rgba(239,68,68,0.5)]" />}
                      {ship.id === 'Nexus' && <div className="w-24 h-24 bg-blue-500 rounded-full drop-shadow-[0_0_20px_rgba(59,130,246,0.5)] flex items-center justify-center"><div className="w-12 h-12 bg-black rounded-full" /></div>}
                      {ship.id === 'Titan' && <div className="w-28 h-28 bg-yellow-500 rounded-lg drop-shadow-[0_0_20px_rgba(234,179,8,0.5)] flex items-center justify-center"><div className="w-16 h-16 bg-orange-600 rounded-lg" /></div>}
                      {ship.id === 'Striker' && <div className="w-24 h-24 bg-green-500 drop-shadow-[0_0_20px_rgba(16,185,129,0.5)]" style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}><div className="w-16 h-16 bg-emerald-400 m-auto mt-1" style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }} /></div>}
                      {ship.id === 'Scholar' && <div className="w-24 h-24 bg-indigo-500 drop-shadow-[0_0_20px_rgba(99,102,241,0.5)]" style={{ clipPath: 'polygon(50% 0%, 71% 21%, 100% 21%, 79% 50%, 100% 79%, 71% 79%, 50% 100%, 29% 79%, 0% 79%, 21% 50%, 0% 21%, 29% 21%)' }}><div className="w-16 h-16 bg-violet-500 m-auto mt-1 rounded-full" /></div>}
                    </div>
                    <h3 className="text-2xl font-bold mb-6 text-center">{ship.name}</h3>
                    <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4">
                      {(['attack', 'hp', 'speed', 'defense'] as Array<keyof ShipData['upgrades']>).map(stat => {
                        const lvl = shipData.upgrades[stat];
                        const cost = (lvl + 1) * 100;
                        const statNames: Record<string, string> = { attack: '攻击', hp: '生命', speed: '速度', defense: '防御' };
                        return (
                          <div key={stat} className="p-4 border border-gray-700 rounded-xl bg-black/50 flex flex-col gap-2">
                            <div className="flex justify-between items-center">
                              <span className="uppercase font-bold text-gray-300">{statNames[stat]}</span>
                              <span className="text-xs text-blue-400 font-mono">Lv.{lvl}</span>
                            </div>
                            <div className="text-sm text-gray-400">加成: +{lvl * 5} &rarr; +{(lvl + 1) * 5}</div>
                            <button 
                              onClick={() => handleUpgradeStat(stat)}
                              disabled={gameState.player.gold < cost}
                              className="mt-2 w-full py-2 rounded bg-blue-600 hover:bg-blue-500 disabled:bg-gray-800 disabled:text-gray-600 font-bold text-sm uppercase tracking-wider transition-colors"
                            >
                              升级 ({cost} G)
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                  <button onClick={nextShip} className="p-4 rounded-full bg-white/5 hover:bg-white/10 border border-white/10"><ChevronRight /></button>
                </div>
              )}

              {upgradeTab === 'equipment' && (
                <div className="w-full max-w-4xl flex flex-col gap-8">
                  <div className="flex justify-center items-center gap-8 bg-gray-900 p-8 rounded-2xl border border-gray-700">
                    <div className={`w-32 h-32 rounded-xl border-2 border-dashed flex items-center justify-center ${selectedEquip1 ? 'border-blue-500 bg-blue-900/20' : 'border-gray-600'}`}>
                      {selectedEquip1 ? (
                        <div className="text-center">
                          <div className={`text-xs px-2 py-1 rounded mb-2 ${RARITY_COLORS[selectedEquip1.rarity]}`}>{selectedEquip1.rarity}</div>
                          <div className="font-bold text-sm">{selectedEquip1.name}</div>
                        </div>
                      ) : <span className="text-gray-500 text-sm">选择装备1</span>}
                    </div>
                    <div className="text-3xl font-black text-gray-600">+</div>
                    {/* 装备2或材料槽位 */}
                    {fusionMode === 'merge' ? (
                      <div className={`w-32 h-32 rounded-xl border-2 border-dashed flex items-center justify-center ${selectedEquip2 ? 'border-blue-500 bg-blue-900/20' : 'border-gray-600'}`}>
                        {selectedEquip2 ? (
                          <div className="text-center">
                            <div className={`text-xs px-2 py-1 rounded mb-2 ${RARITY_COLORS[selectedEquip2.rarity]}`}>{selectedEquip2.rarity}</div>
                            <div className="font-bold text-sm">{selectedEquip2.name}</div>
                          </div>
                        ) : <span className="text-gray-500 text-sm">选择装备2</span>}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <div className="text-xs text-gray-400 text-center mb-1">
                          添加材料 (最多5个)
                        </div>
                        <div className="flex flex-wrap gap-2 justify-center">
                          {/* 显示已选择的材料 */}
                          {selectedMaterials.map((mat, idx) => {
                            const matData = ALL_MATERIALS.find(m => m.id === mat.id || m.name === mat.name);
                            return (
                              <div key={mat.id} className="w-16 h-16 rounded-lg border-2 border-purple-500 bg-purple-900/20 flex flex-col items-center justify-center relative">
                                <div className="text-lg">{matData?.icon || '💎'}</div>
                                <div className="text-xs text-purple-300 mt-1">{matData?.name || mat.name}</div>
                                <button
                                  onClick={() => setSelectedMaterials(prev => prev.filter((_, i) => i !== idx))}
                                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-xs flex items-center justify-center hover:bg-red-600"
                                >
                                  ×
                                </button>
                              </div>
                            );
                          })}
                          {/* 空槽位 */}
                          {Array.from({ length: Math.max(0, 5 - selectedMaterials.length) }).map((_, idx) => (
                            <div key={`empty-${idx}`} className="w-16 h-16 rounded-lg border-2 border-dashed border-gray-600 bg-gray-800/20 flex items-center justify-center">
                              <span className="text-gray-500 text-xs">+</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="text-3xl font-black text-gray-600">+</div>
                    <div 
                      className={`w-32 h-32 rounded-xl border-2 border-dashed flex items-center justify-center cursor-pointer transition-colors ${selectedSynthesisStone ? 'border-purple-500 bg-purple-900/20' : 'border-gray-600 hover:border-purple-400'}`}
                      onClick={() => {
                        if (selectedSynthesisStone) {
                          setSelectedSynthesisStone(null);
                        } else {
                          setAlertMessage("请从下方库存中选择合成石！");
                        }
                      }}
                    >
                      {selectedSynthesisStone ? (
                        <div className="text-center flex flex-col items-center">
                          <Gift size={24} className="text-purple-400 mb-2" />
                          <div className="font-bold text-sm text-purple-400">合成石</div>
                          <div className="text-xs text-purple-300 mt-1">成功率 +{fusionMode === 'merge' ? '15' : '10'}%</div>
                        </div>
                      ) : (
                        <div className="text-center flex flex-col items-center opacity-50">
                          <Gift size={24} className="text-gray-400 mb-2" />
                          <span className="text-gray-500 text-sm">合成石</span>
                          <span className="text-gray-600 text-xs mt-1">({gameState.inventory.filter(e => e.name === '合成石').length} 拥有)</span>
                        </div>
                      )}
                    </div>
                    <div className="text-3xl font-black text-gray-600">=</div>
                    <div className="w-32 h-32 rounded-xl border-2 border-yellow-500 bg-yellow-900/20 flex flex-col items-center justify-center relative">
                      <span className="text-yellow-500 font-bold mb-2 text-xs text-center">
                        {fusionMode === 'merge' ? '更高品质' : '融合材料'}
                      </span>
                      {(selectedEquip1 && (selectedEquip2 || selectedMaterials.length > 0)) && (
                        <div className="absolute -top-12 text-xs font-bold text-center w-full">
                          {fusionMode === 'merge' ? (
                            <>
                              <div className="text-green-400">成功率: {Math.min(100, [100, 90, 70, 50, 30][['普通', '优秀', '精炼', '史诗', '传说', '神话'].indexOf(selectedEquip1.rarity)] + (selectedSynthesisStone ? 15 : 0))}%</div>
                              <div className="text-yellow-400">花费: {[100, 200, 400, 800, 1600][['普通', '优秀', '精炼', '史诗', '传说', '神话'].indexOf(selectedEquip1.rarity)]} G</div>
                            </>
                          ) : (
                            <>
                              <div className="text-green-400">
                                成功率: {selectedMaterials.map((_, idx) => {
                                  const rate = [100, 70, 30, 10, 1][idx] + (selectedSynthesisStone ? 10 : 0);
                                  return `${Math.min(100, rate)}%`;
                                }).join(' / ')}
                              </div>
                              <div className="text-yellow-400">花费: {200 * selectedMaterials.length} G</div>
                            </>
                          )}
                        </div>
                      )}
                      <button 
                        onClick={mergeEquipment}
                        disabled={!selectedEquip1 || (fusionMode === 'merge' ? !selectedEquip2 : selectedMaterials.length === 0)}
                        className="px-4 py-1 bg-yellow-600 hover:bg-yellow-500 disabled:bg-gray-800 disabled:text-gray-600 rounded text-sm font-bold text-white transition-colors"
                      >
                        {fusionMode === 'merge' ? '合成' : '融合'}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 lg:grid-cols-4 gap-4">
                    {gameState.inventory.filter(i => i.rarity !== '神话').map((item) => {
                      const isSelected = selectedEquip1?.id === item.id || selectedEquip2?.id === item.id || selectedSynthesisStone?.id === item.id || selectedMaterials.some(m => m.id === item.id);
                      let isSelectable = false;
                      
                      if (item.slot === '材料') {
                        if (item.name === '合成石') {
                          // 合成石总是可选
                          isSelectable = true;
                        } else {
                          // 材料：如果已选择装备1，且材料数量未满5个
                          isSelectable = !!selectedEquip1 && selectedMaterials.length < 5 && !selectedMaterials.some(m => m.id === item.id);
                        }
                      } else {
                        // 装备：合成模式的选择逻辑
                        if (!selectedEquip1) {
                          isSelectable = true;
                        } else if (selectedEquip1.id === item.id) {
                          isSelectable = true; // 可以取消选择
                        } else if (!selectedEquip2 && fusionMode === 'merge') {
                          isSelectable = selectedEquip1.slot === item.slot && selectedEquip1.rarity === item.rarity && selectedEquip1.id !== item.id;
                        }
                      }
                      
                      const matData = item.slot === '材料' && item.name !== '合成石' ? ALL_MATERIALS.find(m => m.id === item.id || m.name === item.name) : null;
                      
                      return (
                        <div 
                          key={item.id} 
                          className={`p-4 rounded-xl border ${isSelected ? (item.slot === '材料' ? 'border-purple-500 bg-purple-900/30' : 'border-blue-500 bg-blue-900/30') : 'border-white/10 bg-gray-900'} flex flex-col gap-2 ${isSelectable || isSelected ? 'cursor-pointer hover:border-blue-400' : 'opacity-50 cursor-not-allowed'}`}
                          onClick={() => (isSelectable || isSelected) ? selectEquipForUpgrade(item) : null}
                        >
                          <div className="flex justify-between items-start">
                            <div className="font-bold">{item.name}</div>
                            {item.slot === '材料' && item.name !== '合成石' ? (
                              <div className="text-lg">{matData?.icon || '💎'}</div>
                            ) : (
                              <div className={`text-xs px-2 py-1 rounded ${RARITY_COLORS[item.rarity]}`}>{item.rarity}</div>
                            )}
                          </div>
                          <div className="text-xs text-gray-400 uppercase">{item.slot}</div>
                          {matData && (
                            <div className="text-xs text-purple-300">{matData.desc}</div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* SHOP TAB */}
          {activeTab === 'shop' && (
            <motion.div key="shop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 p-8 flex flex-col items-center pb-20 overflow-y-auto">
              <h2 className="text-3xl font-black uppercase tracking-widest mb-8">补给中心</h2>
              
              <div className="w-full max-w-6xl flex flex-col xl:flex-row gap-8">
                {/* Roulette Section */}
                <div className="flex-1 flex flex-col items-center">
                  <h3 className="text-xl font-bold mb-4 text-yellow-400 flex items-center gap-2"><Gift /> 幸运轮盘</h3>
                  {getRouletteGrid()}
                  {canEarlyRefresh && (
                    <button onClick={forceRefreshRoulette} className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-bold transition-colors">
                      高品质奖励已抽完，点击提前重置奖池
                    </button>
                  )}
                  <p className="text-xs text-gray-500 mt-4 text-center">每次抽奖必定包含一件传说或神话装备。<br/>抽空后奖池自动刷新。</p>
                </div>

                {/* Direct Purchase Section */}
                <div className="flex-1 flex flex-col">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-bold text-blue-400 flex items-center gap-2"><ShoppingCart /> 黑市直购</h3>
                    <button 
                      onClick={refreshShop}
                      disabled={gameState.player.gold < 100}
                      className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-gray-800 disabled:text-gray-600 font-bold text-sm flex items-center gap-2 transition-colors"
                    >
                      <RefreshCw size={16} />
                      刷新 (100 G)
                    </button>
                  </div>
                  
                  <div className="space-y-6 overflow-y-auto max-h-[600px] pr-2">
                    {/* 按槽位分类显示装备 */}
                    {gameState.shop.itemsByCategory && Object.keys(gameState.shop.itemsByCategory).length > 0 ? (
                      (['主炮', '副武器', '引擎', '装甲', '核心'] as EquippableSlot[]).map(slot => {
                        const items = gameState.shop.itemsByCategory?.[slot] || [];
                        if (!items || items.length === 0) return null;
                        return (
                          <div key={slot} className="space-y-2">
                            <h4 className="text-lg font-bold text-gray-300">{slot}</h4>
                            <div className="grid grid-cols-5 gap-3">
                              {items.map((item) => (
                                <div key={item.id} className="p-3 rounded-xl bg-gray-900 border border-gray-700 flex flex-col items-center text-center relative overflow-hidden">
                                  {item.purchased && <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-10 font-bold text-red-500 text-xs transform -rotate-12">售罄</div>}
                                  
                                  {item.equipment && (
                                    <>
                                      <div className={`text-xs px-1.5 py-0.5 rounded mb-2 ${RARITY_COLORS[item.equipment.rarity]}`}>
                                        {item.equipment.rarity}
                                      </div>
                                      <div className="w-10 h-10 rounded-lg bg-gray-800 flex items-center justify-center border border-gray-700 mb-1">
                                        {item.equipment.slot === '主炮' && <Crosshair size={20} className="text-gray-400" />}
                                        {item.equipment.slot === '装甲' && <Shield size={20} className="text-gray-400" />}
                                        {item.equipment.slot === '引擎' && <Settings size={20} className="text-gray-400" />}
                                        {(item.equipment.slot === '副武器' || item.equipment.slot === '核心') && <Zap size={20} className="text-gray-400" />}
                                      </div>
                                      <div className="font-bold text-xs mb-1">{item.equipment.name}</div>
                                      <div className="text-xs text-blue-300 mb-2 h-6 flex items-center justify-center">
                                        {Object.entries(item.equipment.stats).map(([k, v]) => {
                                           const statNames: Record<string, string> = { attack: '攻', maxHp: '血', speed: '速', energy: '能' };
                                           return `+${v} ${statNames[k] || k}`;
                                        }).join(' ')}
                                      </div>
                                    </>
                                  )}

                                  <button 
                                    onClick={() => buyShopItem(item, slot)}
                                    disabled={gameState.player.gold < item.price || item.purchased}
                                    className="w-full py-1.5 rounded bg-green-600 hover:bg-green-500 disabled:bg-gray-800 disabled:text-gray-600 font-bold text-xs transition-colors mt-auto"
                                  >
                                    {item.price} G
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })
                    ) : null}
                    
                    {/* 材料分区 */}
                    {gameState.shop.materials && gameState.shop.materials.length > 0 ? (
                      <div className="space-y-2">
                        <h4 className="text-lg font-bold text-gray-300">材料</h4>
                        <div className="grid grid-cols-5 gap-3">
                          {gameState.shop.materials.map((item) => (
                            <div key={item.id} className="p-3 rounded-xl bg-gray-900 border border-gray-700 flex flex-col items-center text-center relative overflow-hidden">
                              {item.purchased && <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-10 font-bold text-red-500 text-xs transform -rotate-12">售罄</div>}
                              
                              {item.material && (
                                <>
                                  <div className="text-xs px-1.5 py-0.5 rounded mb-2 text-purple-400 bg-purple-500/20">
                                    材料
                                  </div>
                                  <div className="w-10 h-10 rounded-lg bg-gray-800 flex items-center justify-center border border-gray-700 mb-1 text-xl">
                                    {item.material.icon || '💎'}
                                  </div>
                                  <div className="font-bold text-xs mb-1">{item.material.name}</div>
                                  <div className="text-xs text-purple-300 mb-2 h-6 flex items-center justify-center text-center">
                                    {item.material.desc}
                                  </div>
                                </>
                              )}

                              <button 
                                onClick={() => buyShopItem(item, 'materials')}
                                disabled={gameState.player.gold < item.price || item.purchased}
                                className="w-full py-1.5 rounded bg-green-600 hover:bg-green-500 disabled:bg-gray-800 disabled:text-gray-600 font-bold text-xs transition-colors mt-auto"
                              >
                                {item.price} G
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                    
                    {/* 如果都没有数据，显示加载提示 */}
                    {(!gameState.shop.itemsByCategory || Object.keys(gameState.shop.itemsByCategory).length === 0) && 
                     (!gameState.shop.materials || gameState.shop.materials.length === 0) && (
                      <div className="text-center text-gray-400 py-8">
                        商店正在加载...
                        <div className="text-xs mt-2">如果长时间未加载，请刷新页面</div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* EQUIPMENT TAB */}
          {activeTab === 'equipment' && (
            <motion.div key="equipment" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 p-8 flex gap-8 pb-20">
              {/* Equipped */}
              <div className="w-1/3 flex flex-col gap-4">
                <h2 className="text-xl font-bold uppercase tracking-widest mb-4">已装备</h2>
                {(['主炮', '副武器', '引擎', '装甲', '核心'] as EquippableSlot[]).map((slot) => {
                  const item = gameState.equipped[slot];
                  return (
                    <div key={slot} className="p-4 rounded-xl border border-white/10 bg-white/5 flex items-center justify-between group">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-lg bg-gray-800 flex items-center justify-center border border-gray-700">
                          {slot === '主炮' && <Crosshair size={20} className="text-gray-400" />}
                          {slot === '装甲' && <Shield size={20} className="text-gray-400" />}
                          {slot === '引擎' && <Settings size={20} className="text-gray-400" />}
                          {(slot === '副武器' || slot === '核心') && <Zap size={20} className="text-gray-400" />}
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 uppercase font-bold">{slot}</div>
                          <div className={`text-sm font-medium ${item ? RARITY_COLORS[item.rarity].split(' ')[0] : 'text-gray-600'}`}>{item ? item.name : '空槽位'}</div>
                        </div>
                      </div>
                      {item && (
                        <button onClick={() => unequipItem(slot)} className="text-xs bg-red-500/20 text-red-400 px-3 py-1 rounded hover:bg-red-500/40 opacity-0 group-hover:opacity-100 transition-opacity">
                          卸下
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              {/* Inventory */}
              <div className="flex-1 flex flex-col">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold uppercase tracking-widest">库存</h2>
                  <div className="flex gap-2">
                    {isSelling ? (
                      <>
                        <button onClick={confirmSell} className="px-4 py-1 bg-green-600 hover:bg-green-500 rounded text-sm font-bold">确认出售</button>
                        <button onClick={() => { setIsSelling(false); setSelectedForSell([]); }} className="px-4 py-1 bg-gray-600 hover:bg-gray-500 rounded text-sm font-bold">取消</button>
                      </>
                    ) : (
                      <button onClick={() => setIsSelling(true)} className="px-4 py-1 bg-red-600 hover:bg-red-500 rounded text-sm font-bold">出售装备</button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 overflow-y-auto pr-4 content-start">
                  {gameState.inventory.length === 0 ? (
                    <div className="col-span-full text-center text-gray-500 py-12">库存为空。请前往商店获取装备！</div>
                  ) : (
                    gameState.inventory.map((item, idx) => (
                      <div 
                        key={idx} 
                        className={`p-4 rounded-xl border ${isSelling && selectedForSell.includes(item.id) ? 'border-red-500 bg-red-900/30' : 'border-white/10 bg-gray-900'} flex flex-col gap-2 ${isSelling ? 'cursor-pointer' : ''}`}
                        onClick={() => isSelling ? toggleSellSelection(item.id) : null}
                      >
                        <div className="flex justify-between items-start">
                          <div className="font-bold">{item.name}</div>
                          <div className={`text-xs px-2 py-1 rounded ${RARITY_COLORS[item.rarity]}`}>{item.rarity}</div>
                        </div>
                        <div className="text-xs text-gray-400 uppercase">{item.slot}</div>
                        <div className="text-sm text-blue-300 mt-2">
                          {Object.entries(item.stats).map(([k, v]) => {
                             const statNames: Record<string, string> = { attack: '攻击', maxHp: '生命', speed: '速度', energy: '能量' };
                             return `${statNames[k] || k}: +${v}`;
                          }).join(', ')}
                        </div>
                        {/* 显示融合的材料 */}
                        {item.materials && item.materials.length > 0 && (
                          <div className="mt-2 pt-2 border-t border-gray-700">
                            <div className="text-xs text-purple-400 font-bold mb-1">融合材料:</div>
                            <div className="flex flex-wrap gap-1">
                              {item.materials.map((mat, idx) => {
                                const matData = ALL_MATERIALS.find(m => m.id === mat.id);
                                return (
                                  <div key={idx} className="text-xs px-1.5 py-0.5 rounded bg-purple-900/30 border border-purple-500/30 flex items-center gap-1">
                                    <span>{matData?.icon || '💎'}</span>
                                    <span className="text-purple-300">{matData?.name || mat.name}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                        {isSelling ? (
                          <div className="mt-4 text-xs text-yellow-400 font-bold">售价: {Math.floor(RARITY_MULTIPLIERS[item.rarity] * 100 / 2)} G</div>
                        ) : item.slot === '材料' ? (
                          <div className="mt-4 text-xs text-purple-400 font-bold text-center">材料（仅用于合成）</div>
                        ) : (
                          <button 
                            onClick={() => equipItem(item)}
                            className="mt-4 w-full py-2 bg-white/10 hover:bg-white/20 rounded text-sm font-bold transition-colors"
                          >
                            装备
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* TASKS TAB */}
          {activeTab === 'tasks' && (
            <motion.div key="tasks" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 p-8 flex flex-col items-center pb-20 overflow-y-auto">
              <div className="flex gap-4 mb-8">
                <button onClick={() => setTaskTab('daily')} className={`px-6 py-2 rounded-full font-bold uppercase tracking-widest transition-colors ${taskTab === 'daily' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>每日任务</button>
                <button onClick={() => setTaskTab('weekly')} className={`px-6 py-2 rounded-full font-bold uppercase tracking-widest transition-colors ${taskTab === 'weekly' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>每周任务</button>
                <button onClick={() => setTaskTab('achievement')} className={`px-6 py-2 rounded-full font-bold uppercase tracking-widest transition-colors ${taskTab === 'achievement' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>成就任务</button>
              </div>

              <div className="w-full max-w-4xl flex flex-col gap-6">
                {(taskTab === 'daily' || taskTab === 'weekly') && (
                  <div className="p-6 bg-gray-900 rounded-2xl border border-gray-700 mb-4">
                    <div className="flex justify-between items-end mb-4">
                      <h3 className="text-lg font-bold text-blue-400">活跃度奖励</h3>
                      <span className="text-sm font-mono text-gray-400">{taskTab === 'daily' ? gameState.tasks.dailyActivity : gameState.tasks.weeklyActivity} / 100</span>
                    </div>
                    <div className="relative h-4 bg-gray-800 rounded-full mb-8">
                      <div 
                        className="absolute top-0 left-0 h-full bg-blue-500 rounded-full transition-all duration-500" 
                        style={{ width: `${Math.min(100, taskTab === 'daily' ? gameState.tasks.dailyActivity : gameState.tasks.weeklyActivity)}%` }}
                      />
                      <div className="absolute top-0 left-0 w-full h-full">
                        {(taskTab === 'daily' ? gameState.tasks.dailyChests : gameState.tasks.weeklyChests).map((chest) => {
                          const activity = taskTab === 'daily' ? gameState.tasks.dailyActivity : gameState.tasks.weeklyActivity;
                          const canClaim = activity >= chest.requiredActivity && !chest.claimed;
                          return (
                            <div key={chest.id} className="absolute top-0 flex flex-col items-center" style={{ left: `${chest.requiredActivity}%`, transform: 'translateX(-50%)' }}>
                              <div className="w-1 h-4 bg-gray-600" />
                              <button 
                                onClick={() => claimChest(chest.id, taskTab)}
                                disabled={!canClaim}
                                className={`mt-2 p-2 rounded-full ${chest.claimed ? 'bg-gray-800 text-gray-600' : canClaim ? 'bg-yellow-500 text-white animate-bounce' : 'bg-gray-700 text-gray-400'}`}
                              >
                                <PackageOpen size={20} />
                              </button>
                              <span className="text-xs mt-1 text-gray-400">{chest.requiredActivity}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-4">
                  {(taskTab === 'daily' ? gameState.tasks.dailyTasks : taskTab === 'weekly' ? gameState.tasks.weeklyTasks : gameState.tasks.achievements).map((task) => {
                    const isUnlocked = taskTab !== 'achievement' || task.unlocked !== false;
                    const isLocked = taskTab === 'achievement' && task.unlocked === false;
                    
                    return (
                    <div key={task.id} className={`p-4 bg-gray-900 rounded-xl border flex items-center justify-between ${isLocked ? 'border-gray-800 opacity-50' : 'border-gray-700'}`}>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className={`font-bold text-lg ${isLocked ? 'text-gray-500' : ''}`}>{task.desc}</h4>
                          {taskTab === 'achievement' && task.stage && (
                            <span className="text-xs px-2 py-1 rounded bg-blue-900/50 text-blue-300 border border-blue-700">
                              阶段 {task.stage}
                            </span>
                          )}
                          {isLocked && (
                            <span className="text-xs px-2 py-1 rounded bg-red-900/50 text-red-300 border border-red-700">
                              未解锁
                            </span>
                          )}
                        </div>
                        <div className="flex gap-4 text-xs font-mono text-gray-400 mb-2">
                          <span className="text-yellow-400">金币: {task.rewardGold}</span>
                          <span className="text-blue-400">经验: {task.rewardExp}</span>
                          {task.rewardActivity && <span className="text-green-400">活跃度: {task.rewardActivity}</span>}
                          {task.rewardEquipmentRarity && <span className={RARITY_COLORS[task.rewardEquipmentRarity].split(' ')[0]}>装备: {task.rewardEquipmentRarity}</span>}
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
                            <div className="h-full bg-green-500" style={{ width: `${Math.min(100, (task.progress / task.target) * 100)}%` }} />
                          </div>
                          <span className="text-xs font-mono text-gray-400 w-16 text-right">{Math.min(task.progress, task.target)} / {task.target}</span>
                        </div>
                      </div>
                      <div className="ml-6 flex flex-col gap-2">
                        {isLocked ? (
                          <div className="px-6 py-2 bg-gray-800 text-gray-500 rounded font-bold text-center">需要完成前置成就</div>
                        ) : task.claimed ? (
                          <div className="px-6 py-2 bg-gray-800 text-gray-500 rounded font-bold flex items-center gap-2"><CheckCircle size={16} /> 已领取</div>
                        ) : task.progress >= task.target ? (
                          <button onClick={() => claimTaskReward(task.id, taskTab)} className="px-6 py-2 bg-green-600 hover:bg-green-500 text-white rounded font-bold transition-colors">领取奖励</button>
                        ) : (
                          <div className="px-6 py-2 bg-gray-800 text-gray-400 rounded font-bold text-center">未完成</div>
                        )}
                        {(taskTab === 'daily' || taskTab === 'weekly') && task.progress < task.target && (
                          <button onClick={() => refreshTask(task.id, taskTab)} className="text-xs text-blue-400 hover:text-blue-300 flex items-center justify-center gap-1 mt-1">
                            <RefreshCw size={12} /> 刷新 (50 G)
                          </button>
                        )}
                      </div>
                    </div>
                  );
                  })}
                </div>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* Bottom Navigation Bar */}
      <nav className="absolute bottom-0 left-0 w-full bg-black/80 backdrop-blur-xl border-t border-white/10 flex justify-center z-50">
        <div className="flex w-full max-w-3xl">
          {[
            { id: 'shop', label: '商店', icon: ShoppingCart },
            { id: 'equipment', label: '装备', icon: Wrench },
            { id: 'stage', label: '开始游戏', icon: Swords },
            { id: 'upgrade', label: '升级', icon: ArrowUpCircle },
            { id: 'tasks', label: '任务', icon: Target },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as Tab)}
                className={`flex-1 py-4 flex flex-col items-center gap-1 transition-colors relative ${isActive ? 'text-white' : 'text-gray-500 hover:text-gray-300'}`}
              >
                <tab.icon size={24} className={isActive ? 'text-blue-400' : ''} />
                <span className="text-xs font-bold uppercase tracking-wider">{tab.label}</span>
                {isActive && (
                  <motion.div layoutId="nav-indicator" className="absolute top-0 left-0 w-full h-1 bg-blue-500" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
      {/* Modals */}
      <AnimatePresence>
        {alertMessage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100]"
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

        {confirmAction && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100]"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-900 border border-gray-700 p-6 rounded-2xl w-full max-w-sm flex flex-col items-center shadow-2xl"
            >
              <h3 className="text-xl font-bold text-white mb-4">
                确定要继续合成吗？
              </h3>
              <p className="text-red-400 text-sm mb-6 text-center font-bold">
                合成失败不会返还装备和金币，当前成功率 {confirmAction.rate}%
              </p>
              <div className="flex w-full gap-3">
                <button
                  onClick={() => setConfirmAction(null)}
                  className="flex-1 py-3 bg-gray-800 hover:bg-gray-700 text-white font-bold rounded-xl transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={() => {
                    executeMerge(confirmAction.rate, confirmAction.cost, confirmAction.currentIdx);
                    setConfirmAction(null);
                  }}
                  className="flex-1 py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl transition-colors"
                >
                  确定
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* 宝箱奖励弹窗 */}
        {chestReward && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100]"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-900 border border-yellow-500/50 p-8 rounded-2xl w-full max-w-md flex flex-col items-center shadow-2xl"
            >
              <div className="text-4xl mb-4">🎁</div>
              <h3 className="text-2xl font-bold text-yellow-400 mb-6 text-center">宝箱奖励</h3>
              
              <div className="w-full space-y-4 mb-6">
                <div className="flex items-center justify-between p-4 bg-gray-800 rounded-xl">
                  <div className="flex items-center gap-3">
                    <Coins className="text-yellow-400" size={24} />
                    <span className="text-white font-bold">金币</span>
                  </div>
                  <span className="text-yellow-400 font-bold text-xl">+{chestReward.gold}</span>
                </div>
                
                <div className="flex items-center justify-between p-4 bg-gray-800 rounded-xl">
                  <div className="flex items-center gap-3">
                    <Star className="text-blue-400" size={24} />
                    <span className="text-white font-bold">经验</span>
                  </div>
                  <span className="text-blue-400 font-bold text-xl">+{chestReward.xp}</span>
                </div>
                
                {chestReward.equipment && (
                  <div className="p-4 bg-gray-800 rounded-xl border border-gray-700">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <PackageOpen className="text-purple-400" size={24} />
                        <span className="text-white font-bold">装备</span>
                      </div>
                      <div className={`text-xs px-2 py-1 rounded ${RARITY_COLORS[chestReward.equipment.rarity]}`}>
                        {chestReward.equipment.rarity}
                      </div>
                    </div>
                    <div className={`font-bold text-lg mt-2 ${
                      chestReward.equipment.rarity === '普通' ? 'text-white' :
                      chestReward.equipment.rarity === '优秀' ? 'text-green-400' :
                      chestReward.equipment.rarity === '精炼' ? 'text-blue-400' :
                      chestReward.equipment.rarity === '史诗' ? 'text-purple-400' :
                      chestReward.equipment.rarity === '传说' ? 'text-orange-400' :
                      'text-red-500'
                    }`}>{chestReward.equipment.name}</div>
                    <div className="text-xs text-gray-400 mt-1 uppercase">{chestReward.equipment.slot}</div>
                    {Object.entries(chestReward.equipment.stats).length > 0 && (
                      <div className="text-sm text-blue-300 mt-2">
                        {Object.entries(chestReward.equipment.stats).map(([k, v]) => {
                          const statNames: Record<string, string> = { attack: '攻击', maxHp: '生命', speed: '速度', energy: '能量' };
                          return `+${v} ${statNames[k] || k}`;
                        }).join(', ')}
                      </div>
                    )}
                  </div>
                )}
              </div>
              
              <button
                onClick={() => setChestReward(null)}
                className="w-full py-3 bg-yellow-600 hover:bg-yellow-500 text-white font-bold rounded-xl transition-colors"
              >
                确定
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* 签到弹窗 */}
      <AnimatePresence>
        {showSignInModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100]"
            onClick={() => setShowSignInModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-900 border border-yellow-500/50 p-8 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto flex flex-col shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-yellow-400 flex items-center gap-2">
                  <Gift className="w-6 h-6" />
                  签到系统
                </h3>
                <button
                  onClick={() => setShowSignInModal(false)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  ✕
                </button>
              </div>
              
              {/* 标签页 */}
              <div className="flex gap-2 mb-6 border-b border-gray-700">
                {(['daily', 'weekly', 'monthly'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setSignInTab(tab)}
                    className={`px-6 py-3 font-bold transition-colors ${
                      signInTab === tab
                        ? 'text-yellow-400 border-b-2 border-yellow-400'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {tab === 'daily' ? '每日签到' : tab === 'weekly' ? '每周签到' : '每月签到'}
                  </button>
                ))}
              </div>
              
              {/* 签到内容 */}
              <div className="flex-1 space-y-4">
                {/* 规则说明 */}
                <div className="bg-gray-800 rounded-lg p-4 mb-4">
                  <h4 className="text-lg font-bold text-blue-400 mb-2">签到规则</h4>
                  <ul className="text-sm text-gray-300 space-y-1">
                    {signInTab === 'daily' && (
                      <>
                        <li>• 每日可签到一次，奖励与活跃度宝箱一致</li>
                        <li>• 连续签到可获得额外奖励</li>
                        <li>• 奖励包含：500金币、200经验、随机装备（概率与活跃度宝箱相同）</li>
                      </>
                    )}
                    {signInTab === 'weekly' && (
                      <>
                        <li>• 每周可签到一次，奖励与活跃度宝箱一致</li>
                        <li>• 连续签到可获得额外奖励</li>
                        <li>• 奖励包含：500金币、200经验、随机装备（概率与活跃度宝箱相同）</li>
                      </>
                    )}
                    {signInTab === 'monthly' && (
                      <>
                        <li>• 每月可签到一次，奖励与活跃度宝箱一致</li>
                        <li>• 连续签到可获得额外奖励</li>
                        <li>• 奖励包含：500金币、200经验、随机装备（概率与活跃度宝箱相同）</li>
                      </>
                    )}
                  </ul>
                </div>
                
                {/* 签到状态 */}
                <div className="bg-gray-800 rounded-lg p-6 text-center">
                  {(() => {
                    const signIn = gameState.tasks.signIn;
                    const today = new Date();
                    const todayStr = today.toISOString().split('T')[0];
                    const weekStr = getISOWeek(today);
                    const monthStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
                    
                    let canSignIn = false;
                    let consecutive = 0;
                    
                    if (signInTab === 'daily') {
                      canSignIn = !signIn?.daily.lastSignInDate || signIn.daily.lastSignInDate !== todayStr;
                      consecutive = signIn?.daily.consecutiveDays || 0;
                    } else if (signInTab === 'weekly') {
                      canSignIn = !signIn?.weekly.lastSignInWeek || signIn.weekly.lastSignInWeek !== weekStr;
                      consecutive = signIn?.weekly.consecutiveWeeks || 0;
                    } else {
                      canSignIn = !signIn?.monthly.lastSignInMonth || signIn.monthly.lastSignInMonth !== monthStr;
                      consecutive = signIn?.monthly.consecutiveMonths || 0;
                    }
                    
                    return (
                      <>
                        <div className="text-6xl mb-4">{canSignIn ? '✅' : '✓'}</div>
                        <div className="text-xl font-bold mb-2">
                          {canSignIn ? '可以签到' : '今日已签到'}
                        </div>
                        {consecutive > 0 && (
                          <div className="text-sm text-yellow-400 mb-4">
                            连续签到 {consecutive} {signInTab === 'daily' ? '天' : signInTab === 'weekly' ? '周' : '月'}
                          </div>
                        )}
                        <button
                          onClick={() => handleSignIn(signInTab)}
                          disabled={!canSignIn}
                          className={`w-full py-3 rounded-lg font-bold transition-colors ${
                            canSignIn
                              ? 'bg-yellow-600 hover:bg-yellow-500 text-white'
                              : 'bg-gray-700 text-gray-400 cursor-not-allowed'
                          }`}
                        >
                          {canSignIn ? '立即签到' : '已签到'}
                        </button>
                      </>
                    );
                  })()}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* 游戏结束统计弹窗 */}
      <AnimatePresence>
        {(gameState.status === 'gameover' || gameState.status === 'victory') && gameState.lastSessionStats && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-900 border border-gray-700 rounded-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="text-center mb-6">
                <h2 className="text-3xl font-black mb-2">
                  {gameState.status === 'victory' ? '🎉 胜利！' : '💀 游戏结束'}
                </h2>
                <p className="text-gray-400">本次对局统计</p>
              </div>
              
              <div className="space-y-4 mb-6">
                {/* 波数 */}
                <div className="bg-gray-800 rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-300">到达波数</span>
                    <span className="text-2xl font-bold text-blue-400">第 {gameState.lastSessionStats.wave} 波</span>
                  </div>
                </div>
                
                {/* 击杀统计 */}
                <div className="bg-gray-800 rounded-xl p-4">
                  <div className="text-gray-300 mb-2">击杀统计</div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-400">{gameState.lastSessionStats.enemiesDefeated}</div>
                      <div className="text-xs text-gray-400 mt-1">小怪</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-yellow-400">{gameState.lastSessionStats.elitesDefeated}</div>
                      <div className="text-xs text-gray-400 mt-1">精英</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-red-400">{gameState.lastSessionStats.bossesDefeated}</div>
                      <div className="text-xs text-gray-400 mt-1">Boss</div>
                    </div>
                  </div>
                </div>
                
                {/* 技能统计 */}
                {gameState.lastSessionStats.skills.length > 0 && (
                  <div className="bg-gray-800 rounded-xl p-4">
                    <div className="text-gray-300 mb-3">获得技能</div>
                    <div className="grid grid-cols-2 gap-2">
                      {gameState.lastSessionStats.skills.map((skill) => {
                        const skillInfo = [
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
                        ].find(s => s.id === skill.id);
                        return skillInfo ? (
                          <div key={skill.id} className="bg-gray-700 rounded-lg p-2 flex items-center justify-between">
                            <span className="text-sm text-white">{skillInfo.title}</span>
                            <span className="text-xs text-yellow-400">LV{skill.level}</span>
                          </div>
                        ) : null;
                      })}
                    </div>
                  </div>
                )}
                
                {/* 奇遇效果 */}
                {gameState.lastSessionStats.encounter && (
                  <div className="bg-gray-800 rounded-xl p-4">
                    <div className="text-gray-300 mb-2">本局奇遇</div>
                    <div className={`p-3 rounded-lg ${
                      gameState.lastSessionStats.encounter.type === 'positive' ? 'bg-green-500/20 border border-green-500/50' :
                      gameState.lastSessionStats.encounter.type === 'negative' ? 'bg-red-500/20 border border-red-500/50' :
                      'bg-blue-500/20 border border-blue-500/50'
                    }`}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xl">{gameState.lastSessionStats.encounter.icon || '🎲'}</span>
                        <span className={`font-bold ${
                          gameState.lastSessionStats.encounter.type === 'positive' ? 'text-green-400' :
                          gameState.lastSessionStats.encounter.type === 'negative' ? 'text-red-400' :
                          'text-blue-400'
                        }`}>
                          {gameState.lastSessionStats.encounter.name}
                        </span>
                      </div>
                      <div className="text-sm text-gray-300">{gameState.lastSessionStats.encounter.description}</div>
                    </div>
                  </div>
                )}
              </div>
              
              <button
                onClick={() => {
                  setGameState(prev => ({ ...prev, status: 'hangar', lastSessionStats: undefined }));
                }}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-colors"
              >
                返回机库
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 购买机型确认弹窗 */}
      <AnimatePresence>
        {showPurchaseConfirm && purchasingShip && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100]"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-900 border border-gray-700 p-6 rounded-2xl w-full max-w-md flex flex-col items-center shadow-2xl"
            >
              <h3 className="text-2xl font-bold text-white mb-4">确认购买</h3>
              {(() => {
                const shipInfo = SHIPS.find(s => s.id === purchasingShip);
                if (!shipInfo) return null;
                return (
                  <>
                    <div className="w-full mb-4 p-4 bg-gray-800/50 rounded-xl border border-gray-700">
                      <div className="text-lg font-bold text-white mb-2">{shipInfo.name}</div>
                      <div className="text-sm text-gray-400 mb-3">{shipInfo.desc}</div>
                      <div className="text-yellow-400 font-bold text-xl">
                        价格: {shipInfo.price?.toLocaleString()} 金币
                      </div>
                    </div>
                    <p className="text-red-400 text-sm mb-6 text-center font-bold">
                      确定要花费 {shipInfo.price?.toLocaleString()} 金币购买此机型吗？
                    </p>
                    <div className="flex w-full gap-3">
                      <button
                        onClick={() => {
                          setShowPurchaseConfirm(false);
                          setPurchasingShip(null);
                        }}
                        className="flex-1 py-3 bg-gray-800 hover:bg-gray-700 text-white font-bold rounded-xl transition-colors"
                      >
                        取消
                      </button>
                      <button
                        onClick={confirmPurchaseShip}
                        className="flex-1 py-3 bg-yellow-600 hover:bg-yellow-500 text-white font-bold rounded-xl transition-colors"
                      >
                        确认购买
                      </button>
                    </div>
                  </>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
