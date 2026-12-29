// Also built with Windows' .NET Framework compiler. Keep this file C# 5 compatible.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;

namespace SuperiorBridge
{
    internal sealed class Check
    {
        const string Package = "app.ime.bridgemobile";
        const string Authority = Package + ".deploy";
        const int MinimumApi = 26;
        const int Beta15Code = 16;
        static readonly Regex Code = new Regex(@"\bINSTALL_(?:FAILED|PARSE_FAILED)_[A-Z0-9_]{1,80}\b");
        readonly Dictionary<string, string> reasons = new Dictionary<string, string>();
        readonly bool spanish;

        internal Check(bool es)
        {
            spanish = es;
            Add("UPDATE_INCOMPATIBLE",
                "The installed copy may use another signing certificate. Check every profile and use an update from the same publisher. Back up projects before asking support.",
                "La copia instalada puede tener otra firma. Revisa los perfiles y usa una actualización del mismo distribuidor. Haz una copia de tus proyectos antes de pedir ayuda.");
            Add("VERSION_DOWNGRADE PERMISSION_MODEL_DOWNGRADE SANDBOX_VERSION_DOWNGRADE",
                "Android rejected an older version or permission model. Compare version codes. Use a compatible newer release.",
                "Android rechazó una versión o un modelo de permisos anterior. Compara los códigos de versión y usa una actualización compatible.");
            Add("INVALID_APK BAD_SIGNATURE BAD_DEX_METADATA",
                "Android rejected the package. Compare the file size and SHA-256 with the official release. Download the complete APK again if they differ.",
                "Android rechazó el paquete. Compara el tamaño y SHA-256 con la versión oficial. Vuelve a descargar la APK completa si difieren.");
            Add("NO_MATCHING_ABIS CPU_ABI_INCOMPATIBLE MULTI_ARCH_NOT_MATCH_ALL_NATIVE_ABIS",
                "Native code does not match this phone. Superior Bridge uses a universal APK. Check that the reported error belongs to this APK and verify its SHA-256.",
                "El código nativo es incompatible con el teléfono. Superior Bridge usa una APK universal. Verifica que el error corresponda a esta APK y revisa su SHA-256.");
            Add("INSUFFICIENT_STORAGE",
                "Android lacks usable installation space. Check internal storage. Back up personal files and free space safely, leaving extra room for installation.",
                "Falta espacio para instalar. Revisa la memoria interna. Guarda tus archivos personales y libera espacio con cuidado, dejando margen para la instalación.");
            Add("CONFLICTING_PROVIDER",
                "Another package claims a provider authority. Check the exact authority in the installer error and the owner result below if available. Report the conflict before changing any app.",
                "Otro paquete usa una autoridad de proveedor. Revisa la autoridad del error y el resultado sobre su propietario si está disponible. Informa del conflicto antes de cambiar aplicaciones.");
            Add("OLDER_SDK",
                "A newer Android API is required. Beta 15 needs Android 8.0 or later. Check for an official system update.",
                "Se requiere una API más reciente. La beta 15 requiere Android 8.0 o posterior. Consulta las actualizaciones oficiales del sistema.");
            Add("NEWER_SDK DEPRECATED_SDK_VERSION",
                "Android blocked this APK for SDK compatibility. Verify the exact official release and look for an updated build.",
                "Android bloqueó esta APK por incompatibilidad de SDK. Verifica la versión oficial y busca una compilación más reciente.");
            Add("USER_RESTRICTED",
                "The active user or device policy blocks installation. Check the active profile, Samsung Auto Blocker and administrator guidance. Keep protections enabled.",
                "Una restricción del perfil o del dispositivo bloquea la instalación. Revisa el perfil, el Bloqueador automático de Samsung y las indicaciones del administrador. Mantén las protecciones activadas.");
            Add("VERIFICATION_FAILURE VERIFICATION_TIMEOUT",
                "Verification failed or timed out. Keep security checks enabled. Check the system prompt, network, date and official APK hash. Consult the device administrator if needed.",
                "La verificación falló o tardó demasiado. Mantén los controles de seguridad. Revisa el aviso, la conexión, la fecha y el hash oficial. Consulta al administrador si hace falta.");
            Add("INSTALL_PARSE_FAILED_NO_CERTIFICATES INSTALL_PARSE_FAILED_INCONSISTENT_CERTIFICATES INSTALL_PARSE_FAILED_CERTIFICATE_ENCODING",
                "Android could not validate the APK signatures. Compare its SHA-256 with the official download and request a verified signed copy.",
                "Android no pudo validar las firmas. Compara el SHA-256 con la descarga oficial y solicita una copia firmada verificada.");
            Add("INSTALL_PARSE_FAILED_BAD_MANIFEST INSTALL_PARSE_FAILED_MANIFEST_MALFORMED INSTALL_PARSE_FAILED_MANIFEST_EMPTY INSTALL_PARSE_FAILED_NOT_APK INSTALL_PARSE_FAILED_BAD_PACKAGE_NAME INSTALL_PARSE_FAILED_UNEXPECTED_EXCEPTION INSTALL_PARSE_FAILED_BAD_SHARED_USER_ID PROCESS_NOT_DEFINED",
                "Android cannot parse this package. Confirm you opened the original APK directly. Report this code and the official checksum.",
                "Android no puede leer el paquete. Confirma que abriste directamente la APK original. Informa de este código y la suma de verificación oficial.");
            Add("ALREADY_EXISTS DUPLICATE_PACKAGE",
                "This package already exists. Check all profiles and the installed version. Use the official update process.",
                "El paquete ya existe. Revisa los perfiles y la versión instalada. Usa el procedimiento de actualización oficial.");
            Add("MISSING_SPLIT MISSING_FEATURE MISSING_SHARED_LIBRARY",
                "A required component is missing. Confirm you have the complete universal APK. Ask support to check device compatibility.",
                "Falta un componente requerido. Confirma que tienes la APK universal completa. Solicita una revisión de compatibilidad.");
            Add("ABORTED",
                "Installation was cancelled. Check the system prompt and the active user before retrying.",
                "Se canceló la instalación. Revisa el aviso del sistema y el perfil activo antes de volver a intentarlo.");
            Add("SHARED_USER_INCOMPATIBLE DUPLICATE_PERMISSION UID_CHANGED NO_SHARED_USER DUPLICATE_PERMISSION_GROUP BAD_PERMISSION_GROUP",
                "An identity or permission conflict was detected. Check the official package and contact support before changing installed apps.",
                "Hay un conflicto de identidad o permisos. Revisa el paquete oficial y consulta con soporte antes de cambiar aplicaciones.");
            Add("INTERNAL_ERROR DEXOPT CONTAINER_ERROR INVALID_INSTALL_LOCATION MEDIA_UNAVAILABLE",
                "Android could not finish installation. Check internal storage, system updates and the APK hash. Report the exact code if it persists.",
                "Android no pudo terminar la instalación. Revisa el almacenamiento interno, las actualizaciones y el hash de la APK. Comunica el código exacto si persiste.");
            Add("INSTALL_PARSE_FAILED_RESOURCES_ARSC_COMPRESSED",
                "The resource table is compressed or incorrectly aligned. Verify the APK checksum. Report the affected build to the publisher for repackaging.",
                "La tabla de recursos está comprimida o mal alineada. Verifica la suma de la APK. Informa al distribuidor para que revise el empaquetado.");
            Add("TEST_ONLY",
                "This build is marked for testing. Download the official distribution APK.",
                "Esta compilación está marcada para pruebas. Descarga la APK oficial de distribución.");
            Add("INVALID_URI",
                "The installer could not use this location. Save the verified APK to local Downloads and open it from the system file manager.",
                "El instalador no pudo usar esta ubicación. Guarda la APK verificada en Descargas y ábrela desde el administrador de archivos del sistema.");
            Add("REPLACE_COULDNT_DELETE PACKAGE_CHANGED WRONG_INSTALLED_VERSION",
                "Android could not replace the installed package. Check its version and active profiles. Ask support before changing existing data.",
                "Android no pudo reemplazar el paquete instalado. Revisa la versión y los perfiles activos. Consulta con soporte antes de cambiar datos.");
            Add("SESSION_INVALID OTHER_STAGED_SESSION_IN_PROGRESS MULTIPACKAGE_INCONSISTENCY PRE_APPROVAL_NOT_AVAILABLE INSTALL_PARSE_FAILED_SKIPPED",
                "Android could not use this installation session. Let pending updates finish and retry the verified APK with the system installer.",
                "Android no pudo usar esta sesión de instalación. Espera a que terminen las actualizaciones pendientes y abre la APK verificada con el instalador del sistema.");
            Add("SHARED_LIBRARY_BAD_CERTIFICATE_DIGEST",
                "A required library has an unexpected certificate. Check the verified APK and ask the publisher to review its dependencies.",
                "Una biblioteca requerida tiene un certificado inesperado. Revisa la APK verificada y pide al distribuidor que compruebe sus dependencias.");
        }

