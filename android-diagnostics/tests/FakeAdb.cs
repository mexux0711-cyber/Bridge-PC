// A local fixture. Never looks for a real adb or phone.
using System;
using System.IO;

internal static class FakeAdb
{
    static int Main(string[] args)
    {
        string query = string.Join(" ", args);
        string fixture = Environment.GetEnvironmentVariable("SB_CHECK_FIXTURE");
        File.AppendAllText("queries.log", query + "\n");
        Console.Error.WriteLine("SENSITIVE stderr");
        if (query == "devices -l")
        {
            Console.WriteLine("List of devices attached");
            Console.WriteLine("SENSITIVE-serial\t" + (fixture == "locked" ? "unauthorized" : "device") +
                " product:SENSITIVE model:SENSITIVE device:SENSITIVE" + (fixture == "old" ? "" : " transport_id:81"));
            if (fixture == "many")
                Console.WriteLine("SENSITIVE-2\tdevice product:SENSITIVE transport_id:82");
            return 0;
        }
        if (fixture == "gone" || !query.StartsWith("-t 81 ")) return 1;
        switch (query.Substring(6))
        {
            case "shell getprop ro.build.version.sdk":
                Console.WriteLine(fixture == "below" ? "25" : "36");
                break;
            case "shell getprop ro.product.cpu.abilist":
                Console.WriteLine("arm64-v8a,armeabi-v7a,SENSITIVE");
                break;
            case "shell getconf PAGE_SIZE":
                Console.WriteLine("16384");
                break;
            case "shell df -k /data":
                Console.WriteLine("Filesystem    1K-blocks    Used    Available  Use%  Mounted on\n/dev/block/SENSITIVE  995123 1245 4096 99% /data");
                break;
            case "shell am get-current-user":
                Console.WriteLine("0");
                break;
            case "shell dumpsys -t 5 package app.ime.bridgemobile":
                Console.WriteLine("Packages:\n  Package [app.ime.bridgemobile.dev] (2a79):\n    versionCode=999\n    User 0: installed=true");
                if (fixture == "absent") break;
                Console.WriteLine("  Package [app.ime.bridgemobile] (caab):\n    versionCode=17 minSdk=26 targetSdk=36");
                Console.WriteLine("    User 0: ceDataInode=123 installed=" + (fixture == "installed" ? "true" : "false") + " hidden=false suspended=false");
                Console.WriteLine("    User 99: ceDataInode=789 installed=true hidden=false suspended=false\n      archiveTime=SENSITIVE");
                break;
            case "shell dumpsys -t 5 package providers":
                Console.WriteLine("ContentProvider Authorities:\n  [app.ime.bridgemobile.deploy.dev]:\n    Provider{b07 SENSITIVE/.Test}");
                if (fixture != "absent")
                    Console.WriteLine("  [app.ime.bridgemobile.deploy]:\n    Provider{d11 " +
                        (fixture == "conflict" ? "SENSITIVE.other" : "app.ime.bridgemobile") + "/.DeployProvider}");
                break;
            case "shell dumpsys -t 5 webviewupdate":
                Console.WriteLine("  Current WebView package (name, version): (SENSITIVE, SENSITIVE)");
                break;
            case "logcat -d -b system -t 300 -s PackageManager PackageInstaller PackageInstallerSession":
                Console.WriteLine("app.ime.bridgemobile.dev INSTALL_FAILED_CONFLICTING_PROVIDER");
                Console.WriteLine("com.SENSITIVE app.ime.bridgemobile INSTALL_FAILED_SENSITIVE");
                Console.WriteLine("SENSITIVE INSTALL_FAILED_USER_RESTRICTED");
                Console.WriteLine("app.ime.bridgemobile INSTALL_FAILED_UPDATE_INCOMPATIBLE SENSITIVE");
                break;
            default: return 1;
        }
        return 0;
    }
}
