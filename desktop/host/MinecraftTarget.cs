// Superior Bridge, IMe and hirxs. GPL-3.0.
// Native storage is scoped to approved, local Minecraft roots. All project state,
// previews and transaction journals belong to the shared editor.
using System;
using System.Collections.Generic;
using System.IO;
using System.Security.Cryptography;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;

namespace BridgePC {
    internal sealed class TargetError : Exception {
        public TargetError(string code) : base(code) {}
    }

    internal sealed class MinecraftTarget {
        public const int MaxFile = 32*1024*1024;
        const int MaxManifest = 1024*1024;
        static readonly string[] folders = {
            "development_behavior_packs", "development_resource_packs", "behavior_packs", "resource_packs"
        };
        static readonly Regex Reserved = new Regex(
            @"^(?:CON|PRN|AUX|NUL|CONIN\$|CONOUT\$|(?:COM|LPT)[0-9¹²³]) *(?:\.|$)|~[0-9]+(?:\.|$)",
            RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
        static readonly Regex Forbidden = new Regex(
            @"\.(?:exe|com|lnk|scr|url|cmd|bat|ps1|wsf|vbs|hta|dll|msi|reg|pif|scf|ts|tsx|jsx|map|brproject)$",
            RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
        readonly Dictionary<string,string> known = new Dictionary<string,string>();
        readonly Dictionary<string,string> grants = new Dictionary<string,string>();
        readonly Dictionary<string,string> userRoots = new Dictionary<string,string>();
        readonly string database;
        readonly List<string> order = new List<string>();

        static string Hash(byte[] bytes) {
            using(var sha=SHA256.Create())
                return BitConverter.ToString(sha.ComputeHash(bytes)).Replace("-","").ToLowerInvariant();
        }
        static string Identity(string root) {
            return Hash(Encoding.UTF8.GetBytes(root.ToUpperInvariant()));
        }
        static bool Same(string a,string b) {
            return String.Equals(a,b,StringComparison.OrdinalIgnoreCase);
        }
        static bool Collection(string s) {
            return Array.Exists(folders,entry=>Same(entry,s));
        }
        public MinecraftTarget(string store,string roaming,string local) {
            database=store;
            foreach(bool preview in new[]{false,true}){
                string name="Minecraft Bedrock"+(preview?" Preview":"");
                string users=Path.Combine(roaming,name,"users");
                string root=Path.Combine(users,@"shared\games\com.mojang");
                string id=Identity(root);
                known[id]=root;
                order.Add(id);
                userRoots[id]=users;
            }
            foreach(string family in new[]{"MinecraftUWP","MinecraftWindowsBeta"}){
                string root=Path.Combine(local,@"Packages\Microsoft."+family+@"_8wekyb3d8bbwe\LocalState\games\com.mojang");
                known[Identity(root)]=root;
                order.Add(Identity(root));
            }
            // A damaged or missing permission list must not block opening the editor.
            try {
                if(File.Exists(database) && new FileInfo(database).Length<1024*1024){
                    foreach(string path in File.ReadAllLines(database,new UTF8Encoding(false,true))){
                        if(!String.IsNullOrWhiteSpace(path)&&path.Length<=232)grants[Identity(path)]=path;
                    }
                }
            } catch(IOException){grants.Clear();}
              catch(UnauthorizedAccessException){grants.Clear();}
              catch(DecoderFallbackException){grants.Clear();}
        }
        public bool Approved(string id){return grants.ContainsKey(id);}
        string Lookup(string id) {
            string root;
            if(!grants.TryGetValue(id,out root) && !known.TryGetValue(id,out root))throw new TargetError("permission");
            return root;
        }
        public string Resolve(string id,bool approved=true){
            if(approved&&!Approved(id))throw new TargetError("permission");
            string root=Lookup(id);
            VerifyRoot(root);
            return root;
        }
        string Label(string id){
            int n=order.IndexOf(id);
            return n<0 ? Lookup(id) : "Minecraft"+(n%2==1?" Preview":" Bedrock")+(n<2?" · GDK":" · UWP");
        }
        public List<object> List() {
            var result=new List<object>();
            var ids=new List<string>(order);
            foreach(string id in grants.Keys)if(!known.ContainsKey(id))ids.Add(id);
            foreach(string id in ids)
                if(Directory.Exists(Lookup(id)))result.Add(new {id,label=Label(id)});
            return result;
        }
        void Save(string id,string value){
            var next=new Dictionary<string,string>(grants);
            if(value==null)next.Remove(id);else next[id]=value;
            string temp=database+"."+Guid.NewGuid().ToString("N");
            File.WriteAllLines(temp,next.Values,Encoding.UTF8);
            try {
                if(File.Exists(database))File.Replace(temp,database,null);else File.Move(temp,database);
            } finally { if(File.Exists(temp))File.Delete(temp); }
            if(value==null)grants.Remove(id);else grants[id]=value;
        }
        public void Release(string id) {
            if(Approved(id))Save(id,null);
        }
        public static string Normalize(string path){
            if(String.IsNullOrEmpty(path)||path.StartsWith(@"\\")||!Path.IsPathRooted(path))throw new TargetError("unsafe");
            path=Path.GetFullPath(path).TrimEnd('\\');
            if(Collection(Path.GetFileName(path)))path=Path.GetDirectoryName(path);
            VerifyRoot(path);
            return path;
        }
        public object Approve(string root){
            VerifyRoot(root);
            string id=Identity(root);
            Save(id,root);
            return new {id,label=Label(id)};
        }

        // Directory.Exists and File.Exists hide permission errors. Only a confirmed
        // missing path may be treated as absent. Reject reparse points at every level.
        // Expected absences are frequent in a large incremental check. Querying
        // attributes directly avoids allocating exceptions for each marker.
        [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true,ExactSpelling=true)]
        static extern uint GetFileAttributesW(string path);
        static bool Present(string path,bool directory) {
            uint value=GetFileAttributesW(path);
            if(value==UInt32.MaxValue){
                int error=Marshal.GetLastWin32Error();
                if(error==2||error==3)return false;
                throw new TargetError(error==5?"permission":error==32?"busy":"unsafe");
            }
            var flags=(FileAttributes)value;
            if((flags&FileAttributes.ReparsePoint)!=0 || ((flags&FileAttributes.Directory)!=0)!=directory)
                throw new TargetError("unsafe");
            return true;
        }
        static void SafeFolder(string path) {
            if(Present(Path.Combine(path,".bridge-pc-workspace.json"),false)||
               Present(Path.Combine(path,"level.dat"),false)||Present(Path.Combine(path,"level.dat_old"),false)||
               Present(Path.Combine(path,"world_behavior_packs.json"),false)||
               Present(Path.Combine(path,"world_resource_packs.json"),false))throw new TargetError("unsafe");
        }
        static void VerifyRoot(string root) {
            if(root==null||root.Length<4||root[1]!=':'||root[2]!='\\'||Path.GetFullPath(root)!=root||
               root.Length>232||new DriveInfo(root.Substring(0,3)).DriveType==DriveType.Network)throw new TargetError("unsafe");
            string folder=root.Substring(0,3);
            foreach(string part in root.Substring(3).Split('\\')){
                if(part.Length==0||Same(part,"minecraftWorlds")||Collection(part)||Reserved.IsMatch(part))throw new TargetError("unsafe");
                folder=Path.Combine(folder,part);
                if(!Present(folder,true))throw new TargetError("permission");
                SafeFolder(folder);
            }
            // A custom destination is the parent of the collections. Never nest a
            // deployment in a pack, editor project, workspace or world.
            if(Present(Path.Combine(root,"manifest.json"),false)||
               Present(Path.Combine(root,"Bridge PC",".bridge-pc-workspace.json"),false)||
               Present(Path.Combine(root,"BP","manifest.json"),false)||
               Present(Path.Combine(root,"RP","manifest.json"),false))
                throw new TargetError("unsafe");
        }
        static void CheckPart(string part){
            if(String.IsNullOrEmpty(part)||part.StartsWith(".")||part.EndsWith(" ")||part.EndsWith(".")||
               part.IndexOfAny(Path.GetInvalidFileNameChars())>=0||Reserved.IsMatch(part)||
               Same(part,"minecraftWorlds")||Same(part,"node_modules")||Same(part,"level.dat")||
               Same(part,"world_resource_packs.json")||Same(part,"world_behavior_packs.json"))throw new TargetError("unsafe");
        }
        static string FilePath(string root,string relative,bool create,HashSet<string> markers=null) {
            string[] parts=relative.Split('/');
            if(parts.Length<3||!Collection(parts[0])||Forbidden.IsMatch(relative)||
                root.Length+relative.Length+1>255)throw new TargetError("unsafe");
            foreach(string part in parts)CheckPart(part);
            string path=root;
            for(int i=0;i<parts.Length-1;i++){
                path=Path.Combine(path,parts[i]);
                if(!Present(path,true)){
                    if(!create)return null;
                    Directory.CreateDirectory(path);
                    if(!Present(path,true))throw new TargetError("permission");
                }
                if(markers==null||markers.Add(path))SafeFolder(path);
            }
            return Path.Combine(path,parts[parts.Length-1]);
        }
        static byte[] Bytes(string path,int limit){
            using(var input=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.Read)){
                if(input.Length>limit)throw new TargetError("unsafe");
                byte[] data=new byte[(int)input.Length];
                int pos=0;
                while(pos<data.Length){
                    int n=input.Read(data,pos,data.Length-pos);
                    if(n==0)throw new TargetError("conflict");
                    pos+=n;
                }
                return data;
            }
        }
        public byte[] Read(string id,string relative) {
            string path=FilePath(Resolve(id),relative,false);
            return path!=null&&Present(path,false) ? Bytes(path,MaxFile) : null;
        }
        static string Digest(string file){
            using(var sha=SHA256.Create())
            using(var input=new FileStream(file,FileMode.Open,FileAccess.Read,FileShare.Read|FileShare.Delete)){
                if(input.Length>MaxFile)throw new TargetError("unsafe");
                return BitConverter.ToString(sha.ComputeHash(input)).Replace("-","").ToLowerInvariant();
            }
        }
        static string StageName(string root){
            return Path.Combine(root,".sb-"+Guid.NewGuid().ToString("N").Substring(0,16)+".tmp");
        }
        public void Write(string id,string relative,string expected,byte[] data){
            if((data!=null && data.Length>MaxFile)||(data==null&&expected==null))throw new TargetError("unsafe");
            string root=Resolve(id);
            string path=FilePath(root,relative,expected==null);
            if(path==null || (expected!=null)!=Present(path,false))throw new TargetError("conflict");
            string stage=StageName(root), previous=StageName(root);
            bool staged=false;
            try {
                if(data!=null){
                    using(var output=new FileStream(stage,FileMode.CreateNew,FileAccess.Write,FileShare.None)){
                        staged=true;
                        output.Write(data,0,data.Length);
                        output.Flush(true);
                    }
                }
                if(path!=FilePath(Resolve(id),relative,false))throw new TargetError("conflict");
                if(expected==null){
                    if(Present(path,false))throw new TargetError("conflict");
                    File.Move(stage,path); // fails rather than replacing a concurrent creation
                    staged=false;
                    return;
                }
                if(!Present(path,false)||Digest(path)!=expected)throw new TargetError("conflict");
                if(data==null)File.Move(path,previous);
                else { File.Replace(stage,path,previous);staged=false; }
                // Check the actual displaced bytes too. This closes the ordinary
                // external-save race between hashing and the atomic rename.
                if(!Present(previous,false)||Digest(previous)!=expected){
                    if(data==null)File.Move(previous,path);
                    else if(Present(path,false)&&Digest(path)==Hash(data))File.Replace(previous,path,null);
                    throw new TargetError("conflict");
                }
                File.Delete(previous);
            } finally {
                if(staged&&File.Exists(stage))File.Delete(stage);
            }
        }