        string T(string en, string es) { return spanish ? es : en; }
        void Add(string keys, string en, string es)
        {
            foreach (string key in keys.Split(' '))
                reasons.Add(key.StartsWith("INSTALL_") ? key : "INSTALL_FAILED_" + key, T(en, es));
        }
        internal string[] Codes { get { return reasons.Keys.OrderBy(k => k).ToArray(); } }

        // PackageInstaller on API 36 can reject session creation with this
        // IOException before assigning a public INSTALL_FAILED_* status.
        const string StorageMessage = "Requested internal only, but not enough space";

        internal string Explain(string input)
        {
            Match code = Code.Match(input);
            if (!code.Success && input.IndexOf(StorageMessage, StringComparison.OrdinalIgnoreCase) >= 0)
                return T("Internal storage message", "Mensaje de almacenamiento interno")
                    + Environment.NewLine + reasons["INSTALL_FAILED_INSUFFICIENT_STORAGE"];
            if (!code.Success)
                return T("No installer code found. The general message “App not installed” alone cannot identify a cause.",
                         "No se encontró un código del instalador. El mensaje «No se instaló la aplicación» por sí solo no permite identificar la causa.");
            string reason;
            if (!reasons.TryGetValue(code.Value, out reason))
                return T("Unrecognized installer code. Keep the exact code for support. The cause is unknown.",
                         "Código del instalador no reconocido. Conserva el código para soporte. La causa es desconocida.");
            return code.Value + Environment.NewLine + reason;
        }

