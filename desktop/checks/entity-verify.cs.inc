        async Task MountTestFolder(string parent) {
            var core=browser.CoreWebView2;
            if(!IsLocal(core.Source))throw new Exception("Unexpected navigation");
            var handle=core.Environment.CreateWebFileSystemDirectoryHandle(parent,CoreWebView2FileSystemHandlePermission.ReadWrite);
            core.PostWebMessageAsJson("null",new System.Collections.Generic.List<object>{handle});
            await Until("window.chosen && !editor.taskManager.hasRunningTasks");
            expectFolder=true;
            await Step("Connect isolated NTFS folder",@"if(!await BridgePC.openFolder()||!BridgeWorkspace.connected)throw Error('Not connected');");
            expectFolder=false;
        }
        async Task OpenStudio() {
            await Until("!editor.taskManager.hasRunningTasks");
            await Step("Open Entity Designer",@"
                if(editor.project.isLocal||editor.project.name!=='BrisaTrial')throw Error('Wrong project');
                const openErrors=[],saveLog=console.error;
                console.error=(...args)=>{openErrors.push(args.map(e=>e?.stack||String(e)).join(' '));saveLog.apply(console,args)};
                try{await SBEntities.open(editor.project)}finally{console.error=saveLog}
                window.studio=document.querySelector('[data-entity-designer]')?.shadowRoot;
                if(!studio)throw Error('Missing editor '+JSON.stringify(openErrors));
                window.findEd=s=>studio.querySelector(s);
                window.pressEd=s=>{
                    const b=findEd(s);
                    if(!b?.offsetWidth||b.disabled)throw Error('Control unavailable '+s);
                    b.click();
                };
                window.realFrame=()=>{
                    const c=findEd('.sev-canvas');
                    if(!c||c.width<150||c.height<150)return null;
                    const ctx=c.getContext('2d'),px=ctx.getImageData(0,0,c.width,c.height).data;
                    let mint=0,cream=0,sig=0;
                    for(let i=0;i<px.length;i+=4){
                        const r=px[i],g=px[i+1],b=px[i+2];
                        if(g>90&&g>r+30&&b>r+20)mint++;
                        if(r>160&&g>140&&b>110&&r>b+20)cream++;
                        if(i%64===0)sig=(Math.imul(sig,31)+r+2*g+b)|0;
                    }
                    return {width:c.width,height:c.height,mint,cream,sig};
                };
                window.seekEd=value=>{
                    const slider=findEd('.sev-seek');
                    slider.value=value;
                    slider.dispatchEvent(new Event('input',{bubbles:true}));
                };
            ");
            await Until("findEd('[data-template=peaceful]')?.offsetWidth");
        }
        async Task LibrarySmoke() {
            await Until("!editor.taskManager.hasRunningTasks");
            await Step("Create a separate LibraryTrial project and open Community offline",@"
                await CreationFiles.quick(editor,{name:'LibraryTrial',namespace:'wind',author:'Test',scripts:false});
                if(editor.project.isLocal||editor.project.name!=='LibraryTrial')throw Error('Wrong library destination');
                window.libraryResult=SBLibrary.open({source:'community'});
                window.libraryRoot=()=>document.querySelector('[data-sb-library]')?.shadowRoot;
                window.findEd=s=>libraryRoot()?.querySelector(s);
                window.libraryReady=s=>!findEd('main')?.inert&&findEd(s)?.offsetWidth&&!findEd(s).disabled;
            ");
            await Until("libraryReady('[data-action=community].active')&&libraryReady('[data-path]')");
            await Step("Select reviewed Brisa from Community",@"
                const row=[...libraryRoot().querySelectorAll('[data-path]')].find(b=>b.dataset.path==='brisa:brisa');
                if(!row)throw Error('Bundled Brisa missing');row.click();
            ");
            await Until("libraryReady('[data-action=preview]')");
            await Step("Render the library model","pressEd('[data-action=preview]')");
            await Until("libraryReady('[data-action=save]')&&realFrame()?.mint>100&&realFrame()?.cream>100");
            Log("Library frame "+await JS("realFrame()"));
            await Snap("08-library-preview");
            await Step("Save a local revision","pressEd('[data-action=save]')");
            await Until("libraryReady('[data-action=local].active')&&libraryReady('[data-path]')");
            await Step("Open the verified local revision",@"
                const entries=await (await import('/library-store.js')).list();
                if(entries.length!==1||entries[0].identifier!=='brisa:brisa')throw Error('Wrong offline revision');
                pressEd('[data-path]');
            ");
            await Until("libraryReady('[data-action=use]')");
            await Step("Use an independent copy","pressEd('[data-action=use]')");
            await Until("libraryReady('[data-action=plan]')");
            await Step("Preview transfer to wind",@"
                if(findEd('[name=namespace]').value!=='wind')throw Error('Unexpected namespace');
                pressEd('[data-action=plan]');
            ");
            await Until("libraryReady('[data-action=apply]')&&findEd('main h3')?.textContent==='wind:brisa'");
            await Snap("09-library-review");
            await Step("Apply transfer","pressEd('[data-action=apply]')");
            await Until("libraryReady('[data-action=done]')");
            await Step("Confirm editable copy and close",@"
                pressEd('[data-action=done]');
                if(!await libraryResult)throw Error('Transfer did not complete');
                const rows=CreationFiles.records(editor.project);
                if(!rows.some(r=>r.kind==='entity'&&r.options.namespace==='wind'&&r.options.slug==='brisa'&&r.options.designer===1))
                    throw Error('Missing entity shortcut');
            ");
            await Until("!SBLibrary.busy()&&!editor.taskManager.hasRunningTasks");
            await NoErrors();
        }
        async Task Verify(){
            Exception failure=null;
            try{
                await Ready();
                var core=browser.CoreWebView2;
                // Same injected picker as HostChecks, restricted to the synthetic folder.
                core.Settings.IsWebMessageEnabled=true;
                await core.AddScriptToExecuteOnDocumentCreatedAsync(@"
                    if(window===window.top){
                        chrome.webview.addEventListener('message',e=>{if(e.additionalObjects?.length)window.chosen=e.additionalObjects[0]});
                        window.showDirectoryPicker=async()=>window.chosen;
                    }
                ");
                await JS("window.oldPage=true");
                core.Reload();
                await Until("!window.oldPage && window.issues");
                await Ready();
                string parent=Path.Combine(output,"Chosen");
                Directory.CreateDirectory(parent);
                await MountTestFolder(parent);
                await Step("Create BrisaTrial",@"
                    await CreationFiles.quick(editor,{name:'BrisaTrial',namespace:'brisatrial',author:'Test',scripts:true});
                    if(editor.project.isLocal||editor.project.name!=='BrisaTrial')throw Error('Wrong project target');
                ");
                string path=Path.Combine(parent,@"Bridge PC\projects\BrisaTrial");
                if(!File.Exists(Path.Combine(path,@"BP\manifest.json"))||
                   !File.Exists(Path.Combine(path,@"RP\manifest.json")))throw new IOException("Missing project manifests");
                await OpenStudio();
                await Snap("01-templates");
                await Step("Select peaceful template","pressEd('[data-template=peaceful]')");
                await Until("findEd('[data-field=name]')&&findEd('.sev-seek')?.max>0&&realFrame()?.mint>300");
                await Step("Open Behavior", "pressEd('[data-action=behavior]')");
                await Until("findEd('[data-ai-template=guardian]')");
                await Step("Try native guardian in draft", "pressEd('[data-ai-template=guardian]')");
                await Until("findEd('[data-ai-mode=native]')?.getAttribute('aria-pressed')==='true'");
                await Step("Open Test", "pressEd('[data-ai-view=test]')");
                await Until("findEd('[data-ai-action=step]')");
                await Step("Simulate one tick", "pressEd('[data-ai-action=step]')");
                await Until("findEd('[data-ai-current=watch]')");
                await Snap("behavior-watch");
                await Step("Undo trial", "pressEd('[data-action=undo]')");
                await Until("findEd('[data-ai-template=guardian]')");
                await Step("Return to General", "pressEd('[data-panel=general]')");
                await Until("findEd('[data-field=name]')&&realFrame()?.mint>300");
                await Step("Set Brisa and inspect the texture",@"
                    const name=findEd('[data-field=name]');
                    name.value='Brisa';name.dispatchEvent(new Event('input',{bubbles:true}));
                    if(findEd('[data-identifier]').textContent!=='brisatrial:brisa')throw Error('Incorrect identifier');
                    if(realFrame().cream<150)throw Error('Missing texture');
                    seekEd(0);
                ");
                await Task.Delay(500);
                await Snap("02-brisa");
                Log("Layout "+await JS("({viewport:innerWidth,dialog:findEd('dialog').offsetWidth,canvas:findEd('.sev-canvas').clientWidth,scale:devicePixelRatio,guard:BridgePC.closeState()})"));
                await Step("Check full-width dialog, toolbar and unsaved guard",@"
                    if(findEd('dialog').offsetWidth<innerWidth-2)throw Error('Compact workshop styles applied to entity dialog');
                    for(const node of studio.querySelectorAll('.sev-bar,.sev-line')){
                        if(node.scrollWidth>node.clientWidth+1)throw Error('Clipped controls '+node.className);
                    }
                    if(BridgePC.closeState()==='ready')throw Error('Unprotected draft');
                ");
                Log("Rest frame "+await JS("window.restFrame=realFrame()"));
                await Step("Scrub the animation to a different keyframe","seekEd(1.5)");
                await Until("realFrame().sig!==restFrame.sig");
                Log("Animated frame "+await JS("window.movedFrame=realFrame()"));
                await Snap("03-animation");
                await Step("Rotate to front view",@"
                    const cam=findEd('.sev-bar select');
                    cam.value='front';cam.dispatchEvent(new Event('change',{bubbles:true}));
                ");
                await Until("realFrame().sig!==movedFrame.sig&&realFrame().mint>300");
                Log("Front frame "+await JS("realFrame()"));
                await Snap("04-front");
                await Step("Review files","pressEd('[data-action=review]')");
                await Until("findEd('[data-action=apply]')?.offsetWidth");
                await Step("Check planned BP and RP",@"
                    const rows=[...studio.querySelectorAll('.ed-review summary')].map(n=>n.textContent);
                    for(const path of ['BP/entities/brisa.json','RP/entity/brisa.entity.json','RP/models/entity/brisa.geo.json','RP/textures/entity/brisa.png']){
                        if(!rows.some(x=>x.endsWith(path)))throw Error('Plan missing '+path+' '+JSON.stringify(rows));
                    }
                ");
                await Snap("05-review");
                await Step("Save files","pressEd('[data-action=apply]')");
                await Until("findEd('[data-action=again]')&&findEd('.ed-page code')?.textContent==='/summon brisatrial:brisa'");
                await Snap("06-saved");
                await Step("Close the saved editor","pressEd('[data-action=done]')");
                await Until("!SBEntityStudio.active()&&!editor.taskManager.hasRunningTasks");
                await NoErrors();
                if(!File.Exists(Path.Combine(path,@"BP\entities\brisa.json")))throw new IOException("No saved behavior");
                Log("Disk path "+path);
                await JS("window.oldPage=true");
                core.Reload();
                await Until("!window.oldPage && window.issues");
                await Ready();
                await Step("Load entity paint independently after page reload",@"
                    if(window.SuperiorEntityResources)throw Error('Unexpected eager resource loading');
                    await import('/entity-paint.js');
                    if(!window.SuperiorEntityResources)throw Error('Missing direct module dependency');
                ");
                if(await JS("!!editor.projectManager.getProject('BrisaTrial')")!="true")
                    await MountTestFolder(parent);
                await Step("Select saved BrisaTrial after WebView2 reload",@"
                    if(!editor.projectManager.getProject('BrisaTrial'))throw Error('Missing persisted project');
                    await editor.projectManager.selectProject('BrisaTrial');
                    const doc=await editor.project.fileSystem.readJSON('BP/entities/brisa.json');
                    if(doc['minecraft:entity']?.description?.identifier!=='brisatrial:brisa')throw Error('Unexpected persisted identifier');
                ");
                await OpenStudio();
                await Step("Reopen Brisa from project gallery",@"
                    const button=[...studio.querySelectorAll('[data-actor]')].find(b=>b.dataset.actor==='brisatrial:brisa');
                    if(!button)throw Error('Missing saved entity');
                    button.scrollIntoView({block:'center'});button.click();
                ");
                await Until("findEd('[data-field=name]')?.value==='Brisa'&&realFrame()?.mint>300&&realFrame()?.cream>150");
                await Step("Verify reloaded 3D preview","seekEd(0)");
                await Task.Delay(500);
                Log("Reopened frame "+await JS("realFrame()"));
                await Snap("07-reopened");
                await Step("Open the animation timeline",@"
                    pressEd('[data-action=motions]');
                    pressEd('[data-action=animation-create]');
                ");
                await Until("findEd('[data-motion=axis-1]')?.offsetWidth");
                await Step("Animate the head in the same WebView2 scene",@"
                    const set=(name,value)=>{
                        const node=findEd('[data-motion='+name+']');
                        node.value=String(value);node.dispatchEvent(new Event('change',{bubbles:true}));
                    };
                    pressEd('[data-bone=head]');
                    pressEd('[data-motion=add]');
                    set('time','.5');set('axis-1','20');
                    pressEd('[data-motion=close-loop]');
                    set('time','.25');
                    if(+findEd('[data-motion=axis-1]').value!==10)throw Error('Unexpected interpolated angle');
                    set('use','idle');
                ");
                await Snap("08-animation-editor");
                await Step("Review the RP clip","pressEd('[data-motion=review]')");
                await Until("findEd('[data-action=apply]')?.offsetWidth");
                await Step("Commit the RP clip","pressEd('[data-action=apply]')");
                await Until("findEd('[data-action=done]')?.offsetWidth");
                await Step("Close after saving the clip","pressEd('[data-action=done]')");
                await Until("!SBEntityStudio.active()");
                await NoErrors();
                await LibrarySmoke();
                Log("External requests blocked "+blocked);
                if(blocked!=0)throw new Exception("Unexpected network requests");
                Log("PASS");passed=true;allowClose=true;
                BeginInvoke(new Action(Close));
            }catch(Exception ex){ failure=ex; }
            if(failure!=null){
                Log("Last status "+await JS("[window.studio?.querySelector('.ed-note')?.textContent,window.libraryRoot?.()?.querySelector('footer')?.textContent,window.issues]"));
                await Snap("last-screen");throw new Exception("Entity smoke failed",failure);
            }
        }
    }
}
