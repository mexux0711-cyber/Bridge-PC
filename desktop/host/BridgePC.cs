// Superior Bridge, IMe and hirxs. GPL-3.0.
using System;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Reflection;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Superior Bridge")]
[assembly: AssemblyProduct("Superior Bridge")]
[assembly: AssemblyCompany("IMe and hirxs")]
[assembly: AssemblyVersion("0.1.0.1")]
[assembly: AssemblyFileVersion("0.1.0.17")]
[assembly: AssemblyInformationalVersion("0.1.0-beta.1")]

namespace BridgePC {
    internal sealed partial class Host : Form {
        const string VirtualDomain = "bridgepc.example";
        const string Home = "https://" + VirtualDomain + "/";
        readonly WebView2 browser = new WebView2();
        readonly string profile;
        bool checking, allowClose, loaded, retried;
        int transfers;

        static string Say(string en, string es, string pt) {
            string lang = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName;
            return lang=="es" ? es : lang=="pt" ? pt : en;
        }

        Host(string root) {
            profile=root;
            Text="Superior Bridge";
            Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            StartPosition=FormStartPosition.CenterScreen;
            var area=Screen.FromPoint(Cursor.Position).WorkingArea;
            MinimumSize=new Size(Math.Min(900,area.Width),Math.Min(600,area.Height));
            Size=new Size(Math.Min(1380,area.Width),Math.Min(900,area.Height));
            WindowState=FormWindowState.Maximized;
            BackColor=Color.FromArgb(29,30,32);
            browser.Dock=DockStyle.Fill;
            browser.DefaultBackgroundColor=BackColor;
            Controls.Add(browser);
            Shown+=Launch;
            FormClosing+=ClosingWindow;
        }

        [STAThread]
        static int Main(string[] args) {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
#if BRIDGE_CHECKS
            return RunChecks(args);
#else
            string root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"BridgePC","WebView2");
            bool owner;
            using(var mutex=new Mutex(true,@"Local\IMe.BridgePC.Desktop",out owner)) {
                if(!owner){
                    MessageBox.Show(Say("Superior Bridge is already running.","Superior Bridge ya está abierto.","Superior Bridge já está aberto."),"Superior Bridge");
                    return 0;
                }
                using(var window=new Host(root)) Application.Run(window);
            }
            return 0;
#endif
        }

