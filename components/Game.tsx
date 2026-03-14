'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GameState } from '@/lib/game/types';
import { GameEngine, HUDState } from '@/lib/game/GameEngine';
import { GameStorage } from '@/lib/game/storage';
import { motion, AnimatePresence } from 'motion/react';
import { Zap, Shield, Crosshair, ArrowUp, Settings } from 'lucide-react';

interface GameProps {
  initialState: GameState;
  onGameOver: (newState: GameState, stats: { 
    enemiesDefeated: number; 
    elitesDefeated: number;
    bossesDefeated: number;
    wave: number;
    skills: Array<{ id: string; level: number }>;
    encounter?: any;
  }) => void;
  onVictory: (newState: GameState, stats: { 
    enemiesDefeated: number; 
    elitesDefeated: number;
    bossesDefeated: number;
    wave: number;
    skills: Array<{ id: string; level: number }>;
    encounter?: any;
  }) => void;
  onReturnToMenu?: (newState: GameState) => void;
  onRestart?: (newState: GameState) => void;
  onTaskUpdate?: (event: string, value?: number) => void;
}

const ALL_SKILLS = [
  { id: 'multishot', title: '多重射击', desc: (lvl: number) => `主武器发射数量 +${lvl}`, icon: 'Crosshair', maxLvl: 3 },
  { id: 'fire', title: '燃烧弹', desc: (lvl: number) => `子弹附加燃烧效果 (伤害随等级提升)`, icon: 'Zap', maxLvl: 5 },
  { id: 'satellite', title: '战术卫星', desc: (lvl: number) => `增加 ${lvl} 个环绕防御卫星`, icon: 'Shield', maxLvl: 5 },
  { id: 'rapid_fire', title: '急速射击', desc: (lvl: number) => `射速 +${lvl * 20}%`, icon: 'Crosshair', maxLvl: 5 },
  { id: 'heavy_caliber', title: '重型口径', desc: (lvl: number) => `伤害 +${lvl * 30}%, 射速 -${lvl * 10}%`, icon: 'Crosshair', maxLvl: 5 },
  { id: 'piercing', title: '穿甲弹', desc: (lvl: number) => `穿透 +${lvl}`, icon: 'Crosshair', maxLvl: 5 },
  { id: 'cryo', title: '冰冻弹', desc: (lvl: number) => `子弹减速敌人 (效果随等级提升)`, icon: 'Zap', maxLvl: 5 },
  { id: 'sat_speed', title: '超频马达', desc: (lvl: number) => `卫星环绕速度提升 ${lvl * 20}%`, icon: 'Settings', maxLvl: 5 },
  { id: 'shield', title: '能量护盾', desc: (lvl: number) => `抵挡一次伤害 (${Math.max(5, 30 - (lvl - 1) * 5)}秒冷却)`, icon: 'Shield', maxLvl: 5 },
  { id: 'magnet', title: '磁性力场', desc: (lvl: number) => `拾取范围 +${lvl * 50}%`, icon: 'Settings', maxLvl: 5 },
  { id: 'overclock', title: '超频', desc: (lvl: number) => `移动速度 +${lvl * 15}%`, icon: 'Settings', maxLvl: 5 },
  { id: 'crit_rate', title: '精密光学', desc: (lvl: number) => `暴击率 +${lvl * 10}%`, icon: 'Crosshair', maxLvl: 5 },
  { id: 'crit_dmg', title: '致命打击', desc: (lvl: number) => `暴击伤害 +${lvl * 50}%`, icon: 'Crosshair', maxLvl: 5 },
  { id: 'vampirism', title: '吸血', desc: (lvl: number) => `击杀有 ${lvl}% 概率回复1点生命`, icon: 'Shield', maxLvl: 5 },
  { id: 'max_hp', title: '装甲强化', desc: (lvl: number) => `最大生命值 +${lvl * 20}`, icon: 'Shield', maxLvl: 5 },
  { id: 'energy_regen', title: '反应堆升级', desc: (lvl: number) => `能量恢复速度 +${lvl * 20}%`, icon: 'Zap', maxLvl: 5 },
  { id: 'skill_cd', title: '高效能', desc: (lvl: number) => `技能能量消耗 -${lvl * 15}%`, icon: 'Zap', maxLvl: 5 },
  { id: 'explosive', title: '高爆弹', desc: (lvl: number) => `${lvl * 10}% 概率命中时爆炸`, icon: 'Crosshair', maxLvl: 5 },
  { id: 'homing', title: '追踪导弹', desc: (lvl: number) => `定期发射 ${lvl} 枚追踪导弹`, icon: 'Crosshair', maxLvl: 5 },
  { id: 'gold_rush', title: '淘金热', desc: (lvl: number) => `敌人掉落金币增加 ${lvl * 20}%`, icon: 'Settings', maxLvl: 5 },
  // 新增10个技能
  { id: 'time_dilation', title: '时间扭曲', desc: (lvl: number) => `敌人移动速度 -${lvl * 15}%`, icon: 'Settings', maxLvl: 5 },
  { id: 'chain_lightning', title: '连锁闪电', desc: (lvl: number) => `子弹可跳跃 ${lvl} 次，每次造成 ${100 - lvl * 10}% 伤害`, icon: 'Zap', maxLvl: 5 },
  { id: 'armor_penetration', title: '护甲穿透', desc: (lvl: number) => `无视 ${lvl * 20}% 敌人护盾`, icon: 'Crosshair', maxLvl: 5 },
  { id: 'life_steal', title: '生命汲取', desc: (lvl: number) => `造成伤害的 ${lvl * 3}% 转化为生命`, icon: 'Shield', maxLvl: 5 },
  { id: 'barrage_storm', title: '弹幕风暴', desc: (lvl: number) => `每次射击额外发射 ${lvl * 2} 发子弹`, icon: 'Crosshair', maxLvl: 5 },
  { id: 'phase_shift', title: '相位移动', desc: (lvl: number) => `闪避技能冷却时间 -${lvl * 20}%`, icon: 'Settings', maxLvl: 5 },
  { id: 'energy_burst', title: '能量爆发', desc: (lvl: number) => `消耗能量造成 ${lvl * 50}% 攻击力的范围伤害`, icon: 'Zap', maxLvl: 5 },
  { id: 'reflect_shield', title: '反射护盾', desc: (lvl: number) => `护盾反弹 ${lvl * 20}% 敌人子弹`, icon: 'Shield', maxLvl: 5 },
  { id: 'death_mark', title: '死亡标记', desc: (lvl: number) => `标记敌人，对其造成 +${lvl * 25}% 伤害`, icon: 'Crosshair', maxLvl: 5 },
  { id: 'split_shot', title: '分裂弹', desc: (lvl: number) => `子弹命中后分裂成 ${lvl + 1} 发`, icon: 'Crosshair', maxLvl: 5 },
];

