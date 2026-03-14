import { GameState } from './types';

const STORAGE_KEY = 'skyVanguard_save';
const STORAGE_VERSION = 1;

interface SaveData {
  version: number;
  gameState: GameState;
  timestamp: number;
}

export class GameStorage {
  /**
   * 保存游戏状态到 localStorage
   */
  static save(gameState: GameState): boolean {
    // 确保只在客户端执行
    if (typeof window === 'undefined') {
      return false;
    }
    
    try {
      const saveData: SaveData = {
        version: STORAGE_VERSION,
        gameState,
        timestamp: Date.now(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
      return true;
    } catch (error) {
      console.error('Failed to save game:', error);
      return false;
    }
  }

  /**
   * 从 localStorage 加载游戏状态
   */
  static load(): GameState | null {
    // 确保只在客户端执行
    if (typeof window === 'undefined') {
      return null;
    }
    
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return null;

      const saveData: SaveData = JSON.parse(saved);
      
      // 版本检查（未来可以用于迁移）
      if (saveData.version !== STORAGE_VERSION) {
        console.warn(`Save version mismatch: expected ${STORAGE_VERSION}, got ${saveData.version}`);
        // 可以在这里添加版本迁移逻辑
      }

      return saveData.gameState;
    } catch (error) {
      console.error('Failed to load game:', error);
      return null;
    }
  }

  /**
   * 检查是否有保存的游戏
   */
  static hasSave(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }
    return localStorage.getItem(STORAGE_KEY) !== null;
  }

  /**
   * 删除保存的游戏
   */
  static delete(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }
    
    try {
      localStorage.removeItem(STORAGE_KEY);
      return true;
    } catch (error) {
      console.error('Failed to delete save:', error);
      return false;
    }
  }

  /**
   * 获取保存时间戳
   */
  static getSaveTimestamp(): number | null {
    if (typeof window === 'undefined') {
      return null;
    }
    
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return null;

      const saveData: SaveData = JSON.parse(saved);
      return saveData.timestamp;
    } catch (error) {
      console.error('Failed to get save timestamp:', error);
      return null;
    }
  }

  /**
   * 自动保存（节流）
   */
  private static autoSaveTimer: NodeJS.Timeout | null = null;
  private static readonly AUTO_SAVE_DELAY = 5000; // 5秒后自动保存

  static autoSave(gameState: GameState): void {
    if (this.autoSaveTimer) {
      clearTimeout(this.autoSaveTimer);
    }

    this.autoSaveTimer = setTimeout(() => {
      this.save(gameState);
      this.autoSaveTimer = null;
    }, this.AUTO_SAVE_DELAY);
  }

  /**
   * 立即保存（不节流）
   */
  static saveImmediate(gameState: GameState): boolean {
    if (this.autoSaveTimer) {
      clearTimeout(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
    return this.save(gameState);
  }
}
