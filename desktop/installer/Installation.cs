// IMe and hirxs · Superior Bridge · GPL-3.0
using Microsoft.Win32;
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Windows.Forms;

namespace BridgePCSetup {
    // Keep all project and WebView data outside this transaction. Never remove
    // whole trees. Only files in the last verified inventory may be replaced.
    internal sealed class Installation {
        const string Key = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\BridgePC";
        const string Index = "BridgePC.inventory";
        const string Header = "BridgePC/1";
        const string App = "BridgePC.exe";
        internal const string Remove = "Uninstall.exe";
        const string Start = "@superior-start", Desktop = "@superior-desktop";
        const string LegacyStart = "@start", LegacyDesktop = "@desktop";
        const string Digest = "BridgePCInventory";
        static readonly string[] Fields = { "DisplayName", "DisplayVersion", "Publisher", "InstallLocation",
            "DisplayIcon", "UninstallString", "NoModify", "NoRepair", "EstimatedSize", Digest };
        static readonly StringComparer Names = StringComparer.OrdinalIgnoreCase;
        readonly string sandbox, parent, inventory, work;
        readonly List<string> temporary = new List<string>();
        readonly Stack<Action> undo = new Stack<Action>();
        internal readonly string Folder;
        internal bool Preserved { get; private set; }