        // Treat all adb output as untrusted. Discard stderr and limit stdout, even on a stalled command.
        static string Run(string path, string args)
        {
            var start = new ProcessStartInfo(path, args) {
                UseShellExecute = false, CreateNoWindow = true, WorkingDirectory = Path.GetDirectoryName(path),
                RedirectStandardOutput = true, RedirectStandardError = true, RedirectStandardInput = true
            };
            // Ignore inherited remote server overrides and verbose client tracing.
            foreach (string key in new[] { "ADB_SERVER_SOCKET", "ANDROID_ADB_SERVER_ADDRESS", "ANDROID_ADB_SERVER_PORT", "ADB_TRACE" })
                start.EnvironmentVariables.Remove(key);
            using (var process = new Process { StartInfo = start })
            {
                var output = new StringBuilder();
                const int limit = 4 * 1024 * 1024;
                process.OutputDataReceived += (s, e) => {
                    if (e.Data != null && output.Length <= limit)
                        output.AppendLine(e.Data);
                };
                process.ErrorDataReceived += (s, e) => { };
                process.Start();
                process.StandardInput.Close();
                process.BeginOutputReadLine();
                process.BeginErrorReadLine();
                if (!process.WaitForExit(12000))
                {
                    process.Kill();
                    return "";
                }
                process.WaitForExit();
                return process.ExitCode == 0 && output.Length <= limit ? output.ToString().Trim() : "";
            }
        }

        static string Value(string text, string pattern)
        {
            return Regex.Match(text, pattern, RegexOptions.Multiline).Groups[1].Value;
        }

        string InspectPackage(string details, string user)
        {
            string pattern = @"^\s*Package \[" + Regex.Escape(Package) + @"\]";
            if (!Regex.IsMatch(details, pattern, RegexOptions.Multiline))
                return T("No visible package record. Other profiles and archived copies may be hidden.",
                         "Sin registro visible. Otros perfiles o copias archivadas podrían estar ocultos.");
            string block = Regex.Split(Regex.Split(details, pattern, RegexOptions.Multiline)[1],
                @"^\s*Package \[", RegexOptions.Multiline)[0];
            long version;
            var lines = new StringBuilder();
            if (long.TryParse(Value(block, @"^\s*versionCode=(\d+)\b"), out version))
            {
                lines.Append("versionCode " + version);
                if (version > Beta15Code)
                    lines.Append(T(" — Higher than Beta 15. Avoid downgrading.", " — Superior a la beta 15. Evita volver a versiones anteriores."));
                lines.AppendLine();
            }
            string current = T("unknown", "desconocido");
            int others = 0;
            bool records = false;
            foreach (Match match in Regex.Matches(block, @"(?m)^\s*User (\d+):[^\n]*?\binstalled=(true|false)\b[^\n]*"))
            {
                records = true;
                bool installed = match.Groups[2].Value == "true";
                if (match.Groups[1].Value == user)
                    current = installed ? T("installed", "instalado") : T("not marked as installed", "no figura instalado");
                else if (installed)
                    others++;
            }
            lines.Append(T("Active profile · ", "Perfil activo · ") + current);
            if (records && user != "")
                lines.AppendLine().Append(T("Other visible profiles marked installed · ", "Otros perfiles visibles donde figura instalado · ") + others);
            if (Regex.IsMatch(block, @"\b(?:archiveTime|archiveState)=(?!null\b)\S+"))
                lines.AppendLine().Append(T("Archive metadata found. Check archived apps.", "Se detectaron metadatos de archivo. Revisa las aplicaciones archivadas."));
            return lines.ToString();
        }

