// 1. 完善全局配置文件的类型定义
export interface MonitorConfig {
  /** 上报服务器的 API 地址 */
  dsn: string;
  
  /** 应用的唯一标识（多个项目共用一个监控系统时用来区分） */
  appId: string;
  
  /** 用户的部署环境：'development' | 'production' */
  environment?: string;
  
  /** 采样率，范围 0 到 1。1 代表 100% 上报，0.1 代表 10% 采样 */
  sampleRate?: number;
}

// 2. 完善上报数据格式的通用类型定义
export interface ReportEvent {
  /** 事件的唯一 ID（通常用时间戳 + 随机数，或者 UUID 生成） */
  eventId: string;
  
  /** 事件类型：'error'（错误）、'perf'（性能）、'behavior'（用户行为） */
  type: 'error' | 'perf' | 'behavior';
  
  /** 触发事件的子项名称，例如：'js-error'、'fcp'、'click' */
  subType: string;
  
  /** 发生该事件时的精确时间戳（底层的 Date.now()） */
  timestamp: number;
  
  /** 核心载荷：每个插件自己上报的详细数据，结构各不相同，所以用任意类型 */
  payload: any;
}


export interface PluginContext {
    config: MonitorConfig;
    report: (event:ReportEvent) => void;
    getPlugin:<T = unknown>(name:string) => T| undefined;
}

export interface Plugin {
    name: string;
    dependencies?: string[];
    install: (ctx:PluginContext) => void;
    destroy?: (ctx:PluginContext) => void;
    enable?: (ctx:PluginContext) => void;
    disable?: (ctx:PluginContext) => void;
}

