// Compiled into the test executable only. Uses the production WebView2 window.
using System;
using System.Drawing;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

namespace BridgePC {
    internal sealed partial class Host {
        static string report;
        static bool passed;
        static string output;
        bool dialog;
        bool expectFolder;
        int blocked;
        static void Log(string value) {
            File.AppendAllText(report,value+Environment.NewLine);
        }
        static void RecordFailure(string message) {
            Log("FAIL "+message);
            passed=false;
        }
        static int RunChecks(string[] args) {
            string root=Path.GetFullPath(args[0]);
            Directory.CreateDirectory(root);
            report=Path.Combine(root,"check.log");
            File.WriteAllText(report,"WebView2 "+CoreWebView2Environment.GetAvailableBrowserVersionString()+Environment.NewLine);
            output=Path.Combine(root,Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(output);
            Log(output);
            using(var window=new Host(Path.Combine(output,"profile"))) {
                window.WindowState=FormWindowState.Normal;
                window.StartPosition=FormStartPosition.Manual;
                window.Location=new Point(-6000,10);
                window.ClientSize=new Size(1320,820);
                window.ShowInTaskbar=false;
                Application.Run(window);
            }
            return passed?0:1;
        }

        string TestOutput(string name) {
            if(name!=Path.GetFileName(name)||String.IsNullOrWhiteSpace(name))throw new IOException("Unsafe file name");
            Log("Download "+name);
            if(name=="CancelTest.mcaddon")return null;
            return Path.Combine(output,name);
        }

        async Task ConfigureChecks(CoreWebView2 core) {
            core.Settings.AreDefaultScriptDialogsEnabled=false;
            core.PermissionRequested+=(s,e)=>Log("Permission "+e.PermissionKind);
            core.ScriptDialogOpening+=(s,e)=>{
                Log("Dialog "+e.Message);
                if(!expectFolder&&e.Kind!=CoreWebView2ScriptDialogKind.Beforeunload)dialog=true;
                e.Accept();
            };
            core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
            core.WebResourceRequested+=(s,e)=>{
                Uri u;
                if(Uri.TryCreate(e.Request.Uri,UriKind.Absolute,out u)&&
                   (u.Scheme=="https"||u.Scheme=="http")&&!IsLocal(e.Request.Uri)){
                    blocked++;
                    e.Response=core.Environment.CreateWebResourceResponse(null,403,"Offline","");
                }
            };
            await core.AddScriptToExecuteOnDocumentCreatedAsync(@"
              window.issues=[];
              addEventListener('error',e=>issues.push(e.message+' '+e.filename+':'+e.lineno));
              addEventListener('unhandledrejection',e=>issues.push(String(e.reason)));
              window.nativePicker=typeof window.showDirectoryPicker==='function';
              window.workshopRoot=()=>Array.from(document.body.children).map(e=>e.shadowRoot).find(r=>r?.querySelector('dialog main'));
            ");
        }
        Task<string> JS(string code){return browser.CoreWebView2.ExecuteScriptAsync(code);}
        async Task Snap(string name) {
            using(var file=File.Create(Path.Combine(Path.GetDirectoryName(report),name+".png"))) {
                await browser.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
            }
        }
        async Task Until(string script) {
            for(int i=0;i<200;i++){
                if(await JS("!!("+script+")")=="true")return;
                await Task.Delay(150);
            }
            await Snap("failure");
            throw new Exception(script+" timed out. "+await JS("[document.readyState,window.issues,window.checkResult,document.body?.innerText.slice(0,600),window.workshopRoot?.()?.textContent.slice(-400)]"));
        }
        async Task Step(string label,string code) {
            await JS("window.checkResult='';(async()=>{"+code+"})().then(()=>checkResult='ok',e=>checkResult=String(e)+' '+e.stack);void 0");
            await Until("window.checkResult");
            string result=await JS("checkResult");
            if(result!="\"ok\"")throw new Exception(label+" "+result);
            Log(label+" OK");
        }
        async Task Ready() {
            await Until("window.openWorkshop && document.readyState==='complete' && document.querySelector('#pc-toolbar')");
            Log("Origin, secure context, native picker, integration, locale "+await JS("[location.origin,isSecureContext,nativePicker,BridgeWorkspace.supported,BridgeLocale.code]"));
            await Step("Editor",@"
              window.editor=await (await import('/assets/main-eeb31a7b.js')).A.getApp();
              await editor.projectManager.projectReady.fired;
              if(!isSecureContext || !nativePicker || !BridgeWorkspace.supported || !document.querySelector('#pc-toolbar [data-action=folder]'))throw Error('Folder support unavailable');
            ");
            await Step("Superior Bridge identity",@"
              const bar=document.querySelector('#pc-toolbar'), logo=bar.querySelector('.pc-brand img');
              if(bar.getAttribute('aria-label')!=='Superior Bridge'||bar.querySelector('.pc-brand span').textContent!=='Superior Bridge')throw Error('Unexpected toolbar name');
              await logo.decode();
              if(logo.naturalWidth!==512 || logo.getAttribute('src')!=='/img/superior.png')throw Error('Unexpected toolbar logo');
              if(getComputedStyle(bar.querySelector('[data-action=create]')).backgroundColor!=='rgb(229, 9, 20)')throw Error('Unexpected primary color');
            ");
            await Task.Delay(700);
        }

        async Task Downloaded(string extension) {
            for(int i=0;i<150;i++) {
                var files=Directory.GetFiles(output,"*."+extension);
                if(files.Length==1 && transfers==0 && new FileInfo(files[0]).Length>0) return;
                await Task.Delay(100);
            }
            await Snap("failure");
            Log(await JS("[issues,workshopRoot()?.textContent.slice(-400),window.workshopBusy?.()]"));
            throw new Exception("Download did not finish: "+extension);
        }
        async Task NoErrors(){
            var errors=await JS("window.issues");
            if(dialog||errors!="[]")throw new Exception("Editor error: "+errors);
        }
        // Runs only inside BRIDGE_CHECKS. The chosen project is a fresh
        // directory below this run's output, never the user's workspace.
        async Task CheckDesigner(string project){
            await Step("Open UI Designer on the disposable project",@"
              await SBDesigner.open(editor.project);
              window.studio=document.querySelector('[data-ui-designer]')?.shadowRoot;
              if(!studio?.querySelector('dialog[open] .intro'))throw Error('No template gallery');
              if(studio.querySelector('dialog').offsetWidth<innerWidth-2)throw Error('Desktop dialog rules constrain the Designer');
              window.studioClick=(name,section='.studio')=>{
                const button=[...studio.querySelectorAll(section+' button')].find(b=>b.dataset.action===name&&b.offsetWidth);
                if(!button||button.disabled)throw Error('Designer command unavailable: '+name);
                button.click();
              };
              await document.fonts.ready;
            ");
            await Task.Delay(350);
            await Snap("ui-gallery");
            await Step("Select the HUD template",@"
              studio.querySelector('.cards .sample .thumb.hud').closest('button').click();
              if(BridgePC.closeState()==='ready')throw Error('Designer draft not protected');
            ");
            await Until("studio.querySelector('.sbc-stage [data-id=gem] canvas')?.width===16");
            await Step("Inspect the HUD surface",@"
              const stage=studio.querySelector('.sbc-stage'), gem=stage.querySelector('[data-id=gem]').getBoundingClientRect();
              if(!stage.querySelector('[data-id=meter] canvas')||studio.querySelector('.status.danger'))throw Error('HUD did not load');
              for(let n=0;n<2;n++)stage.dispatchEvent(new WheelEvent('wheel',{deltaY:-225,clientX:gem.x,clientY:gem.y}));
            ");
            await Task.Delay(350);
            await Snap("ui-hud");
            await Step("Review the HUD files","studioClick('Save');");
            await Until("studio.querySelector('.popup .pane')?.textContent.includes('RP/ui/hud.json')");
            await Step("Save the HUD","studioClick('Back up and save','.popup .pane');");
            await Until("!SBDesigner.busy()&&studio.querySelector('.status')?.textContent.includes('RP/ui/hud.json')");
            if(!File.ReadAllText(Path.Combine(project,@"RP\ui\hud.json")).Contains("#exp_progress")||
               !File.Exists(Path.Combine(project,@"RP\textures\ui\sb_gem.png")))throw new IOException("Missing HUD output");
            await Step("Open the shop graph",@"
              studioClick('Interfaces');
              studio.querySelector('.cards .sample .thumb.shop').closest('button').click();
              studioClick('Nodes');
            ");
            await Until("studio.querySelector('.ui-action-graph')?.offsetHeight>0");
            await Task.Delay(350);
            await Snap("ui-nodes");
            await Step("Preview purchase",@"
              studioClick('Nodes');
              studioClick('Preview','.top');
              const balance=()=>studio.querySelector('.surface [data-id=balance]').textContent;
              if(!balance().includes('20'))throw Error('Initial balance');
              studio.querySelector('.surface [data-id=apple] button').click();
              if(!balance().includes('15'))throw Error('Purchase did not update the balance');
            ");
            await Task.Delay(350);
            await Snap("ui-shop");
            await Step("Review generated files","studioClick('Stop','.top');studioClick('Save');");
            await Until("studio.querySelector('.popup .pane')?.textContent.includes('BP/scripts/shop.js')");
            await Step("Save to the test folder","studioClick('Back up and save','.popup .pane');");
            await Until("!SBDesigner.busy()&&studio.querySelector('.status')?.textContent.includes('BP/scripts/shop.js')");
            if(!File.ReadAllText(Path.Combine(project,@"BP\scripts\shop.js")).Contains("minecraft:apple")||
               !File.ReadAllText(Path.Combine(project,@"BP\scripts\main.js")).Contains("shop.js")||
               !File.Exists(Path.Combine(project,@"ui-designer\shop.json")))throw new IOException("Missing shop output");
            await Step("Close UI Designer","if(!SBDesigner.close()||SBStudio.active())throw Error('Editor remained open')");
        }
        async Task Verify(){
            await Ready();
            await Task.Delay(1000);
            await Snap("welcome");
            await CheckTargets();
            await Step("Cancel a native download, block simultaneous saves, then save a Blob",@"
              const cancelled=BridgePC.saveDownload(new Uint8Array([1]),'CancelTest.mcaddon');
              if(BridgePC.closeState()!=='busy')throw Error('Close during Save As');
              const blocked=await BridgePC.saveDownload(new Uint8Array([2]),'ShouldNotSave.mcpack').then(()=>false,()=>true);
              if(!blocked||await cancelled!==false)throw Error('Cancellation not propagated');
              if(!await BridgePC.saveDownload(new Blob(['test bytes']),'SavedTest.mcpack'))throw Error('Save failed');
            ");
            if(transfers!=0||File.Exists(Path.Combine(output,"CancelTest.mcaddon"))||
               File.Exists(Path.Combine(output,"ShouldNotSave.mcpack"))||
               File.ReadAllText(Path.Combine(output,"SavedTest.mcpack"))!="test bytes")
                throw new IOException("Incorrect native save outcome");
            await Step("Create a local project",@"
              await CreationFiles.quick(editor,{name:'Luna',namespace:'luna',author:'Test',scripts:true});
              if(editor.project.name!=='Luna'||!editor.project.isLocal) throw Error('Missing project');
              await editor.project.fileSystem.writeFile('readme.txt','saved in Superior Bridge');
              if(!await BridgePC.saveBackup())throw Error('Could not save');
            ");
            await Downloaded("brproject");
            await Step("Protect an active file write and roll back the version on Save As cancellation",@"
              let release;
              const held=new Promise(resolve=>release=resolve);
              const handle={name:'held',isVirtual:true,idbKey:'hold',
                createWritable:async()=>({write:async()=>held,close:async()=>{}})};
              const writing=editor.fileSystem.write(handle,'data');
              try{
                if(BridgePC.closeState()!=='busy')throw Error('Close during file write');
              }finally{release();await writing}
              const uuid=crypto.randomUUID(),versions={[uuid]:[1,0,1]};
              const before=JSON.stringify(await LiveState.known([uuid]));
              const deliver=name=>LiveState.exportPack(editor.project,true,async tx=>{
                if(BridgePC.closeState()!=='busy')throw Error('Close during compilation');
                tx.versions=versions;
                return new Uint8Array(100);
              },bytes=>LiveState.download(new Blob([bytes]),name));
              if(await deliver('CancelTest.mcaddon')!==false)throw Error('Cancellation not returned');
              if(JSON.stringify(await LiveState.known([uuid]))!==before)throw Error('Version consumed');
              if(!await deliver('CommittedTest.mcpack'))throw Error('Save not returned');
              if((await LiveState.known([uuid]))[uuid].join('.')!=='1.0.1')throw Error('Wrong version');
            ");
            if(new FileInfo(Path.Combine(output,"CommittedTest.mcpack")).Length!=100)
                throw new IOException("Version receipt without a file");
            await Until("document.querySelector('#pc-toolbar .pc-files + #live-status:not([hidden]) + .pc-utility')");
            await Step("Live Sync toolbar",@"
                const icon=document.querySelector('#live-status');
                if(!icon.offsetWidth||!icon.getAttribute('aria-label')||!document.querySelector('#pc-shortcuts').textContent.includes('Ctrl+Alt+M'))
                    throw Error('Missing status or keyboard help');
                icon.click();
            ");
            await Until("document.querySelector('[data-live-panel]')?.shadowRoot?.querySelector('dialog[open] main')?.textContent.includes('Minecraft Preview')");
            await Task.Delay(300);
            await Snap("live-sync");
            await Step("Close Live Sync panel", "if(!LiveSyncUI.close())throw Error('Live Sync panel missing')");
            await Step("Open workshop", "await window.openWorkshop('Proyectos')");
            await Task.Delay(500);
            await Snap("projects");
            await Step("Protect workshop drafts", "if(BridgePC.closeState()==='ready')throw Error('Close guard missing')");
            await Step("Export Bedrock pack",@"
             const node=[...workshopRoot().querySelectorAll('button')].find(e=>e.textContent.includes('.mcaddon'));
             if(!node)throw Error(workshopRoot().textContent.slice(-400));
             node.click();
            ");
            await Downloaded("mcaddon");
            await NoErrors();
            var core=browser.CoreWebView2;
            // Only the second document substitutes the picker. Use a real, disposable
            // NTFS directory with WebView2's own read/write handle implementation.
            core.Settings.IsWebMessageEnabled=true;
            await core.AddScriptToExecuteOnDocumentCreatedAsync(@"
                if(window===window.top){
                    chrome.webview.addEventListener('message',e=>{if(e.additionalObjects?.length)window.chosen=e.additionalObjects[0]});
                    window.showDirectoryPicker=async()=>window.chosen;
                }
            ");
            await JS("window.oldPage=true");
            // Exercise the retry path against the disposable profile without
            // forcing a crash in the installed WebView2 runtime.
            RecoverRenderer(core);
            await Until("!window.oldPage && window.issues");
            await Ready();
            if(!loaded||!retried)throw new Exception("Renderer recovery did not finish");
            Log("Simulated renderer recovery and real document reload OK");
            await Step("Reopen and read",@"
              if(!editor.projectManager.getProject('Luna'))throw Error('Missing saved project');
              await editor.projectManager.selectProject('Luna');
              if((await (await editor.project.fileSystem.readFile('readme.txt')).text())!=='saved in Superior Bridge')throw Error('File changed');
            ");
            await NoErrors();
            string parent=Path.Combine(output,"Chosen");
            Directory.CreateDirectory(parent);
            if(!IsLocal(core.Source))throw new Exception("Unexpected document");
            var handle=core.Environment.CreateWebFileSystemDirectoryHandle(parent,CoreWebView2FileSystemHandlePermission.ReadWrite);
            core.PostWebMessageAsJson("null",new System.Collections.Generic.List<object>{handle});
            await Until("window.chosen && !editor.taskManager.hasRunningTasks");
            expectFolder=true;
            await Step("Connect Windows folder",@"if(!await BridgePC.openFolder()||!BridgeWorkspace.connected)throw Error('Folder not connected');");
            expectFolder=false;
            await Step("Create on disk",@"
                await CreationFiles.quick(editor,{name:'Sol',namespace:'sol',author:'Test',scripts:true});
                if(editor.project.isLocal||editor.project.name!=='Sol')throw Error('Wrong target');
                await editor.project.fileSystem.writeFile('check.txt','Bridge PC');
            ");
            string path=Path.Combine(parent,@"Bridge PC\projects\Sol");
            if(File.ReadAllText(Path.Combine(path,"check.txt"))!="Bridge PC"||
               !File.Exists(Path.Combine(path,@"BP\manifest.json"))||
               !File.Exists(Path.Combine(path,@"RP\manifest.json")))throw new IOException("Missing project on disk");
            await CheckDesigner(path);
            await Step("Open custom block on the disposable project", @"
              await window.openWorkshop('Crear');
              window.blockPanel=document.querySelector('[data-script-workshop]').shadowRoot;
              blockPanel.querySelector('.option').click();
            ");
            await Until("blockPanel.querySelector('.block-scene')?.offsetWidth>0");
            await Step("Name a block and inspect the interactive preview", @"
              const input=blockPanel.querySelector('.block-workbench section input');
              input.value='LunaTest';
              input.dispatchEvent(new Event('input',{bubbles:true}));
              const canvas=blockPanel.querySelector('.block-scene');
              if(canvas.width<64||canvas.height<64)throw Error('Preview did not initialize');
              canvas.focus();
              canvas.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));
            ");
            await Task.Delay(400);
            await Snap("block-preview");
            await Step("Review generated block", "blockPanel.querySelector('.bottom button').click()");
            await Until("!blockPanel.querySelector('.block-scene')&&blockPanel.querySelector('.bottom button')");
            await Snap("block-review");
            await Step("Write block to the isolated workspace", "blockPanel.querySelector('.bottom button').click()");
            await Until("blockPanel.querySelector('.signal')?.textContent==='LunaTest'");
            await Step("Check saved block format and materials", @"
              const doc=await editor.project.fileSystem.readJSON('BP/blocks/lunatest.json');
              const body=doc['minecraft:block'], c=body.components;
              if(doc.format_version!=='1.26.70'||!body.description.identifier.endsWith(':lunatest')||
                 !c['minecraft:geometry']||!c['minecraft:material_instances']['*'].texture)
                throw Error('Missing target, ID or block materials');
            ");
            if(!File.Exists(Path.Combine(path,@"BP\blocks\lunatest.json")))throw new IOException("Missing BP block on disk");
            await Snap("block-saved");
            await NoErrors();
            Log("External requests blocked "+blocked);
            if(blocked>0)throw new Exception("Unexpected network requests");
            Log("PASS");
            passed=true;
            allowClose=true;
            BeginInvoke(new Action(Close));
        }
    }
}