export default function Game({ initialState, onGameOver, onVictory, onReturnToMenu, onRestart, onTaskUpdate }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const hudUpdateIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // 使用 ref 存储初始状态和回调函数，避免依赖项变化导致重新创建引擎
  const initialStateRef = useRef(initialState);
  const callbacksRef = useRef({ onGameOver, onVictory });
  
  // 更新 ref 的值（不触发重新渲染）
  initialStateRef.current = initialState;
  callbacksRef.current = { onGameOver, onVictory };
  
  const [hudState, setHudState] = useState<HUDState & { isUpgrading: boolean; isSettingsOpen: boolean; bossWarning: boolean; redFlash: boolean }>({
    hp: initialState.player.stats.hp,
    maxHp: initialState.player.stats.maxHp,
    energy: initialState.player.stats.energy,
    maxEnergy: initialState.player.stats.maxEnergy,
    score: initialState.player.score,
    combo: initialState.player.combo,
    progress: 0,
    isUpgrading: false,
    isSettingsOpen: false,
    bossWarning: false,
    redFlash: false,
    level: 1,
    xp: 0,
    requiredXp: 10,
    playerBuffs: {},
  });

  const [upgradeChoices, setUpgradeChoices] = useState<any[]>([]);
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'restart' | 'menu' | null>(null);

  // HUD更新函数（节流）
  const updateHUD = useCallback(() => {
    if (!engineRef.current) return;
    const engineHud = engineRef.current.getHUDState();
    setHudState(prev => ({
      ...prev,
      ...engineHud,
    }));
  }, []);

  // 只在组件首次挂载时创建引擎，避免依赖项变化导致重新创建
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 如果引擎已经存在，不要重新创建
    if (engineRef.current) {
      return;
    }

    // Resize canvas
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();

    // 创建游戏引擎（使用 ref 中的值）
    const engine = new GameEngine(canvas, initialStateRef.current, {
      onGameOver: (newState, stats) => {
        GameStorage.saveImmediate(newState);
        callbacksRef.current.onGameOver(newState, stats);
      },
      onVictory: (newState, stats) => {
        GameStorage.saveImmediate(newState);
        callbacksRef.current.onVictory(newState, stats);
      },
      onUpgradeTrigger: () => {
        if (!engineRef.current) return;
        const player = engineRef.current.getPlayer();
        const availableSkills = ALL_SKILLS.filter(skill => {
          const currentLvl = (player.buffs as any)[skill.id] || 0;
          return currentLvl < skill.maxLvl;
        }).map(skill => ({
          ...skill,
          currentLvl: (player.buffs as any)[skill.id] || 0
        }));
        
        if (availableSkills.length === 0) {
          player.hp = Math.min(player.maxHp, player.hp + 50);
          engineRef.current?.togglePause();
          return;
        }
        
        setUpgradeChoices(availableSkills.sort(() => Math.random() - 0.5).slice(0, 3));
        setHudState(prev => ({ ...prev, isUpgrading: true }));
        engineRef.current?.togglePause();
      },
      onBossWarning: () => {
        setHudState(prev => ({ ...prev, bossWarning: true }));
        setTimeout(() => {
          setHudState(prev => ({ ...prev, bossWarning: false }));
        }, 3000);
      },
      onRedFlash: () => {
        setHudState(prev => ({ ...prev, redFlash: true }));
        setTimeout(() => {
          setHudState(prev => ({ ...prev, redFlash: false }));
        }, 100);
      },
      onSkillUsed: () => {
        onTaskUpdate?.('use_skill', 1);
      },
      onScoreUpdate: (score) => {
        // 检查分数任务（每1000分检查一次）
        if (score % 1000 === 0 || score >= 5000) {
          onTaskUpdate?.('get_score', score);
        }
      },
    });

    engineRef.current = engine;

    // 启动游戏引擎
    engine.start();

    // 定期更新HUD（每100ms）
    hudUpdateIntervalRef.current = setInterval(() => {
      updateHUD();
    }, 100);

    // 自动保存（每5秒）
    const autoSaveInterval = setInterval(() => {
      if (engineRef.current) {
        const gameState = engineRef.current.getGameState();
        GameStorage.autoSave(gameState);
      }
    }, 5000);

    return () => {
      engine.stop();
      engine.cleanup();
      if (hudUpdateIntervalRef.current) {
        clearInterval(hudUpdateIntervalRef.current);
      }
      clearInterval(autoSaveInterval);
      window.removeEventListener('resize', resize);
      engineRef.current = null; // 清理时重置引用
    };
    // 移除所有依赖项，只在组件挂载时执行一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectUpgrade = (skillId: string) => {
    if (!engineRef.current) return;
    engineRef.current.selectUpgrade(skillId);
    setHudState(prev => ({ ...prev, isUpgrading: false }));
    updateHUD();
  };

  const handleTogglePause = () => {
    if (!engineRef.current) return;
    engineRef.current.togglePause();
    setHudState(prev => ({
      ...prev,
      isSettingsOpen: !prev.isSettingsOpen,
      playerBuffs: engineRef.current?.getHUDState().playerBuffs || {},
    }));
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black select-none">
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* Red Flash Overlay */}
      <AnimatePresence>
        {hudState.redFlash && (
          <motion.div
            initial={{ opacity: 0.5 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-red-600 pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* Boss Warning */}
      <AnimatePresence>
        {hudState.bossWarning && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.2 }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
          >
            <h1 className="text-6xl font-black text-red-500 tracking-widest uppercase animate-pulse">
              WARNING: BOSS APPROACHING
            </h1>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HUD */}
      <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-start pointer-events-none">
        {/* Top Left: Status */}
        <div className="flex flex-col gap-2 w-48">
          <div className="h-4 bg-gray-800 rounded-full overflow-hidden border border-gray-700">
            <div 
              className="h-full bg-green-500 transition-all duration-200"
              style={{ width: `${Math.max(0, (hudState.hp / hudState.maxHp) * 100)}%` }}
            />
          </div>
          <div className="h-2 bg-gray-800 rounded-full overflow-hidden border border-gray-700">
            <div 
              className="h-full bg-blue-500 transition-all duration-200"
              style={{ width: `${Math.max(0, (hudState.energy / hudState.maxEnergy) * 100)}%` }}
            />
          </div>
          <div className="text-white font-mono text-sm mt-1">
            SCORE: {hudState.score.toString().padStart(6, '0')}
          </div>
        </div>

        {/* Top Center: Combo & Level */}
        <div className="flex flex-col items-center gap-2">
          <div className="bg-black/50 backdrop-blur-md px-4 py-1 rounded-full border border-white/10 flex items-center gap-2">
            <span className="text-xs font-bold text-gray-400">LV.{hudState.level}</span>
            <div className="w-32 h-2 bg-gray-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-blue-400 transition-all duration-200"
                style={{ width: `${(hudState.xp / hudState.requiredXp) * 100}%` }}
              />
            </div>
          </div>
          {hudState.combo > 5 && (
            <motion.div 
              key={hudState.combo}
              initial={{ scale: 1.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-2xl font-black text-yellow-400 italic"
            >
              {hudState.combo}x COMBO!
            </motion.div>
          )}
        </div>

        {/* Top Right: Progress & Settings */}
        <div className="flex flex-col items-end gap-2">
          <div className="w-32 flex flex-col items-end gap-1">
            <div className="text-xs text-gray-400 font-mono uppercase">波数 {hudState.currentWave || 1}</div>
            <div className="text-xs text-gray-500 font-mono">进度</div>
            <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-purple-500"
                style={{ width: `${hudState.progress}%` }}
              />
            </div>
          </div>
          <button
            onClick={handleTogglePause}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 transition-colors pointer-events-auto"
          >
            <Settings size={20} className="text-white" />
          </button>
        </div>
      </div>

      {/* Mobile Controls */}
      <div className="absolute bottom-8 left-0 w-full px-8 flex justify-between pointer-events-none sm:hidden">
        <button 
          className="w-16 h-16 rounded-full bg-white/10 border border-white/20 flex items-center justify-center pointer-events-auto active:bg-white/30 backdrop-blur-sm"
          onClick={() => engineRef.current?.triggerDodge()}
        >
          <ArrowUp className="text-white" />
        </button>
        <button 
          className="w-16 h-16 rounded-full bg-blue-500/20 border border-blue-500/50 flex items-center justify-center pointer-events-auto active:bg-blue-500/50 backdrop-blur-sm"
          onClick={() => engineRef.current?.triggerSkill()}
        >
          <Zap className="text-blue-400" />
        </button>
      </div>

      {/* Upgrade Modal */}
      <AnimatePresence>
        {hudState.isUpgrading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 pointer-events-auto"
          >
            <div className="flex flex-col items-center gap-8 max-w-4xl w-full px-4">
              <h2 className="text-3xl font-bold text-white tracking-widest uppercase">Select Upgrade</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
                {upgradeChoices.map((choice, idx) => (
                  <motion.button
                    key={choice.id}
                    initial={{ y: 50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: idx * 0.1 }}
                    onClick={() => handleSelectUpgrade(choice.id)}
                    className="bg-gray-900 border border-gray-700 hover:border-blue-500 hover:bg-gray-800 p-6 rounded-xl flex flex-col items-center text-center gap-4 transition-colors group"
                  >
                    <div className="w-16 h-16 rounded-full bg-gray-800 group-hover:bg-blue-500/20 flex items-center justify-center text-blue-400">
                      {choice.icon === 'Crosshair' && <Crosshair size={32} />}
                      {choice.icon === 'Zap' && <Zap size={32} />}
                      {choice.icon === 'Shield' && <Shield size={32} />}
                      {choice.icon === 'Settings' && <Settings size={32} />}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white mb-2">{choice.title}</h3>
                      <div className="text-xs font-mono text-blue-400 mb-2">
                        {choice.currentLvl === 0 ? '新技能' : `Lv.${choice.currentLvl} -> Lv.${choice.currentLvl + 1}`}
                      </div>
                      <p className="text-gray-400 text-sm">{choice.desc(choice.currentLvl + 1)}</p>
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      <AnimatePresence>
        {hudState.isSettingsOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 pointer-events-auto"
          >
            <div className="flex flex-col items-center gap-6 max-w-2xl w-full px-4 bg-gray-900 border border-gray-700 p-8 rounded-2xl shadow-2xl relative">
              <h2 className="text-3xl font-bold text-white tracking-widest uppercase">Paused</h2>
              
              <div className="w-full">
                <h3 className="text-xl font-bold text-gray-400 mb-4 border-b border-gray-800 pb-2">目前获取的技能</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                  {Object.entries(hudState.playerBuffs).filter(([_, lvl]) => lvl > 0).length === 0 ? (
                    <div className="text-gray-500 italic col-span-full text-center py-4">暂无技能</div>
                  ) : (
                    Object.entries(hudState.playerBuffs)
                      .filter(([_, lvl]) => lvl > 0)
                      .map(([id, lvl]) => {
                        const skill = ALL_SKILLS.find(s => s.id === id);
                        if (!skill) return null;
                        return (
                          <div 
                            key={id} 
                            className="bg-gray-800 border border-gray-700 p-3 rounded-lg flex items-center gap-3 cursor-pointer hover:border-blue-500 transition-colors"
                            onClick={() => setSelectedSkill(id)}
                          >
                            <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
                              {skill.icon === 'Crosshair' && <Crosshair size={16} />}
                              {skill.icon === 'Zap' && <Zap size={16} />}
                              {skill.icon === 'Shield' && <Shield size={16} />}
                              {skill.icon === 'Settings' && <Settings size={16} />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-bold text-white truncate">{skill.title}</div>
                              <div className="text-xs text-blue-400 font-mono">Lv.{lvl} / {skill.maxLvl}</div>
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
              </div>

              {selectedSkill && (
                <div className="w-full bg-blue-900/20 border border-blue-500/50 p-4 rounded-xl">
                  {(() => {
                    const skill = ALL_SKILLS.find(s => s.id === selectedSkill);
                    const lvl = hudState.playerBuffs[selectedSkill] || 0;
                    if (!skill) return null;
                    return (
                      <>
                        <div className="flex justify-between items-center mb-2">
                          <h4 className="text-lg font-bold text-white">{skill.title}</h4>
                          <span className="text-sm text-blue-400 font-mono">Lv.{lvl}</span>
                        </div>
                        <p className="text-sm text-gray-300">{skill.desc(lvl)}</p>
                      </>
                    );
                  })()}
                </div>
              )}

              <div className="flex flex-col w-full gap-3 mt-4">
                <button 
                  onClick={handleTogglePause}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-colors tracking-widest uppercase"
                >
                  继续游戏
                </button>
                <div className="flex gap-3">
                  <button 
                    onClick={() => setConfirmAction('restart')}
                    className="flex-1 py-3 bg-gray-800 hover:bg-gray-700 text-white font-bold rounded-xl transition-colors tracking-widest uppercase border border-gray-600"
                  >
                    新游戏
                  </button>
                  <button 
                    onClick={() => setConfirmAction('menu')}
                    className="flex-1 py-3 bg-gray-800 hover:bg-gray-700 text-white font-bold rounded-xl transition-colors tracking-widest uppercase border border-gray-600"
                  >
                    返回菜单
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirmAction && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[60]"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-900 border border-gray-700 p-6 rounded-2xl w-full max-w-sm flex flex-col items-center shadow-2xl"
            >
              <h3 className="text-xl font-bold text-white mb-4">
                {confirmAction === 'restart' ? '确定要开始新游戏吗？' : '确定要返回菜单吗？'}
              </h3>
              <p className="text-red-400 text-sm mb-6 text-center font-bold">
                当前操作不会返还体力值，请再次确定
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
                    if (!engineRef.current) return;
                    const gameState = engineRef.current.getGameState();
                    if (confirmAction === 'restart') {
                      onRestart?.(gameState);
                    } else {
                      onReturnToMenu?.(gameState);
                    }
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
      </AnimatePresence>
    </div>
  );
}
