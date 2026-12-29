"""Narrow Windows changes to the pinned bridge. 2.7.54 --multi bundle."""
import re


def patch(source: str) -> str:
    def once(old, new):
        nonlocal source
        if source.count(old) != 1:
            raise ValueError(f'Unexpected workspace patch anchor: {old[:65]}')
        source = source.replace(old, new)

    # Chromium WebViews may omit brand hints even when native pickers work.
    # Query the capability captured before bridge installs its fallback.
    once('function Ni(){const s=["93","94"]',
         'function Ni(){if(window.BridgeWorkspace.supported)return false;const s=["93","94"]')

    # New project and the project list work offline without requesting a folder.
    once('!j.value&&!e&&await r(),y.windows.createProject.open()', 'y.windows.createProject.open()')
    once('d.instance.hasNoProjects&&!d.instance.bridgeFolderSetup.hasFired&&!await d.instance.setupBridgeFolder()||'
         '(await d.instance.windows.projectChooser.open())', 'await d.instance.windows.projectChooser.open()')
    once('await y.setupBridgeFolder(!1),await y.comMojang.setupComMojang(),'
         'await y.windows.projectChooser.loadAllProjects(),y.windows.projectChooser.open()',
         'y.windows.projectChooser.open()')
    # Native picker support does not mean local projects need a permission
    # prompt. Restore the last one only if it is already available at boot.
    once('async selectLastProject(){if(await this.fired,!{}.VITE_IS_TAURI_APP&&j.value){'
         'const t=await me("selectedProject");let i=!1;if(typeof t=="string"&&'
         '(i=await this.selectProject(t,!0)),i)return}await this.selectProject(Ee)}',
         'async selectLastProject(){await this.fired;const t=await me("selectedProject");'
         'await this.selectProject(typeof t==="string"&&Object.hasOwn(this.state,t)?t:Ee)}')

    # One guarded route for the settings, greeting, project list, move action
    # and desktop toolbar. Never migrate/delete data/settings.json from disk.
    start = source.index('async setupBridgeFolder(e=!1){')
    end = source.index('};let d=at;', start)
    original = source[start:end]
    if original.count('window.showDirectoryPicker(') != 1 or 'mobileExclusive(' not in source:
        raise ValueError('Expected the prepared --multi editor')
    once(original, 'async setupBridgeFolder(e=!1){return mobileExclusive(()=>'
         'window.BridgeWorkspace.connect(this,e,()=>me("bridgeBaseDir"),'
         'handle=>ye("bridgeBaseDir",handle)))}')

    # bridge recreates its temporary project and clears the importer staging
    # directory recursively. Keep both in private storage even while linked.
    start = source.index('async createVirtualProject(){')
    end = source.index('async selectProject(t,i=!1)', start)
    virtual = source[start:end]
    if virtual.count('`projects/${Ee}`') != 2 or virtual.count('this.addProject(t,!1)') != 1:
        raise ValueError('Unexpected temporary project paths')
    once(virtual, virtual.replace('`projects/${Ee}`', '`~local/projects/${Ee}`')
         .replace('this.addProject(t,!1)', 'this.addProject(t,!1,!1)'))
    source, count = re.subn(r'(["`])import(?=["/])', r'\1~local/import', source)
    if count != 30:
        raise ValueError(f'Unexpected import staging paths: {count}')
    return source