        public string[] Hashes(string id,string[] paths){
            if(paths.Length>128)throw new TargetError("unsafe");
            string root=Resolve(id);
            // Cache negative workspace/world marker lookups for this read-only
            // batch. Reparse checks still run on every path. Mutations recheck all.
            var markers=new HashSet<string>(StringComparer.Ordinal);
            var hashes=new string[paths.Length];
            for(int i=0;i<paths.Length;i++){
                string path=FilePath(root,paths[i],false,markers);
                if(path!=null&&Present(path,false))hashes[i]=Digest(path);
            }
            return hashes;
        }

        // Only the manifests cross the native boundary. The existing JSONC parser
        // checks syntax and duplicate keys in the renderer.
        sealed class Inventory {
            public List<object> items=new List<object>();
            int total;
            // Undo of a first deployment removes the files the editor added, never
            // their directories. Treat only an empty editor-named tree as reusable.
            static bool EmptyTree(string path,int depth,ref int budget){
                if(depth>64||--budget<0)return false;
                foreach(var entry in Directory.EnumerateFileSystemEntries(path)){
                    var attr=File.GetAttributes(entry);
                    if((attr&(FileAttributes.Directory|FileAttributes.ReparsePoint))!=FileAttributes.Directory ||
                       !EmptyTree(entry,depth+1,ref budget))return false;
                }
                return true;
            }
            public void Collect(string folder,string prefix,bool world){
                foreach(string name in folders){
                    if(world&&name.StartsWith("development_"))continue;
                    string collection=Path.Combine(folder,name);
                    if(!Present(collection,true))continue;
                    foreach(var pack in Directory.EnumerateDirectories(collection)){
                        if(!Present(pack,true))continue;
                        string path=prefix+name+"/"+Path.GetFileName(pack);
                        string manifest=Path.Combine(pack,"manifest.json");
                        string raw=null;
                        if(Present(manifest,false)){
                            var bytes=Bytes(manifest,MaxManifest);
                            total+=bytes.Length;
                            if(total>16*MaxManifest)throw new TargetError("unsafe");
                            try{raw=new UTF8Encoding(false,true).GetString(bytes);}
                            catch(DecoderFallbackException){raw=null;}
                        }
                        else if(!world&&name.StartsWith("development_")&&
                            Regex.IsMatch(Path.GetFileName(pack),@"^SuperiorBridge-[0-9a-fA-F-]{36}$")){
                            int budget=10000;
                            if(EmptyTree(pack,0,ref budget))continue;
                        }
                        if(items.Count>=10000)throw new TargetError("unsafe");
                        items.Add(new {path,raw});
                    }
                }
            }
            public void Worlds(string root,string prefix){
                var worlds=Path.Combine(root,"minecraftWorlds");
                if(!Present(worlds,true))return;
                foreach(var world in Directory.EnumerateDirectories(worlds))
                    if(Present(world,true))Collect(world,"minecraftWorlds/"+prefix+Path.GetFileName(world)+"/",true);
            }
        }
        public List<object> Scan(string id){
            var found=new Inventory();
            string root=Resolve(id);
            found.Collect(root,"",false);
            found.Worlds(root,"");
            string users;
            if(userRoots.TryGetValue(id,out users)){
                foreach(var user in Directory.EnumerateDirectories(users)){
                    // GDK stores worlds per account, outside the shared pack root.
                    if(Same(Path.GetFileName(user),"shared")||!Present(user,true))continue;
                    string games=Path.Combine(user,"games"),data=Path.Combine(games,"com.mojang");
                    if(Present(games,true)&&Present(data,true))
                        found.Worlds(data,Identity(user).Substring(0,10)+"-");
                }
            }
            return found.items;
        }
    }
}
