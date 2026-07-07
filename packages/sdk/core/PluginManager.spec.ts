import {describe, it, expect, vi} from 'vitest';
import {PluginManager} from './PluginManager';
import type {Plugin, PluginContext} from '@/packages/types/src/plugin';

const mockContext: PluginContext = {
   config: { dsn: 'http://localhost:8080', appId: 'test-app' },
  report: vi.fn(), // vi.fn() 是 Vitest 提供的 mock 函数，用来记录它有没有被调用
  getPlugin: vi.fn(),
}

describe('PluginManager - 插件注册与状态', () => {
  it('重复注册同名插件时应当被跳过，不应覆盖原有插件', () => {
    const manager = new PluginManager(mockContext);
    
    // 制造一个间谍函数（Spy），用来监控 console.warn 是不是被触发了
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const pluginA: Plugin = { name: 'plugin-a', install: vi.fn() };
    const pluginA_dup: Plugin = { name: 'plugin-a', install: vi.fn() };

    manager.register(pluginA);
    manager.register(pluginA_dup); // 触发重复注册

    // 断言 1：控制台应该打印了警告信息
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('[SkyMonitor] "plugin-a" already registered, skipped.')
    );

    // 恢复控制台原本的行为
    warnSpy.mockRestore();
  });
});


describe('PluginManager - 拓扑排序安装顺序', () => {
  it('应当严格按照依赖关系，先安装底层依赖，再安装上层插件', () => {
    const manager = new PluginManager(mockContext);

    // 记录安装执行顺序的数组
    const executionOrder: string[] = [];

    // 插件 A 依赖 插件 B
    const pluginA: Plugin = {
      name: 'plugin-a',
      dependencies: ['plugin-b'],
      install: () => { executionOrder.push('a'); }
    };

    // 插件 B 是独立插件
    const pluginB: Plugin = {
      name: 'plugin-b',
      install: () => { executionOrder.push('b'); }
    };

    // 故意乱序注册：先注册 A，后注册 B
    manager.register(pluginA);
    manager.register(pluginB);

    // 执行整体安装
    manager.installAll();

    // 断言：虽然先注册了 A，但因为 A 依赖 B，最终执行 install 的顺序必须是 ['b', 'a']
    expect(executionOrder).toEqual(['b', 'a']);
  });
});

describe('PluginManager - 循环依赖拦截', () => {
  it('当检测到 A 依赖 B，B 又依赖 A 的死循环时，应当果断抛出异常', () => {
    const manager = new PluginManager(mockContext);

    const pluginA: Plugin = { name: 'plugin-a', dependencies: ['plugin-b'], install: vi.fn() };
    const pluginB: Plugin = { name: 'plugin-b', dependencies: ['plugin-a'], install: vi.fn() };

    manager.register(pluginA);
    manager.register(pluginB);

    // 断言：当执行 installAll 时，预期它会 throw（抛出）一个 Error
   expect(() => {
  manager.installAll();
}).toThrow('[SkyMonitor] Circular dependency detected: plugin-a -> plugin-b -> plugin-a');
  });
});