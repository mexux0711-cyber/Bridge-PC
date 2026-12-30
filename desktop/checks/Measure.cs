// Test-only WebView2 measurement. Uses the archive's unmodified assets,
// disposable offline profile, production host and a fixed local pack.
using System;
using System.IO;
using System.Diagnostics;
using System.Drawing;
using System.Collections.Generic;
using System.Windows.Forms;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;

namespace BridgePC {
    internal sealed partial class Host {
        static string output;
        static bool passed;
        static readonly Stopwatch timer = new Stopwatch();
        static readonly Dictionary<int,double> cpu=new Dictionary<int,double>();
        static void Log(string s) { File.AppendAllText(Path.Combine(output,"metrics.txt"),s+"\n"); }
        static void RecordFailure(string s){ Log("FAIL "+s); passed=false; }
        static void PrepareTargets(string a,string b){}
        string TestOutput(string name){throw new Exception("Unexpected download");}
        static int RunChecks(string[] args) {
            output=Path.GetFullPath(args[0]);
            Log("WebView2 "+CoreWebView2Environment.GetAvailableBrowserVersionString());
            timer.Start();
            using(var window=new Host(Path.Combine(output,"profile"))){
                window.WindowState=FormWindowState.Normal;
                window.StartPosition=FormStartPosition.Manual;
                window.Location=new Point(-6000,10);
                window.ClientSize=new Size(1320,820);
                window.ShowInTaskbar=false;
                Application.Run(window);
            }
            timer.Stop();
            int active=0;
            for(int n=0;n<50;n++){
                active=0;
                foreach(int pid in cpu.Keys)try{
                    using(var p=Process.GetProcessById(pid))if(p.ProcessName=="msedgewebview2"&&!p.HasExited)active++;
                }catch(ArgumentException){}catch(InvalidOperationException){} // Process exited between lookup and ProcessName.
                if(active==0)break;
                System.Threading.Thread.Sleep(100);
            }
            Log("WebView2 processes still observed after closing: "+active);
            return passed?0:1;
        }
        Task ConfigureChecks(CoreWebView2 core){
            core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
            core.WebResourceRequested+=(s,e)=>{
                Uri u;
                if(Uri.TryCreate(e.Request.Uri,UriKind.Absolute,out u)&&(u.Scheme=="https"||u.Scheme=="http")&&!IsLocal(e.Request.Uri))
                    e.Response=core.Environment.CreateWebResourceResponse(null,403,"Offline","");
            };
            return Task.FromResult(true);
        }
        void Mark(string label) {
            var ids=new HashSet<int>{Process.GetCurrentProcess().Id};
            foreach(var child in browser.CoreWebView2.Environment.GetProcessInfos())ids.Add(child.ProcessId);
            long mem=0;
            foreach(var pid in ids)try{
                using(var p=Process.GetProcessById(pid)){
                    cpu[pid]=p.TotalProcessorTime.TotalMilliseconds;
                    mem+=p.PrivateMemorySize64;
                }
            }catch(ArgumentException){}catch(InvalidOperationException){}
            double total=0;
            foreach(var value in cpu.Values)total+=value;
            Log(label+" "+timer.ElapsedMilliseconds+" "+(mem/1024)+" "+(long)total);
        }
        async Task Step(string label,string code){
            var core=browser.CoreWebView2;
            await core.ExecuteScriptAsync("window.sample='';(async()=>{"+code+"})().then(()=>sample='ok',e=>sample=String(e)+' '+e.stack);void 0");
            for(int i=0;i<900;i++){
                await Task.Delay(50);
                var v=await core.ExecuteScriptAsync("window.sample");
                if(v=="\"ok\""){Mark(label);return;}
                if(v!="\"\""&&v!="null")throw new Exception(v);
            }
            throw new TimeoutException(label);
        }
        async Task Ready(){
            var core=browser.CoreWebView2;
            for(int i=0;i<600;i++){
                if(await core.ExecuteScriptAsync("document.readyState==='complete' && !!window.openWorkshop && !window.oldDoc")=="true"){
                    await Step("ready",@"
                      window.api=await import('/assets/main-eeb31a7b.js');
                      window.editor=await api.A.getApp();
                      await editor.projectManager.projectReady.fired;
                    ");
                    return;
                }
                await Task.Delay(50);
            }
            throw new TimeoutException("startup");
        }
        async Task Verify(){
            Log("Stage cumulative_ms private_KiB sampled_cpu_ms");
            await Ready();
            await Task.Delay(1000);
            Mark("idle");
            await Step("created",@"
              await CreationFiles.quick(editor,{name:'Load',namespace:'measure',author:'QA',scripts:false});
              const fs=editor.project.fileSystem;
              for(const d of ['BP/blocks','RP/textures/blocks'])await fs.getDirectoryHandle(d,{create:true});
              const atlas={texture_name:'atlas.terrain',resource_pack_name:'Load',texture_data:{}};
              const png=MobileArt.png({art:'0088ffff'.repeat(256)},'block');
              for(let i=0;i<64;i++){
                const n='sample_'+i;
                await fs.writeFile('RP/textures/blocks/'+n+'.png',png);
                atlas.texture_data[n]={textures:'textures/blocks/'+n};
              }
              await fs.writeFile('RP/textures/terrain_texture.json',JSON.stringify(atlas));
              for(let i=0;i<400;i++){
                const c={'minecraft:geometry':'minecraft:geometry.full_block',
                  'minecraft:material_instances':{'*':{texture:'sample_'+(i%64),render_method:'opaque'}}};
                const doc={format_version:'1.26.50','minecraft:block':{description:{identifier:'measure:b_'+i},components:c}};
                await fs.writeFile('BP/blocks/b_'+i+'.json',JSON.stringify(doc));
              }
            ");
            await Step("refreshed","await editor.project.refresh()");
            await Step("indexed",@"
              const q=await import('/quality-core.js');
              const model=await q.snapshot(editor.project,{});
              if(model.files.size<464)throw Error('Incomplete project');
              await q.analyze(model,{scripts:false});
            ");
            await Step("compiled",@"
              const bytes=await api.mobileCompile(editor.project);
              if(!(bytes?.length>10000))throw Error('No export');
            ");
            await Step("preview",@"
              await openWorkshop('Crear');
              const panel=document.querySelector('[data-script-workshop]').shadowRoot;
              panel.querySelector('.option').click();
              await new Promise(r=>setTimeout(r,300));
              const canvas=panel.querySelector('.block-scene');
              if(!canvas?.width)throw Error('No preview');
              for(let n=0;n<20;n++)canvas.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
            ");
            await browser.CoreWebView2.ExecuteScriptAsync("window.oldDoc=true");
            browser.CoreWebView2.Reload();
            await Ready();
            await Step("reopen",@"
              await editor.projectManager.selectProject('Load');
              await editor.project.fileSystem.readJSON('BP/blocks/b_399.json');
            ");
            await Task.Delay(1500);
            Mark("settled");
            passed=true;
            allowClose=true;
            BeginInvoke(new Action(Close));
        }
    }
}