        static string T(string es, string en) { return Setup.Text(es, en); }
        static IOException Invalid() {
            return new IOException(T("No se puede comprobar esta instalación. Se conservan los archivos.",
                "This installation could not be verified. Existing files will be kept."));
        }
        static IOException Occupied(string path) {
            return new IOException(T("Hay un archivo distinto en esta ubicación. Muévelo antes de continuar.",
                "A different file already exists here. Move it before continuing.") + "\n" + path);
        }
        static void NoLink(string path) {
            try {
                if ((File.GetAttributes(path) & FileAttributes.ReparsePoint) != 0) throw Occupied(path);
            } catch (FileNotFoundException) { } catch (DirectoryNotFoundException) { }
        }
        static string Child(string root, string relative) {
            if (String.IsNullOrEmpty(relative) || Path.IsPathRooted(relative)) throw Invalid();
            string path = root;
            foreach (var part in relative.Replace('/', '\\').Split('\\')) {
                if (part.Length == 0 || part.EndsWith(".") || part.EndsWith(" ") ||
                    part.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0) throw Invalid();
                path = Path.Combine(path, part);
                NoLink(path);
            }
            return path;
        }
        internal Installation(string testFolder) {
            if (testFolder != null) {
                var temp = Path.GetFullPath(Path.GetTempPath()).TrimEnd('\\') + "\\";
                var full = Path.GetFullPath(testFolder).TrimEnd('\\');
                if (!Path.IsPathRooted(testFolder) || !full.StartsWith(temp, StringComparison.OrdinalIgnoreCase)) throw Invalid();
                sandbox = Child(temp, full.Substring(temp.Length));
                parent = sandbox;
            } else {
                parent = Child(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs");
            }
            Folder = Child(parent, "BridgePC");
            inventory = Child(Folder, Index);
            work = Child(parent, ".BridgePC-" + Guid.NewGuid().ToString("N"));
        }

        static string Hash(Stream stream) {
            using (var sha = SHA256.Create())
                return BitConverter.ToString(sha.ComputeHash(stream)).Replace("-", "");
        }
        static string Hash(string path) {
            using (var stream = File.OpenRead(path)) return Hash(stream);
        }
        static Dictionary<string, string> Entries() {
            return new Dictionary<string, string>(Names);
        }

        string Registration() {
            if (sandbox != null) {
                var stub = Child(sandbox, "registration.txt");
                return File.Exists(stub) ? File.ReadAllText(stub) : null;
            }
            using (var key = Registry.CurrentUser.OpenSubKey(Key)) {
                if (key == null) return null;
                if (!Names.Equals(key.GetValue("InstallLocation") as string, Folder) ||
                    !(key.GetValue(Digest) is string)) throw Occupied(Key);
                return (string)key.GetValue(Digest);
            }
        }
        // Restrict registry changes to values written by this product. The
        // isolated test uses a file in its own directory instead of HKCU.
        void Register(string hash, long size) {
            if (sandbox != null) {
                string file = Child(sandbox, "registration.txt");
                if (hash == null) File.Delete(file);
                else {
                    string stub = Child(work, "receipt");
                    temporary.Add(stub);
                    File.WriteAllText(stub, hash);
                    if (File.Exists(file)) File.Replace(stub, file, null);
                    else File.Move(stub, file);
                }
                return;
            }
            using (var key = Registry.CurrentUser.CreateSubKey(Key)) {
                var values = Fields.ToDictionary(name => name, name => key.GetValue(name));
                try {
                    if (hash == null) {
                        foreach (var name in Fields) key.DeleteValue(name, false);
                    } else {
                        key.SetValue("DisplayName", "Superior Bridge");
                        key.SetValue("DisplayVersion", Setup.VersionText);
                        key.SetValue("Publisher", "IMe and hirxs");
                        key.SetValue("InstallLocation", Folder);
                        key.SetValue("DisplayIcon", "\"" + Child(Folder, App) + "\",0");
                        key.SetValue("UninstallString", "\"" + Child(Folder, Remove) + "\"");
                        key.SetValue("NoModify", 1);
                        key.SetValue("NoRepair", 1);
                        key.SetValue("EstimatedSize", (int)((size + 1023) / 1024));
                        key.SetValue(Digest, hash);
                    }
                } catch {
                    foreach (var pair in values) {
                        if (pair.Value == null) key.DeleteValue(pair.Key, false);
                        else key.SetValue(pair.Key, pair.Value);
                    }
                    throw;
                }
            }
            if (hash == null) {
                try {
                    using (var key = Registry.CurrentUser.OpenSubKey(Key))
                        if (key != null && key.ValueCount == 0 && key.SubKeyCount == 0)
                            Registry.CurrentUser.DeleteSubKey(Key, false);
                } catch (IOException) { } catch (UnauthorizedAccessException) { }
            }
        }
        Dictionary<string, string> Previous(bool removing) {
            var old = Entries();
            var hash = Registration();
            if (hash == null) {
                if (removing || File.Exists(inventory)) throw Invalid();
                return old;
            }
            if (!File.Exists(inventory) || !Names.Equals(hash, Hash(inventory))) throw Invalid();
            var lines = File.ReadAllLines(inventory, Encoding.UTF8);
            if (lines.Length == 0 || lines[0] != Header) throw Invalid();
            foreach (var line in lines.Skip(1)) {
                if (line.Length < 66 || line[64] != '\t') throw Invalid();
                old.Add(line.Substring(65), line.Substring(0, 64));
            }
            if (!old.ContainsKey(App) || !old.ContainsKey(Remove) || old.ContainsKey(Index)) throw Invalid();
            old.Add(Index, hash);
            return old;
        }

        long Extract(Dictionary<string, string> next) {
            long size = 0;
            var assembly = Assembly.GetExecutingAssembly();
            using (var stream = assembly.GetManifestResourceStream("Payload"))
            using (var checksum = new StreamReader(assembly.GetManifestResourceStream("Checksum"))) {
                if (!Names.Equals(Hash(stream), checksum.ReadToEnd())) throw Invalid();
                stream.Position = 0;
                using (var zip = new ZipArchive(stream, ZipArchiveMode.Read)) {
                    foreach (var entry in zip.Entries) {
                        var name = entry.FullName.Replace('/', '\\');
                        if (name.EndsWith("\\")) continue;
                        if (Names.Equals(name, Index) || IsShortcut(name)) throw Invalid();
                        var target = Child(work, "new\\" + name);
                        Directory.CreateDirectory(Path.GetDirectoryName(target));
                        temporary.Add(target);
                        using (var input = entry.Open())
                        using (var output = File.Open(target, FileMode.CreateNew, FileAccess.Write)) input.CopyTo(output);
                        next.Add(name, Hash(target));
                        size += entry.Length;
                    }
                }
            }
            if (!next.ContainsKey(App) || !next.ContainsKey(Remove) || !next.Keys.Any(k => k.StartsWith("assets\\", StringComparison.OrdinalIgnoreCase))) throw Invalid();
            return size;
        }

        static bool IsShortcut(string name) {
            return Names.Equals(name, Start) || Names.Equals(name, Desktop) ||
                Names.Equals(name, LegacyStart) || Names.Equals(name, LegacyDesktop);
        }
        void Shortcut(string id, bool want, Dictionary<string, string> old, Dictionary<string, string> next) {
            if (!want && !old.ContainsKey(id)) return;
            bool start = id == Start || id == LegacyStart;
            bool legacy = id == LegacyStart || id == LegacyDesktop;
            string root = sandbox != null ? Child(sandbox, start ? "Programs" : "Desktop") :
                Environment.GetFolderPath(start ? Environment.SpecialFolder.Programs : Environment.SpecialFolder.DesktopDirectory);
            if (!Path.IsPathRooted(root)) throw Invalid();
            var path = Child(root, legacy ? "Bridge PC.lnk" : "Superior Bridge.lnk");
            if (File.Exists(path)) {
                string expected;
                if (!old.TryGetValue(id, out expected) || Hash(path) != expected) {
                    if (want && id == Start && !old.ContainsKey(id)) throw Occupied(path);
                    Preserved = true;
                    return;
                }
                if (want) { next.Add(id, expected); return; }
                var saved = File.ReadAllBytes(path);
                File.Delete(path);
                undo.Push(() => { using (var file = File.Open(path, FileMode.CreateNew)) file.Write(saved, 0, saved.Length); });
                return;
            }
            if (!want) return;
            Directory.CreateDirectory(root);
            dynamic shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell", true));
            try {
                dynamic link = shell.CreateShortcut(path);
                try {
                    link.TargetPath = Child(Folder, App);
                    link.WorkingDirectory = Folder;
                    link.Description = "Superior Bridge";
                    link.Save();
                    undo.Push(() => File.Delete(path));
                    next.Add(id, Hash(path));
                } finally { Marshal.FinalReleaseComObject(link); }
            } finally { Marshal.FinalReleaseComObject(shell); }
        }
        void CloseCheck() {
            foreach (var process in Process.GetProcessesByName("BridgePC")) {
                using (process) {
                    string path;
                    try { path = process.MainModule.FileName; }
                    catch (InvalidOperationException) { continue; }
                    catch (System.ComponentModel.Win32Exception) { continue; }
                    if (Names.Equals(path, Child(Folder, App)))
                        throw new IOException(T("Cierra Superior Bridge y vuelve a intentarlo.", "Close Superior Bridge and try again."));
                }
            }
        }
        // Move originals aside on the same volume until the last step succeeds.
        void Move(string source, string target) {
            var directory = Path.GetDirectoryName(target);
            if (!Directory.Exists(directory)) {
                var existing = directory;
                while (!Directory.Exists(existing)) existing = Path.GetDirectoryName(existing);
                if (target.StartsWith(Folder + "\\", StringComparison.OrdinalIgnoreCase))
                    undo.Push(() => Prune(directory, existing));
                Directory.CreateDirectory(directory);
            }
            File.Move(source, target);
            undo.Push(() => File.Move(target, source));
        }
        static void Prune(string path, string stop) {
            while (!Names.Equals(path, stop) && path.StartsWith(stop + "\\", StringComparison.OrdinalIgnoreCase)) {
                try {
                    NoLink(path);
                    if (Directory.Exists(path)) Directory.Delete(path, false);
                } catch (IOException) { break; } catch (UnauthorizedAccessException) { break; }
                path = Path.GetDirectoryName(path);
            }
        }
        internal void Run(bool removing, bool desktop) {
            CloseCheck();
            var old = Previous(removing);
            var next = Entries();
            var obsolete = new List<string>();
            bool cleanup = true;
            Directory.CreateDirectory(work);
            try {
                long size = removing ? 0 : Extract(next);
                foreach (var name in next.Keys) {
                    var existing = Child(Folder, name);
                    if (Directory.Exists(existing) || (File.Exists(existing) && !old.ContainsKey(name))) throw Occupied(existing);
                }
                foreach (var pair in old) {
                    var name = pair.Key;
                    if (IsShortcut(name)) continue;
                    var current = Child(Folder, name);
                    if (!File.Exists(current)) continue;
                    if (Hash(current) != pair.Value) {
                        if (next.ContainsKey(name)) throw Occupied(current);
                        Preserved = true;
                        continue;
                    }
                    obsolete.Add(current);
                }
                foreach (var current in obsolete) {
                    var previous = Child(work, "old\\" + current.Substring(Folder.Length + 1));
                    temporary.Add(previous);
                    Move(current, previous);
                }
                foreach (var name in next.Keys) Move(Child(work, "new\\" + name), Child(Folder, name));
                // Recreate only inventory-owned legacy links under the new name.
                // A customized link is preserved, and rollback restores removed links.
                Shortcut(LegacyStart, false, old, next);
                Shortcut(LegacyDesktop, false, old, next);
                Shortcut(Start, !removing, old, next);
                Shortcut(Desktop, !removing && (desktop || old.ContainsKey(Desktop) || old.ContainsKey(LegacyDesktop)), old, next);
                if (!removing) {
                    var index = Child(work, "inventory");
                    temporary.Add(index);
                    var lines = next.Select(pair => pair.Value + "\t" + pair.Key);
                    File.WriteAllLines(index, new[] { Header }.Concat(lines), new UTF8Encoding(false));
                    Move(index, inventory);
                }
                Register(removing ? null : Hash(inventory), size);
            } catch (Exception error) {
                while (undo.Count > 0) {
                    try { undo.Pop()(); } catch { cleanup = false; }
                }
                if (!cleanup) throw new IOException(error.Message + "\n" +
                    T("Se conservan archivos para su recuperación en ", "Recovery files were kept in ") + work, error);
                throw;
            } finally {
                if (cleanup) {
                    foreach (var file in temporary) {
                        try { File.Delete(file); } catch (IOException) { } catch (UnauthorizedAccessException) { }
                        Prune(Path.GetDirectoryName(file), work);
                    }
                    Prune(work, parent);
                }
            }
            foreach (var file in obsolete) Prune(Path.GetDirectoryName(file), Folder);
            if (removing) Prune(Folder, parent);
        }
    }
}
