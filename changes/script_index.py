"""Narrow hooks for the pinned bridge 2.7.54 Monaco implementation."""
def patch(source: str) -> str:
    def replace(old, new):
        nonlocal source
        if source.count(old) != 1:
            raise ValueError(f'Unexpected bridge script-index anchor ({source.count(old)}): {old[:95]}')
        source = source.replace(old, new)

    # Use exactly the same case and encoding for model URIs and extra libraries.
    replace('m=i.file(h.endsWith(".ts")?h.replace("/BP/","/bp/"):h)', 'm=i.file(h)')
    prefix = 'i.typescript.ScriptTarget.ESNext,allowNonTsExtensions:!0,alwaysStrict:!0,'
    resolution = 'moduleResolution:i.typescript.ModuleResolutionKind.NodeJs,module:i.typescript.ModuleKind.ESNext'
    replace(prefix+'checkJs:!0}', prefix+'checkJs:!0,allowJs:!0,noEmit:!0,'+resolution+'}')
    replace('i.typescript.typescriptDefaults.setCompilerOptions({target:'+prefix+resolution,
            'i.typescript.typescriptDefaults.setCompilerOptions({target:'+prefix+'allowJs:!0,noEmit:!0,'+resolution)

    start = 'async activate(e){this.disposables=[d.eventSystem.on("currentTabSwitched",async t=>'
    replace(start, 'async activate(e){globalThis.ScriptIndex.open(this);'+start.split('{',1)[1])
    replace('deactivate(){this.currentTypeEnv=null,this.typeDisposables',
            'deactivate(){globalThis.ScriptIndex.close(this);this.currentTypeEnv=null,this.typeDisposables')

    # Retain the upstream version matcher (including legacy UUID aliases). Without
    # any manifest dependency the old matcher accepted *all* server definitions.
    replace('async setTypeEnv(e){if(e===this.currentTypeEnv)return;const{languages:t,Uri:i}=await M();'
            'this.currentTypeEnv=e,this.typeDisposables.forEach(l=>l.dispose()),this.typeDisposables=[],',
            'async setTypeEnv(e,force=false){return globalThis.ScriptIndex.environment(this,e,force,async active=>{'
            'const{languages:t,Uri:i}=await M();if(!active())return;')
    replace('await a.setup();let r=n.map(l=>{if(typeof l=="string")return[l];',
            'await a.setup();const deps=a.bpManifest?.dependencies;'
            'a.bpManifest={dependencies:Array.isArray(deps)?deps.filter(x=>x&&typeof x==="object"):[]};'
            'let r=n.map(l=>{if(typeof l=="string")return[l];')
    replace('r.length===0&&(r=n.map(l=>{if(typeof l=="string")return[l];',
            'r.length===0&&!n.some(l=>l?.requires?.dependencies)&&(r=n.map(l=>{if(typeof l=="string")return[l];')
    replace('const o=await this.load(r);for(const[l,u]of o){const p=i.file(l);',
            'if(!active())return;const o=await this.load(r);if(!active())return;'
            'this.typeDisposables.forEach(l=>l.dispose());this.typeDisposables=[];'
            'for(const[l,u]of o){const p=i.file(l);')
    start = '}}async loadUserTypes(){const e=await d.getApp();await e.project.packIndexer.fired;'
    stop = 'wrapTypesInModule(e,t){'
    if source.count(start) != 1 or source.count(stop) != 1:
        raise ValueError('Check the bridge user type loader before changing the patch')
    body = source[source.index(start):source.index(stop)]
    replace(body, '}})}async loadUserTypes(){const p=(await d.getApp()).project;'
            'if(!p||p.typeLoader!==this)return;await p.packIndexer.fired;'
            'return globalThis.ScriptIndex.sync(this,p,await M())}')

    # Keep native bridge operations and workshop operations synchronized without
    # recursively invoking the compiler, deleting anything or opening tabs.
    for anchor, paths in [
        ('t&&await this.jsonDefaults.updateDynamicSchemas(e)}async updateFiles(e)', '[e]'),
        ('t&&await this.jsonDefaults.updateMultipleDynamicSchemas(e)}async unlinkFile(e)', 'e'),
        ('t&&await this.jsonDefaults.updateDynamicSchemas(t)}async unlinkHandle(e)', 'e'),
        ('await this.jsonDefaults.updateDynamicSchemas(t)}async onMovedFolder(e,t)', '[e,t]'),
        ('await this.jsonDefaults.updateDynamicSchemas(t)}async updateChangedFiles()', 'n.flat()')
    ]:
        replace(anchor, anchor.replace('}async', ';globalThis.ScriptIndex.notify(this,'+paths+')}async'))
    return source
