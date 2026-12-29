using System;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Windows.Forms;

namespace SuperiorBridge
{
    internal static class Checks
    {
        static int count;
        static readonly Check English = new Check(false);
        static readonly Check Spanish = new Check(true);

        static void Verify(bool pass, string check)
        {
            if (!pass) throw new InvalidOperationException(check);
            count++;
        }

        static string Run(string fixture, string serial, int status, bool logs = false, bool owner = true)
        {
            File.WriteAllText("queries.log", "");
            Environment.SetEnvironmentVariable("SB_CHECK_FIXTURE", fixture);
            string text;
            int actual = English.Report(Path.GetFullPath("adb.exe"), serial, owner, logs, out text);
            Verify(actual == status, "Unexpected exit for " + fixture);
            Verify(!text.Contains("SENSITIVE") && !text.Contains("999"), "Private data in report");
            string[] commands = File.ReadAllLines("queries.log");
            bool blocked = status != 0 && fixture != "gone";
            Verify(commands.Length == (!owner ? 0 : blocked ? 1 : logs ? 10 : 9), "Unexpected command count");
            if (owner)
            {
                Verify(commands[0] == "devices -l", "Must check devices first");
                Verify(commands.Skip(1).All(c => c.StartsWith("-t 81 shell getprop ro.") ||
                    c.StartsWith("-t 81 shell dumpsys -t 5 package ") || c == "-t 81 shell dumpsys -t 5 webviewupdate" ||
                    c == "-t 81 shell df -k /data" || c == "-t 81 shell getconf PAGE_SIZE" ||
                    c == "-t 81 shell am get-current-user" ||
                    (logs && c == "-t 81 logcat -d -b system -t 300 -s PackageManager PackageInstaller PackageInstallerSession")),
                    "Unexpected command or target");
            }
            return text;
        }

        [STAThread]
        static void Main()
        {
            const string selected = "SENSITIVE-serial";
            foreach (string code in English.Codes)
            {
                string en = English.Explain("Failure [" + code + ": SENSITIVE]");
                Verify(en.StartsWith(code + Environment.NewLine) && !en.Contains("SENSITIVE"), "English explanation");
                Verify(Spanish.Explain(code) != en, "Spanish explanation");
            }
            Verify(English.Codes.Length == 58, "Code coverage");
            const string shortage = "SENSITIVE java.io.IOException: Requested internal only, but not enough space";
            Verify(English.Explain(shortage).Contains("installation space"), "API 36 session exception");
            Verify(Spanish.Explain(shortage).Contains("Falta espacio"), "Spanish storage message");
            Verify(!English.Explain(shortage).Contains("INSTALL_FAILED_"), "Do not invent a status");
            Verify(!Spanish.Explain(shortage).Contains("SENSITIVE"), "Storage message redaction");
            Verify(!English.Explain("INSTALL_FAILED_SENSITIVE").Contains("SENSITIVE"), "Unknown code");
            Verify(English.Explain("App not installed").Contains("cannot identify"), "Generic message");
            Run("no consent", selected, 2, false, false);
            Run("locked", selected, 3);
            Run("old", selected, 3);
            Run("many", null, 3);
            Run("one", "missing", 3);
            Run("gone", selected, 3);
            string report = Run("many", selected, 0, true);
            foreach (string expected in new [] { "Android API · 36", "16384 B", "4 MiB", "arm64-v8a, armeabi-v7a",
                "versionCode 17", "Higher than Beta 15", "not marked as installed", "marked installed · 1",
                "Archive metadata", "owned by Superior Bridge", "provider listed", "INSTALL_FAILED_UPDATE_INCOMPATIBLE" })
                Verify(report.Contains(expected), "Missing " + expected);
            Verify(!report.Contains("INSTALL_FAILED_CONFLICTING_PROVIDER") && !report.Contains("INSTALL_FAILED_USER_RESTRICTED"), "Mismatched log");
            Verify(Run("below", selected, 0).Contains("needs Android 8.0"), "Older SDK");
            Verify(Run("installed", null, 0).Contains("Active profile · installed"), "Active profile");
            Verify(Run("absent", null, 0).Contains("No visible package record"), "Wrong flavor matched");
            Verify(Run("conflict", null, 0).Contains("possible conflict"), "Provider conflict");

            Application.EnableVisualStyles();
            using (var form = new Window())
            {
                Control table = form.Controls[0];
                form.Controls.Remove(table); // Render the panel off-screen without a hidden parent.
                table.BackColor = form.BackColor;
                table.ForeColor = form.ForeColor;
                table.Font = form.Font;
                var language = table.Controls.OfType<CheckBox>().Single(c => c.Text == "Español");
                foreach (bool es in new [] {false, true})
                {
                    language.Checked = es;
                    Verify(!table.Controls.OfType<Button>().Single(c => c.Text.Contains("adb.exe")).Enabled, "GUI must demand consent");
                    Verify(table.Controls.OfType<ComboBox>().Single().Items.Count == English.Codes.Length, "Missing GUI entries");
                    table.CreateControl();
                    using (var frame = new Bitmap(table.Width, table.Height))
                    {
                        table.DrawToBitmap(frame, table.ClientRectangle);
                        frame.Save(es ? "window-es.png" : "window-en.png", System.Drawing.Imaging.ImageFormat.Png);
                    }
                    var code = table.Controls.OfType<ComboBox>().Single();
                    code.Text = "INSTALL_FAILED_INVALID_APK";
                    table.Controls.OfType<Button>().Single(c => c.Text.StartsWith(es ? "Explicar" : "Explain")).PerformClick();
                    Verify(table.Controls.OfType<TextBox>().Single().Text == (es ? Spanish : English).Explain("INSTALL_FAILED_INVALID_APK"), "GUI explanation");
                    var owner = table.Controls.OfType<CheckBox>().Single(c => c.Text.StartsWith(es ? "El propietario" : "The owner"));
                    owner.Checked = true;
                    Verify(table.Controls.OfType<Button>().Single(c => c.Text.Contains("adb.exe")).Enabled, "GUI consent");
                    owner.Checked = false;
                }
                form.Controls.Add(table);
            }
            Console.WriteLine("{0} checks passed, {1} bilingual installer codes, simulated ADB and offline WinForms smoke.", count, English.Codes.Length);
        }
    }
}
