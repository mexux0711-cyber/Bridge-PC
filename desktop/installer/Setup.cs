// IMe and hirxs · Superior Bridge · GPL-3.0
using Microsoft.Win32;
using System;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;

[assembly: AssemblyCompany("IMe and hirxs")]
[assembly: AssemblyProduct("Superior Bridge")]
[assembly: AssemblyVersion("0.1.0.1")]
[assembly: AssemblyFileVersion("0.1.0.14")]
[assembly: AssemblyInformationalVersion("0.1.0-beta.1")]
[assembly: AssemblyCopyright("IMe and hirxs · GPL-3.0")]
#if UNINSTALLER
[assembly: AssemblyTitle("Superior Bridge Uninstaller")]
#else
[assembly: AssemblyTitle("Superior Bridge Setup")]
#endif

namespace BridgePCSetup {
    static class Setup {
        internal const string VersionText = "0.1.0-beta.1 r14";
        static readonly bool Spanish = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "es";
        internal static string Text(string es, string en) { return Spanish ? es : en; }

        [StructLayout(LayoutKind.Sequential)]
        struct SystemInfo {
            internal ushort Architecture, Reserved;
            internal uint PageSize;
            internal IntPtr MinimumAddress, MaximumAddress, ProcessorMask;
            internal uint ProcessorCount, ProcessorType, Granularity;
            internal ushort ProcessorLevel, ProcessorRevision;
        }
        [DllImport("kernel32.dll")]
        static extern void GetNativeSystemInfo(out SystemInfo info);

