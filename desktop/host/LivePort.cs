// Superior Bridge, IMe and hirxs. GPL-3.0.
using System;
using System.Diagnostics;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

namespace BridgePC {
    internal sealed partial class Host {
        MinecraftTarget targets;
        readonly SemaphoreSlim liveGate=new SemaphoreSlim(1,1);
        int liveDocument;

        void AttachLiveSync(CoreWebView2 core){
#if BRIDGE_CHECKS
            string roaming=Path.Combine(output,"Roaming"),local=Path.Combine(output,"Local");
            PrepareTargets(roaming,local);
#else
            string roaming=Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
            string local=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
#endif
            targets=new MinecraftTarget(Path.Combine(profile,"minecraft-targets.txt"),roaming,local);
            core.Settings.IsWebMessageEnabled=true;
            core.NavigationStarting+=(s,e)=>liveDocument++;
            // The top-level event receives no iframe messages. Never attach a frame listener.
            core.WebMessageReceived+=(s,e)=>{
                if(!EditorPage(e.Source)||!EditorPage(core.Source))return;
                string message;
                try {message=e.TryGetWebMessageAsString();}catch(ArgumentException){return;}
                if(message==null||!message.StartsWith("SB1\t",StringComparison.Ordinal))return;
                int page=liveDocument;
                // Native prompts must be opened after the WebView callback returns.
                BeginInvoke(new Action(()=>ReceiveTarget(core,message,page)));
            };
        }
        static bool EditorPage(string value) {
            Uri uri;
            return IsLocal(value)&&Uri.TryCreate(value,UriKind.Absolute,out uri)&&uri.AbsolutePath=="/index.html";
        }
        static string Prompt(string code,bool picker){
            var copy=new[]{
                new[]{"Choose com.mojang or a dedicated pack root.","Allow Superior Bridge to read and update packs in this folder? It can also check pack manifests in worlds. This grants access until disconnected."},
                new[]{"Elige com.mojang o una carpeta exclusiva para paquetes.","¿Permitir que Superior Bridge lea y actualice los paquetes de esta carpeta? También podrá consultar los manifiestos de los mundos. El permiso durará hasta que desconectes la carpeta."},
                new[]{"Escolha com.mojang ou uma pasta exclusiva para pacotes.","Permitir que o Superior Bridge leia e atualize pacotes nesta pasta? Também poderá ler os manifestos dos mundos. O acesso termina quando a pasta for desconectada."},
                new[]{"Choisissez com.mojang ou un dossier réservé aux packs.","Autoriser Superior Bridge à lire et mettre à jour les packs de ce dossier et à consulter les manifestes des packs des mondes ? L’accès reste valide jusqu’à la déconnexion."},
                new[]{"Wähle com.mojang oder einen eigenen Ordner für Pakete.","Darf Superior Bridge Pakete in diesem Ordner lesen und aktualisieren und Paketmanifeste in Welten prüfen? Die Erlaubnis gilt, bis die Verbindung getrennt wird."},
                new[]{"Выберите com.mojang или отдельную папку наборов.","Разрешить Superior Bridge читать и обновлять наборы в этой папке, а также проверять манифесты наборов в мирах? Доступ сохранится до отключения."},
                new[]{"请选择 com.mojang 或资源包专用目录。","允许 Superior Bridge 读取和更新此文件夹中的包并检查世界中的包清单吗？断开连接前，此授权将一直有效。"}
            };
            int i=Array.IndexOf(new[]{"en","es","pt","fr","de","ru","zh"},code.Split('-')[0]);
            return copy[Math.Max(0,i)][picker?0:1];
        }
        string SelectRoot(string lang){
#if BRIDGE_CHECKS
            return Path.Combine(output,"custom");
#else
            using(var dialog=new FolderBrowserDialog()){
                dialog.Description=Prompt(lang,true);
                return dialog.ShowDialog(this)==DialogResult.OK ? dialog.SelectedPath : null;
            }
#endif
        }
        object ApproveRoot(string root,string lang){
#if !BRIDGE_CHECKS
            if(MessageBox.Show(this,Prompt(lang,false)+"\n\n"+root,"Minecraft Live Sync",
                MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)
                throw new TargetError("permission");
#endif
            return targets.Approve(root);
        }
        static string EncodeResult(object result){
            return new JavaScriptSerializer {MaxJsonLength=100*1024*1024}.Serialize(result);
        }
        // Fixed fields. No object unmarshalling, shell arguments or untrusted native paths.
        string ExecuteTarget(string[] fields){
            string op=fields[2],id=fields[4],path=fields[5];
            switch(op){
                case "list":return EncodeResult(targets.List());
                case "release":targets.Release(id);return "null";
                case "scan":return EncodeResult(targets.Scan(id));
                case "hashes":return EncodeResult(targets.Hashes(id,path.Split('\n')));
                case "read":
                    var data=targets.Read(id,path);
                    return data==null?"-":Convert.ToBase64String(data);
                case "write":
                    var bytes=fields[7]=="-"?null:Convert.FromBase64String(fields[7]);
                    targets.Write(id,path,fields[6]=="-"?null:fields[6],bytes);
                    return "null";
                case "open":
#if BRIDGE_CHECKS
                    targets.Resolve(id);
#else
                    Process.Start(new ProcessStartInfo(targets.Resolve(id)){UseShellExecute=true,Verb="open"});
#endif
                    return "null";
                default:throw new TargetError("unsafe");
            }
        }
        async void ReceiveTarget(CoreWebView2 core,string message,int page){
            string[] fields=message.Split('\t');
            uint serial;
            if(fields.Length!=8||!UInt32.TryParse(fields[1],out serial))return;
            string prefix="SB1\t"+serial+"\t";
            string result;
            transfers++;
            await liveGate.WaitAsync();
            try {
                if(page!=liveDocument||IsDisposed||!EditorPage(core.Source))return;
                if(message.Length>45*1024*1024)throw new TargetError("unsafe");
                string op=fields[2],lang=fields[3],id=fields[4];
                if(op=="pick"){
                    string path=SelectRoot(lang);
                    result="ok\t"+(path==null?"null":EncodeResult(ApproveRoot(MinecraftTarget.Normalize(path),lang)));
                } else {
                    if(op=="scan"&&!targets.Approved(id))ApproveRoot(targets.Resolve(id,false),lang);
                    if(page!=liveDocument)return;
                    result="ok\t"+await Task.Run(()=>ExecuteTarget(fields));
                }
            } catch(TargetError e){result="error\t"+e.Message;}
              catch(UnauthorizedAccessException){result="error\tpermission";}
              catch(PathTooLongException){result="error\tunsafe";}
              catch(IOException){result="error\tbusy";}
              catch(Exception){result="error\tunsafe";}
            finally {liveGate.Release();transfers--;}
            if(page==liveDocument&&!IsDisposed){
                try {if(EditorPage(core.Source))core.PostWebMessageAsString(prefix+result);}
                catch(InvalidOperationException){ /* The renderer closed. The next preview checks the journal. */ }
            }
        }
    }
}