        string Provider(string providers)
        {
            var match = Regex.Match(providers, @"(?m)^[ \t]*\[" + Regex.Escape(Authority)
                + @"\]:\s*(?:Content)?Provider\{\S+\s+([\w.]+)/");
            if (!match.Success)
                return T("owner unavailable or unregistered", "sin propietario visible o sin registrar");
            return match.Groups[1].Value == Package
                ? T("owned by Superior Bridge", "pertenece a Superior Bridge")
                : T("another owner visible, possible conflict", "otro propietario visible, posible conflicto");
        }

        string Recent(string log)
        {
            var codes = new HashSet<string>();
            // No line-to-line correlation. A similar app ID or development flavor must not count.
            var target = new Regex(@"(?<![\w.])" + Regex.Escape(Package) + @"(?![\w.])");
            foreach (string line in log.Split('\n').Reverse())
            {
                if (!target.IsMatch(line)) continue;
                if (!Code.IsMatch(line) && line.IndexOf(StorageMessage, StringComparison.OrdinalIgnoreCase) >= 0)
                    codes.Add(StorageMessage);
                foreach (Match code in Code.Matches(line))
                    if (reasons.ContainsKey(code.Value))
                        codes.Add(code.Value);
            }
            if (codes.Count == 0)
                return T("No recognized code on a matching log line. Android may omit details or restrict logs. The cause remains unknown.",
                         "Sin código reconocido en las líneas correspondientes. Android puede omitir detalles o limitar los registros. La causa sigue sin conocerse.");
            return T("Recent package mentions. Verify the attempt and the version before drawing conclusions.",
                     "Menciones recientes del paquete. Comprueba el intento y la versión antes de sacar conclusiones.")
                + Environment.NewLine + string.Join(Environment.NewLine, codes.Select(Explain));
        }