        // Microsoft's Evergreen discovery keys. Never run or download a runtime installer.
        static void Requirements() {
            SystemInfo system;
            GetNativeSystemInfo(out system);
            if (!Environment.Is64BitOperatingSystem || system.Architecture != 9 || Environment.OSVersion.Version.Major < 10)
                throw new NotSupportedException(Text("Se requiere Windows 10 u 11 de 64 bits (x64).", "Windows 10 or 11 (x64) is required."));
            object release = Registry.GetValue(@"HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full", "Release", 0);
            if (Convert.ToInt32(release) < 528040)
                throw new NotSupportedException(Text("Se requiere .NET Framework 4.8.", ".NET Framework 4.8 is required."));
            const string client = @"\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
            foreach (var prefix in new[] { @"HKEY_LOCAL_MACHINE\SOFTWARE\WOW6432Node", @"HKEY_CURRENT_USER\Software" }) {
                Version version;
                if (Version.TryParse(Registry.GetValue(prefix + client, "pv", null) as string, out version)
                    && version > new Version(0, 0, 0, 0)) return;
            }
            throw new NotSupportedException(Text(
                "Falta Microsoft Edge WebView2 Runtime. Instala el entorno Evergreen de Microsoft y vuelve a intentarlo.",
                "Microsoft Edge WebView2 Runtime is missing. Install the Evergreen Runtime from Microsoft and try again."));
        }

#if UNINSTALLER
        static int StartUninstall(Installation installation) {
            if (!String.Equals(Application.ExecutablePath, Path.Combine(installation.Folder, Installation.Remove),
                StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException(Text("Usa el desinstalador de la copia instalada.", "Run the uninstaller from the installed copy."));
            // Hand off to a small temporary copy so Windows releases Uninstall.exe.
            var helper = Path.Combine(Path.GetTempPath(), "BridgePC-remove-" + Guid.NewGuid().ToString("N") + ".exe");
            File.Copy(Application.ExecutablePath, helper, false);
            try {
                using (Process.Start(new ProcessStartInfo(helper, "--remove") {
                    UseShellExecute = false, WorkingDirectory = Path.GetTempPath()
                })) { }
                return 0;
            } catch { File.Delete(helper); throw; }
        }
#endif

        [STAThread]
        static int Main(string[] args) {
            bool isolated = args.Length == 2 && (args[0] == "--test-install" || args[0] == "--test-uninstall");
            bool silent = isolated;
            bool removing = isolated && args[0] == "--test-uninstall";
#if UNINSTALLER
            if (isolated && !removing) return 2;
            if (!isolated && args.Length > 0) {
                if (args.Length != 1 || args[0] != "--remove" ||
                    !String.Equals(Path.GetDirectoryName(Application.ExecutablePath), Path.GetTempPath().TrimEnd('\\'), StringComparison.OrdinalIgnoreCase)) return 2;
                removing = true;
            }
#else
            if (!isolated && args.Length > 0) {
                if (args.Length != 1 || args[0] != "--silent") return 2;
                silent = true;
            }
#endif
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            try {
                var install = new Installation(isolated ? args[1] : null);
#if UNINSTALLER
                if (!removing) return StartUninstall(install);
#endif
                if (!removing) Requirements();
                bool created;
                using (var mutex = new Mutex(true, isolated ? null : @"Local\BridgePC.Setup", out created)) {
                    if (!created) throw new InvalidOperationException(Text("La instalación ya está abierta.", "Setup is already open."));
                    if (silent) {
                        install.Run(removing, isolated);
                        return 0;
                    }
                    using (var form = new SetupForm(install, removing)) {
                        Application.Run(form);
                        return form.Result;
                    }
                }
            } catch (Exception error) {
                if (silent) Console.Error.WriteLine(error.Message);
                else MessageBox.Show(error.Message, "Superior Bridge", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return error is NotSupportedException ? 4 : 1;
            }
        }
    }

    sealed class SetupForm : Form {
        readonly Installation install;
        readonly bool removing;
        readonly Label message, title;
        readonly CheckBox desktop;
        readonly Button accept, cancel;
        readonly ProgressBar progress;
        bool busy, finished;
        internal int Result = 3;

        static string T(string es, string en) { return Setup.Text(es, en); }
        public SetupForm(Installation installation, bool remove) {
            install = installation;
            removing = remove;
            string action = remove ? T("Desinstalar", "Uninstall") : T("Instalar", "Install");
            Text = action + " Superior Bridge";
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            AutoScaleDimensions = new SizeF(96, 96);
            AutoScaleMode = AutoScaleMode.Dpi;
            Font = new Font("Segoe UI", 10);
            StartPosition = FormStartPosition.CenterScreen;
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            ClientSize = new Size(508, 306);
            BackColor = Color.White;
            var primary = Color.FromArgb(229, 9, 20);
            var logo = new PictureBox { Left = 24, Top = 27, Width = 38, Height = 38,
                Image = Icon.ToBitmap(), SizeMode = PictureBoxSizeMode.Zoom };
            title = new Label { Text = Text, Font = new Font("Segoe UI", 15, FontStyle.Bold),
                Left = 74, Top = 16, Width = 408, Height = 34 };
            var version = new Label { Left = 76, Top = 50, Width = 409, Height = 24,
                Text = Setup.VersionText + "    ·    Windows x64    ·    IMe & hirxs", ForeColor = Color.DimGray };
            message = new Label { Left = 24, Top = 87, Width = 458, Height = 52, Text = remove ?
                T("Se quitarán la aplicación y sus accesos directos. Tus proyectos, plantillas y preferencias se conservarán.",
                  "The app and its shortcuts will be removed. Your projects, templates and preferences will be kept.") :
                T("Disponible solo para tu cuenta de Windows. Encontrarás Superior Bridge en el menú Inicio.",
                  "Install for your Windows account only. Find Superior Bridge in the Start menu.") };
            var path = new TextBox { Left = 24, Top = 142, Width = 458, Text = install.Folder, ReadOnly = true, TabStop = false };
            desktop = new CheckBox { Left = 24, Top = 182, Width = 458, Height = 30, Visible = !remove,
                Text = T("Crear un acceso directo en el escritorio", "Create a desktop shortcut") };
            progress = new ProgressBar { Left = 24, Top = 188, Width = 458, Height = 10, Visible = false,
                Style = ProgressBarStyle.Marquee };
            accept = new Button { Left = 344, Top = 244, Width = 138, Height = 38, Text = action,
                BackColor = primary, ForeColor = Color.White, FlatStyle = FlatStyle.Flat };
            accept.FlatAppearance.BorderSize = 0;
            accept.FlatAppearance.MouseOverBackColor = Color.FromArgb(160, 0, 18);
            accept.FlatAppearance.MouseDownBackColor = accept.FlatAppearance.MouseOverBackColor;
            cancel = new Button { Left = 206, Top = 244, Width = 128, Height = 38, Text = T("Cancelar", "Cancel") };
            Controls.AddRange(new Control[] { logo, title, version, message, path, desktop, progress, accept, cancel });
            AcceptButton = accept;
            CancelButton = cancel;
            cancel.Click += delegate { Close(); };
            accept.Click += delegate { if (finished) Close(); else StartWork(); };
            FormClosing += delegate(object sender, FormClosingEventArgs e) { e.Cancel = busy; };
        }
        void StartWork() {
            busy = true;
            bool shortcut = desktop.Checked;
            desktop.Visible = cancel.Enabled = accept.Enabled = false;
            progress.Visible = true;
            message.Text = removing ? T("Quitando Superior Bridge…", "Removing Superior Bridge…") :
                T("Verificando e instalando la aplicación…", "Verifying and installing the app…");
            var worker = new Thread(new ThreadStart(delegate {
                Exception failure = null;
                try { install.Run(removing, shortcut); }
                catch (Exception error) { failure = error; }
                BeginInvoke(new Action(() => Complete(failure)));
            }));
            worker.SetApartmentState(ApartmentState.STA);
            worker.Start();
        }
        void Complete(Exception failure) {
            busy = false;
            finished = true;
            Result = failure == null ? 0 : 1;
            accept.Enabled = true;
            cancel.Visible = progress.Visible = false;
            accept.Text = T("Cerrar", "Close");
            if (failure != null) {
                title.Text = T("No se pudo completar la operación", "Operation failed");
                message.Text = T("Revisa el mensaje y vuelve a intentarlo.", "Review the message and try again.");
                MessageBox.Show(this, failure.Message, "Superior Bridge", MessageBoxButtons.OK, MessageBoxIcon.Error);
            } else {
                title.Text = removing ? T("Superior Bridge desinstalado", "Superior Bridge uninstalled") : T("Superior Bridge instalado", "Superior Bridge installed");
                message.Text = removing ? T("Tus proyectos y preferencias se han conservado.", "Your projects and preferences have been kept.") :
                    T("Ya puedes abrir Superior Bridge desde el menú Inicio.", "You can now open Superior Bridge from the Start menu.");
                if (install.Preserved) message.Text += T(" Se conservaron los archivos modificados.", " Modified files were kept.");
            }
            accept.Focus();
        }
    }
}
