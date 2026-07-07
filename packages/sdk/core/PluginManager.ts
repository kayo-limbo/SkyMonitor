import type {Plugin, PluginContext} from '@/packages/types/src/plugin';

type PluginState = 'registered' | 'installed' | 'enabled' | 'disabled';

interface PluginRecord {
  plugin: Plugin;
  state: PluginState;
}

export class PluginManager {
    private plugins = new Map<string, PluginRecord>();
    private context: PluginContext;
    constructor(context: PluginContext){
        this.context = context;
    }
    register(plugin:Plugin){
        if(this.plugins.has(plugin.name)){
           console.warn(`[SkyMonitor] "${plugin.name}" already registered, skipped.`);
           return;
        }
        this.plugins.set(plugin.name, { plugin, state: 'registered' });
    }

    installAll() :void{
        for(const name of this.resolveInstallOrder()){
            this.installOne(name);
        }

    }

    private installOne(name:string): void{
        const record = this.plugins.get(name);
        if(!record || record.state !== 'registered'){
            return;
        }   
        try{
            record.plugin.install(this.context);
            record.state = 'installed';
        }catch(err){
            console.error(`[SkyMonitor] Failed to install plugin "${name}":`, err);

        }
    }

    private resolveInstallOrder() :string[]{
        const visited=new Set<string>();
        const visiting=new Set<string>();
        const order:string[]=[];

        const visit = (name:string) =>{
            if(visited.has(name)) return;
            if(visiting.has(name)){
                throw new Error(`[SkyMonitor] Circular dependency detected: ${[...visiting, name].join(' -> ')}`);
            }

            const record = this.plugins.get(name);
            if(!record){
                throw new Error(`[SkyMonitor] Plugin "${name}" not registered.`);
             return;
            }

            visiting.add(name);
            for(const dep of record.plugin.dependencies ?? []) visit(dep);
            visiting.delete(name);
            visited.add(name);                                                     
            order.push(name);
        }

        for(const name of this.plugins.keys()) visit(name);
        return order;                
    }

}