        internal int Report(string adb, string serial, bool approved, bool recent, out string result)
        {
            result = T("Confirm the device owner's permission first.", "Confirma primero el permiso del propietario.");
            if (!approved) return 2;
            bool windows = Path.DirectorySeparatorChar == '\\';
            result = T("Choose the official, fully qualified path to adb in Android SDK Platform Tools.",
                       "Elige la ruta completa del adb oficial de Android SDK Platform Tools.");
            if (string.IsNullOrEmpty(adb) || !Path.IsPathRooted(adb) ||
                (windows && !Regex.IsMatch(adb, @"^[a-zA-Z]:[\\/]")) ||
                !Path.GetFileName(adb).Equals(windows ? "adb.exe" : "adb", StringComparison.OrdinalIgnoreCase) ||
                !File.Exists(adb)) return 2;
            try
            {
                string devices = Run(adb, "devices -l");
                Match[] selected = Regex.Matches(devices, @"(?m)^(\S+)[ \t]+(\S+)[^\r\n]*\r?$")
                    .Cast<Match>().Where(m => !m.Value.StartsWith("List of devices attached")
                        && (serial == null || m.Groups[1].Value == serial)).ToArray();
                result = T("Choose one device. Check the connection, USB authorization and current Platform Tools. Disconnect other devices or specify --serial.",
                           "Selecciona un dispositivo. Revisa la conexión, la autorización USB y Platform Tools. Desconecta los demás o indica --serial.");
                if (selected.Length != 1) return 3;
                string id = Value(selected[0].Value, @"\btransport_id:([0-9]{1,12})\b");
                if (selected[0].Groups[2].Value != "device" || id == "") return 3;

                // Use only the numeric transport ID from the approved, online target. Never interpolate a serial.
                Func<string, string> read = query => Run(adb, "-t " + id + " " + query);
                string unknown = T("unknown", "desconocido");
                var output = new StringBuilder();
                output.AppendLine(T("Superior Bridge · Read-only check", "Superior Bridge · Consulta de solo lectura"));
                output.AppendLine(Package + " · Beta 15 · versionCode " + Beta15Code + " · min API " + MinimumApi);
                output.AppendLine(T("No installation attempted. Verification and signing status require separate evidence.",
                                    "No se intentó instalar. La verificación y la firma requieren pruebas adicionales."));
                output.AppendLine();
                int sdk;
                bool ok = int.TryParse(read("shell getprop ro.build.version.sdk"), out sdk) && sdk > 0;
                output.AppendLine("Android API · " + (ok ? sdk.ToString() : unknown));
                if (ok && sdk < MinimumApi) output.AppendLine(reasons["INSTALL_FAILED_OLDER_SDK"]);
                var known = new[] { "armeabi", "armeabi-v7a", "arm64-v8a", "x86", "x86_64", "riscv64", "mips", "mips64" };
                string abi = string.Join(", ", read("shell getprop ro.product.cpu.abilist").Split(',').Intersect(known));
                output.AppendLine("ABI · " + (abi == "" ? unknown : abi));
                string page = Value(read("shell getconf PAGE_SIZE"), @"^(\d{3,6})$");
                output.AppendLine(T("Page size · ", "Tamaño de página · ") + (page == "" ? unknown : page + " B"));
                string free = Value(read("shell df -k /data"), @"^\S+\s+\d+\s+\d+\s+(\d+)\s+\d+%");
                long kb;
                output.AppendLine(T("Free on /data (estimate) · ", "Libre en /data (estimación) · ")
                    + (long.TryParse(free, out kb) ? kb / 1024 + " MiB" : unknown));
                string user = Value(read("shell am get-current-user"), @"^(\d{1,8})$");
                output.AppendLine(InspectPackage(read("shell dumpsys -t 5 package " + Package), user));
                output.AppendLine(Authority + " · " + Provider(read("shell dumpsys -t 5 package providers")));
                string webview = read("shell dumpsys -t 5 webviewupdate");
                output.AppendLine("WebView · " + (webview.Contains("Current WebView package (name, version): (") ?
                    T("provider listed", "proveedor visible") : unknown));
                if (recent)
                    output.AppendLine().AppendLine(Recent(read("logcat -d -b system -t 300 -s PackageManager PackageInstaller PackageInstallerSession")));
                result = output.ToString();
                return ok ? 0 : 3;
            }
            catch (Exception)
            {
                result = T("ADB could not complete the query. Check the connection and official Platform Tools.",
                           "ADB no pudo completar la consulta. Revisa la conexión y las herramientas oficiales.");
                return 3;
            }
        }


        static int Main(string[] args)
        {
            Console.OutputEncoding = new UTF8Encoding(false);
            var check = new Check(args.Contains("--es"));
            string adb = null, serial = null, code = null;
            bool approved = false, recent = false;
            const string usage = "AndroidCheck [--es] --code INSTALL_FAILED_...\n"
                + "AndroidCheck [--es] --adb <absolute path> --serial <device> --owner-approved [--recent]";
            for (int i = 0; i < args.Length; i++)
            {
                switch (args[i])
                {
                    case "--owner-approved": approved = true; break;
                    case "--es": break;
                    case "--recent": recent = true; break;
                    case "--adb": if (++i < args.Length) adb = args[i]; else return 2; break;
                    case "--serial": if (++i < args.Length) serial = args[i]; else return 2; break;
                    case "--code": if (++i < args.Length) code = args[i]; else return 2; break;
                    case "--help": Console.WriteLine(usage); return 0;
                    default: Console.WriteLine(usage); return 2;
                }
            }
            if (code != null)
            {
                Console.WriteLine(check.Explain(code));
                return Code.IsMatch(code) ? 0 : 2;
            }
            if (string.IsNullOrEmpty(serial) || string.IsNullOrEmpty(adb))
            {
                Console.WriteLine(usage);
                return 2;
            }
            string report;
            int status = check.Report(adb, serial, approved, recent, out report);
            Console.WriteLine(report);
            return status;
        }
    }
}