        async void Launch(object sender, EventArgs args) {
            try {
                string assets=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"assets");
                if(!File.Exists(Path.Combine(assets,"index.html")))throw new FileNotFoundException("assets/index.html");
                Directory.CreateDirectory(profile);
                var environment=await CoreWebView2Environment.CreateAsync(null,profile);
                await browser.EnsureCoreWebView2Async(environment);
                var core=browser.CoreWebView2;
                core.Settings.AreHostObjectsAllowed=false;
                AttachLiveSync(core);
                core.Settings.IsStatusBarEnabled=false;
                core.Settings.IsSwipeNavigationEnabled=false;
                // Browser refresh and navigation shortcuts can bypass the close guard.
                core.Settings.AreBrowserAcceleratorKeysEnabled=false;
                core.Settings.IsBuiltInErrorPageEnabled=false;
                core.Settings.IsPasswordAutosaveEnabled=false;
                core.Settings.IsGeneralAutofillEnabled=false;
                core.SetVirtualHostNameToFolderMapping(VirtualDomain,assets,CoreWebView2HostResourceAccessKind.Deny);
                core.NavigationStarting+=(s,e)=>{
                    if(!IsLocal(e.Uri)){
                        e.Cancel=true;
                        if(e.IsUserInitiated) OpenExternal(e.Uri);
                    }
                };
                core.NewWindowRequested+=(s,e)=>{
                    e.Handled=true;
                    if(e.IsUserInitiated)OpenExternal(e.Uri);
                };
                core.DocumentTitleChanged+=(s,e)=>{
                    string title=core.DocumentTitle;
                    Text=String.IsNullOrWhiteSpace(title) ? "Superior Bridge" :
                        title.Contains("Superior Bridge") ? title : "Superior Bridge  ·  "+title;
                };
                // Every export still needs a separate Windows Save As confirmation.
                core.PermissionRequested+=(s,e)=>{
                    if(e.PermissionKind==CoreWebView2PermissionKind.MultipleAutomaticDownloads&&IsLocal(e.Uri)&&IsLocal(core.Source)){
                        e.SavesInProfile=false;
                        e.State=CoreWebView2PermissionState.Allow;
                    }
                };
                core.DownloadStarting+=Download;
                core.WindowCloseRequested+=(s,e)=>BeginInvoke(new Action(Close));
                core.NavigationCompleted+=(s,e)=>{
                    if(e.IsSuccess)loaded=true;
                    else if(!loaded&&e.WebErrorStatus!=CoreWebView2WebErrorStatus.OperationCanceled)
                        Fail("WebView2: "+e.WebErrorStatus);
                };
                core.ProcessFailed+=(s,e)=>{
                    if(e.ProcessFailedKind==CoreWebView2ProcessFailedKind.RenderProcessExited){
                        if(!allowClose&&!IsDisposed)BeginInvoke(new Action(()=>RecoverRenderer(core)));
                    }else if(e.ProcessFailedKind==CoreWebView2ProcessFailedKind.BrowserProcessExited)
                        Fail(e.ProcessFailedKind.ToString());
                };
#if BRIDGE_CHECKS
                await ConfigureChecks(core);
#endif
                core.Navigate(Home+"index.html");
                browser.Focus();
#if BRIDGE_CHECKS
                await Verify();
#endif
            } catch(WebView2RuntimeNotFoundException) {
                Fail(Say("Install the Microsoft Edge WebView2 Evergreen Runtime.","Instala Microsoft Edge WebView2 Evergreen Runtime.","Instale o Microsoft Edge WebView2 Evergreen Runtime.")+
                     "\nhttps://developer.microsoft.com/microsoft-edge/webview2/");
            } catch(Exception error) {
                Fail(error.ToString());
            }
        }

        static bool IsLocal(string address) {
            Uri u;
            return Uri.TryCreate(address,UriKind.Absolute,out u)&&u.Scheme==Uri.UriSchemeHttps&&u.Host==VirtualDomain&&u.IsDefaultPort;
        }

        void OpenExternal(string address) {
            Uri u;
            if(!Uri.TryCreate(address,UriKind.Absolute,out u)||u.Scheme!=Uri.UriSchemeHttps||IsLocal(address))return;
            BeginInvoke(new Action(()=>{
                try { Process.Start(new ProcessStartInfo(u.AbsoluteUri){UseShellExecute=true}); }
                catch(Exception ex) { MessageBox.Show(this,ex.Message,"Superior Bridge"); }
            }));
        }

        void Fail(string message) {
            if(allowClose||IsDisposed)return;
            allowClose=true;
#if BRIDGE_CHECKS
            RecordFailure(message);
#else
            MessageBox.Show(this,message,"Superior Bridge",MessageBoxButtons.OK,MessageBoxIcon.Error);
#endif
            BeginInvoke(new Action(Close));
        }

        void RecoverRenderer(CoreWebView2 core){
            if(allowClose||IsDisposed)return;
            string message=Say("The editor stopped. Unsaved changes may be lost.",
                "El editor se detuvo. Es posible que se hayan perdido cambios sin guardar.",
                "O editor parou. Alterações não salvas podem ter sido perdidas.");
            if(retried||!loaded||transfers!=0){Fail(message);return;}
            retried=true;
#if !BRIDGE_CHECKS
            if(MessageBox.Show(this,message+"\n"+Say("Reopen your saved workspace?",
                "¿Volver a abrir tu espacio de trabajo guardado?",
                "Reabrir seu espaço de trabalho salvo?"),"Superior Bridge",
                MessageBoxButtons.YesNo,MessageBoxIcon.Warning,MessageBoxDefaultButton.Button2)!=DialogResult.Yes){
                allowClose=true;
                Close();
                return;
            }
#endif
            if(allowClose||IsDisposed)return;
            loaded=false;
            try {core.Reload();}
            catch(Exception ex){Fail(ex.Message);}
        }

        async void ClosingWindow(object sender,FormClosingEventArgs args) {
            if(allowClose||!loaded||args.CloseReason==CloseReason.WindowsShutDown)return;
            args.Cancel=true;
            if(checking)return;
            checking=true;
            try {
                string state="";
                try {
                    var query=browser.CoreWebView2.ExecuteScriptAsync("window.BridgePC?.closeState()");
                    if(await Task.WhenAny(query,Task.Delay(1800))==query)state=await query;
                } catch(Exception) { state=""; }
                if(allowClose||IsDisposed||!loaded)return;
                if(state=="\"busy\""||transfers!=0){
                    MessageBox.Show(this,Say("Finish the file operation before closing.","Espera a que termine la operación antes de cerrar.","Aguarde a conclusão da operação antes de fechar."),"Superior Bridge");
                    return;
                }
                if(state!="\"ready\""&&MessageBox.Show(this,Say("Unsaved changes may be lost. Close anyway?",
                    "Podrías perder cambios sin guardar. ¿Cerrar de todos modos?",
                    "Alterações não salvas podem ser perdidas. Fechar mesmo assim?"),"Superior Bridge",
                    MessageBoxButtons.YesNo,MessageBoxIcon.Warning,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;
                allowClose=true;
                BeginInvoke(new Action(Close));
            } finally { checking=false; }
        }

        void Download(object sender,CoreWebView2DownloadStartingEventArgs e){
            var operation=e.DownloadOperation;
            if(!IsLocal(browser.CoreWebView2.Source)||!(operation.Uri.StartsWith("blob:"+Home,StringComparison.Ordinal)||IsLocal(operation.Uri))){
                e.Cancel=true;return;
            }
            var deferral=e.GetDeferral();
            e.Handled=true;
            transfers++;
            // Correlate only with a pending Blob from the same editor document.
            // No file path or file contents cross this channel.
            var core=browser.CoreWebView2;
            int page=liveDocument;
            string uri=operation.Uri;
            Action<string> notify=state=>{
                if(!uri.StartsWith("blob:"+Home,StringComparison.Ordinal)||page!=liveDocument||IsDisposed)return;
                try {if(EditorPage(core.Source))core.PostWebMessageAsString("SBD1\t"+uri+"\t"+state);}
                catch(InvalidOperationException){}
            };
            notify("start");
            BeginInvoke(new Action(async ()=>{
                bool started=false;
                DownloadFile file=null;
                try {
                    string name=Path.GetFileName(e.ResultFilePath);
                    string destination;
                    var serializer=new System.Web.Script.Serialization.JavaScriptSerializer();
                    string proof=serializer.Deserialize<string>(await core.ExecuteScriptAsync(
                        "window.BridgePC?.downloadProof?.("+serializer.Serialize(uri)+")"));
                    if(String.IsNullOrEmpty(proof)||page!=liveDocument||!EditorPage(core.Source))throw new IOException();
#if BRIDGE_CHECKS
                    destination=TestOutput(name);
                    if(destination==null){e.Cancel=true;notify("cancel");return;}
#else
                    using(var dialog=new SaveFileDialog()){
                        dialog.FileName=name;
                        dialog.Filter=Say("All files","Todos los archivos","Todos os arquivos")+" (*.*)|*.*";
                        dialog.AddExtension=false;
                        dialog.RestoreDirectory=true;
                        dialog.OverwritePrompt=true;
                        if(dialog.ShowDialog(this)!=DialogResult.OK){e.Cancel=true;notify("cancel");return;}
                        destination=dialog.FileName;
                    }
#endif
                    file=await Task.Run(()=>new DownloadFile(destination));
                    if(page!=liveDocument||!EditorPage(core.Source))throw new IOException();
                    e.ResultFilePath=file.Stage;
                    EventHandler<object> changed=null;
                    changed=async (s,ev)=>{
                        if(operation.State==CoreWebView2DownloadState.InProgress)return;
                        operation.StateChanged-=changed;
                        string failure=null;
                        try {
                            if(operation.State!=CoreWebView2DownloadState.Completed)
                                throw new IOException(operation.InterruptReason.ToString());
                            if(page!=liveDocument||!EditorPage(core.Source))throw new IOException();
                            long size=operation.BytesReceived;
                            await Task.Run(()=>file.Commit(proof,size));
                        } catch(Exception ex) {failure=ex.Message;}
                        finally {file.Cleanup();transfers--;}
                        notify(failure==null?"saved":"error");
                        if(failure!=null&&!IsDisposed)BeginInvoke(new Action(()=>DownloadError(failure)));
                    };
                    operation.StateChanged+=changed;
                    started=true;
                } catch(Exception ex) { e.Cancel=true;notify("error");DownloadError(ex.Message); }
                finally { if(!started){if(file!=null)file.Cleanup();transfers--;}deferral.Complete(); }
            }));
        }

        void DownloadError(string error){
#if BRIDGE_CHECKS
            Fail(error);
#else
            MessageBox.Show(this,Say("Could not save the file.","No se pudo guardar el archivo.","Não foi possível salvar o arquivo.")+"\n"+error,"Superior Bridge");
#endif
        }
    }

    // Always stage on the selected volume. Never delete a destination as a
    // fallback when its filesystem cannot perform an atomic replacement.
    internal sealed class DownloadFile {
        readonly string destination,previous;
        internal readonly string Stage;
        internal DownloadFile(string target) {
            destination=Path.GetFullPath(target);
            previous=File.Exists(destination)?Proof(destination):null;
            Stage=Path.Combine(Path.GetDirectoryName(destination),".sb-"+Guid.NewGuid().ToString("N")+".tmp");
            if(File.Exists(Stage))throw new IOException();
        }
        internal static string Proof(string path) {
            if((File.GetAttributes(path)&FileAttributes.ReparsePoint)!=0)throw new IOException();
            using(var input=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.Read))
            using(var sha=System.Security.Cryptography.SHA256.Create()){
                var result=new System.Text.StringBuilder(input.Length.ToString(System.Globalization.CultureInfo.InvariantCulture)+":");
                var data=new byte[Math.Min(4194304L,input.Length)];
                while(input.Position<input.Length){
                    int n=0;
                    while(n<data.Length&&input.Position<input.Length){
                        int got=input.Read(data,n,data.Length-n);
                        if(got==0)throw new EndOfStreamException();
                        n+=got;
                    }
                    result.Append(BitConverter.ToString(sha.ComputeHash(data,0,n)).Replace("-","").ToLowerInvariant());
                }
                return result.ToString();
            }
        }
        internal void Commit(string expected,long size) {
            if(new FileInfo(Stage).Length!=size)throw new IOException();
            string incoming=Proof(Stage);
            // An ordinary user-initiated link has no pending Blob receipt.
            if(expected!="-"&&expected!=incoming)throw new IOException();
            if(previous==null){
                File.Move(Stage,destination);
                return;
            }
            if(Proof(destination)!=previous)throw new IOException();
            string displaced=Stage+".old";
            File.Replace(Stage,destination,displaced);
            // Check the actual displaced bytes too. If another application
            // edited the original just before replacement, put them back.
            if(Proof(displaced)!=previous){
                if(Proof(destination)==incoming)File.Replace(displaced,destination,null);
                throw new IOException();
            }
            try{File.Delete(displaced);}catch(IOException){}catch(UnauthorizedAccessException){}
        }
        internal void Cleanup() {
            try{File.Delete(Stage);}catch(IOException){}catch(UnauthorizedAccessException){}
        }
    }
}
