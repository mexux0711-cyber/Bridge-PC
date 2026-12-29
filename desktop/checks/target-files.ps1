# Optional, isolated filesystem checks. Run with PowerShell 7 on local NTFS.
$ErrorActionPreference = 'Stop'
$desktop = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$source = [IO.File]::ReadAllText((Join-Path $desktop 'host/MinecraftTarget.cs'))
$test = @"
namespace BridgePC {
 public static class TargetFixture {
  static void Check(bool ok,string message) {
   if(!ok)throw new Exception(message);
  }
  public static void Run(string sandbox){
   string target=Path.Combine(sandbox,"target");
   string database=Path.Combine(sandbox,"grants.txt");
   var first=new MinecraftTarget(database,sandbox,sandbox);
   var grant=first.Approve(target);
   string id=(string)grant.GetType().GetProperty("id").GetValue(grant,null);
   var client=new MinecraftTarget(database,sandbox,sandbox);
   Check(client.Approved(id),"Missing persisted permission");
   try {
    client.Write(id,"behavior_packs/Redirect/scripts/test.js",null,new byte[1]);
    throw new Exception("Junction accepted");
   }catch(TargetError e){Check(e.Message=="unsafe","Junction error");}
   string folder=Path.Combine(target,@"behavior_packs\Existing\scripts");
   Directory.CreateDirectory(folder);
   string prefix="behavior_packs/Existing/scripts/";
   var paths=new string[2000];
   var source=new byte[1024];
   for(int i=0;i<paths.Length;i++){
    source[0]=(byte)i;
    paths[i]=prefix+i+".js";
    File.WriteAllBytes(Path.Combine(folder,i+".js"),source);
   }
   var snapshot=new List<string>();
   var timer=System.Diagnostics.Stopwatch.StartNew();
   for(int i=0;i<paths.Length;i+=128)
    snapshot.AddRange(client.Hashes(id,new List<string>(paths).GetRange(i,Math.Min(paths.Length-i,128)).ToArray()));
   timer.Stop();
   Check(snapshot.Count==paths.Length&&!snapshot.Contains(null),"Hash coverage");
   Console.WriteLine("2,000 local 1 KiB files in 16 native hash batches, {0:F2} ms",timer.Elapsed.TotalMilliseconds);
   string file=Path.Combine(folder,"0.js");
   using(var handle=new FileStream(file,FileMode.Open,FileAccess.ReadWrite,FileShare.None)){
    try {client.Write(id,paths[0],snapshot[0],new byte[1]);throw new Exception("Exclusive lock ignored");}
    catch(IOException){}catch(TargetError e){Check(e.Message=="busy","Lock error");}
   }
   Check(client.Hashes(id,new[]{paths[0]})[0]==snapshot[0],"Locked content lost");
   File.WriteAllBytes(file,new byte[]{4});
   try {client.Write(id,paths[0],snapshot[0],new byte[1]);throw new Exception("External modification lost");}
   catch(TargetError e){Check(e.Message=="conflict","Conflict error");}
   Check(File.ReadAllBytes(file)[0]==4,"External content lost");
   Check(Directory.GetFiles(target,".sb-*.tmp").Length==0,"Staging leftovers");
   client.Release(id);
   Check(!new MinecraftTarget(database,sandbox,sandbox).Approved(id),"Persistent release");
   Console.WriteLine("Permission persistence, NTFS junction, exclusive lock and external change checks passed.");
  }
 }
}
"@
Add-Type -TypeDefinition ($source + [Environment]::NewLine + $test)
$parent = (Resolve-Path -LiteralPath (Join-Path $desktop '..')).Path
$name = 'check-live-' + [guid]::NewGuid().ToString('N')
$root = Join-Path $parent ('build\desktop\' + $name)
$null = New-Item -ItemType Directory -Path $root
$outside = Join-Path $root 'outside'
$null = New-Item -ItemType Directory -Path $outside
$packs = Join-Path $root 'target\behavior_packs'
$null = New-Item -ItemType Directory -Path $packs
$link = Join-Path $packs 'Redirect'
$null = New-Item -ItemType Junction -Path $link -Target $outside
try {
    [BridgePC.TargetFixture]::Run($root)
    if (Get-ChildItem -LiteralPath $outside -Force) { throw 'Junction traversal' }
} finally {
    $resolved = (Resolve-Path -LiteralPath $root).Path
    if ($resolved -ne (Join-Path $parent ('build\desktop\' + $name)) -or
        (Get-Item -LiteralPath $link).LinkType -ne 'Junction') { throw 'Unexpected fixture location' }
    [IO.Directory]::Delete($link,$false)
    if (Get-ChildItem -LiteralPath $resolved -Recurse -Force -Attributes ReparsePoint) {
        throw 'Unexpected reparse point in test fixture'
    }
    Remove-Item -LiteralPath $resolved -Force -Recurse
}
