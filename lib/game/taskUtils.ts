import { GameState, Task } from './types';

export function updateTasks(state: GameState, event: string, value: number = 1, rarity?: string): GameState {
  const newState = { ...state, tasks: { ...state.tasks, dailyTasks: [...state.tasks.dailyTasks], weeklyTasks: [...state.tasks.weeklyTasks], achievements: [...state.tasks.achievements] } };
  
  const updateList = (list: Task[]) => {
    return list.map(task => {
      let progressAdded = 0;
      if (event === 'login' && (task.desc.includes('登录') || task.desc.includes('累计登录'))) progressAdded = value;
      if (event === 'play_game' && task.desc.includes('进行') && task.desc.includes('游戏')) progressAdded = value;
      if (event === 'defeat_enemy' && task.desc.includes('击败') && task.desc.includes('敌人')) progressAdded = value;
      if (event === 'defeat_boss' && task.desc.includes('击败') && task.desc.includes('BOSS')) progressAdded = value;
      if (event === 'upgrade_ship' && task.desc.includes('升级') && task.desc.includes('战机')) progressAdded = value;
      if (event === 'spin_roulette' && task.desc.includes('抽取') && task.desc.includes('轮盘')) progressAdded = value;
      if (event === 'spend_gold' && task.desc.includes('消耗') && task.desc.includes('金币')) progressAdded = value;
      if (event === 'earn_gold' && task.desc.includes('累计获得') && task.desc.includes('金币')) progressAdded = value;
      if (event === 'victory' && task.desc.includes('胜利')) progressAdded = value;
      if (event === 'reach_wave' && task.desc.includes('到达') && task.desc.includes('波')) {
        if (value > task.progress) {
          return { ...task, progress: value };
        }
      }
      
      if (event === 'ship_level' && task.desc.includes('战机达到')) {
        if (value > task.progress) {
          return { ...task, progress: value };
        }
      }
      if (event === 'obtain_equipment' && task.desc.includes('获得') && task.desc.includes('装备')) {
        if (task.desc.includes('史诗') && rarity === '史诗') progressAdded = value;
        else if (task.desc.includes('传说') && rarity === '传说') progressAdded = value;
        // 通用装备任务（不指定稀有度）
        else if (!task.desc.includes('史诗') && !task.desc.includes('传说')) progressAdded = value;
      }
      if (event === 'use_skill' && task.desc.includes('使用') && task.desc.includes('主动技能')) progressAdded = value;
      if (event === 'get_score' && task.desc.includes('获得') && task.desc.includes('分')) progressAdded = value;
      if (event === 'buy_item' && task.desc.includes('购买') && task.desc.includes('商店物品')) progressAdded = value;
      if (event === 'equip_item' && task.desc.includes('装备') && !task.desc.includes('升级') && !task.desc.includes('主动技能')) progressAdded = value;
      if (event === 'merge_equipment' && task.desc.includes('合成')) progressAdded = value;
      
      if (progressAdded > 0) {
        return { ...task, progress: task.progress + progressAdded };
      }
      return task;
    });
  };

  newState.tasks.dailyTasks = updateList(newState.tasks.dailyTasks);
  newState.tasks.weeklyTasks = updateList(newState.tasks.weeklyTasks);
  newState.tasks.achievements = updateList(newState.tasks.achievements);

  return newState;
}
