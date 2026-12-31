"""Exercise byte delivery without a device. The local OS picker is not simulated here."""
import os
from pathlib import Path
import subprocess
import tempfile

ROOT=Path(__file__).resolve().parents[1]

JAVA=r"""
package app.ime.bridgemobile;
import java.io.*;
import java.nio.file.*;
import java.util.Arrays;

final class VerifyDelivery {
 static class Destination implements PackFiles.NewDocument {
  byte[] data=new byte[0];
  boolean opened,full,corrupt;
  public InputStream read(){return new ByteArrayInputStream(data);}
  public OutputStream write(){
   opened=true;
   return new OutputStream(){
    final ByteArrayOutputStream out=new ByteArrayOutputStream();
    public void write(int b)throws IOException{
     if(full&&out.size()>=2)throw new IOException("No space");
     out.write(b);
    }
    public void close(){data=out.toByteArray();if(corrupt)data[1]^=1;}
   };
  }
 }
 static void reject(File stage,String digest,Destination dest)throws Exception{
  try{PackFiles.publishNew(stage,digest,dest);throw new AssertionError("Accepted incomplete delivery");}
  catch(IOException expected){}
 }
 public static void main(String[] args)throws Exception{
  File file=new File(args[0],"candidate");
  byte[] bytes={1,2,3,4};
  Files.write(file.toPath(),bytes);
  String digest=PackFiles.digest(file);
  Destination dest=new Destination();
  PackFiles.publishNew(file,digest,dest);
  if(!Arrays.equals(dest.data,bytes))throw new AssertionError();
  dest.opened=false;
  reject(file,digest,dest);
  if(dest.opened||!Arrays.equals(dest.data,bytes))throw new AssertionError();
  Destination noSpace=new Destination();
  noSpace.full=true;reject(file,digest,noSpace);
  Destination corrupt=new Destination();
  corrupt.corrupt=true;reject(file,digest,corrupt);
  Files.write(file.toPath(),new byte[]{1,2,3,5});
  Destination fresh=new Destination();
  reject(file,digest,fresh);
  if(fresh.opened)throw new AssertionError();
  System.out.println("PASS Android host logic: staged corruption, nonempty URI, short write, readback, success");
 }
}
"""
CS=r"""
using System;
using System.IO;
using BridgePC;

class VerifyDelivery {
 static void Reject(DownloadFile plan,string proof,long size){
  try{plan.Commit(proof,size);throw new Exception("Unexpected success");}
  catch(IOException){}
  finally{plan.Cleanup();}
 }
 static void Check(string dest,string expected){
  if(File.ReadAllText(dest)!=expected)throw new Exception("Wrong final bytes");
 }
 public static void Main(string[] args){
  string dest=Path.Combine(args[0],"test.mcaddon");
  File.WriteAllText(dest,"old");
  var plan=new DownloadFile(dest);
  File.WriteAllText(plan.Stage,"new");
  string proof=DownloadFile.Proof(plan.Stage);
  plan.Cleanup(); // cancellation
  Check(dest,"old");
  plan=new DownloadFile(dest);
  File.WriteAllText(plan.Stage,"ne");
  Reject(plan,proof,3);
  Check(dest,"old");
  plan=new DownloadFile(dest);
  File.WriteAllText(plan.Stage,"bad");
  Reject(plan,proof,3);
  Check(dest,"old");
  plan=new DownloadFile(dest);
  File.WriteAllText(plan.Stage,"new");
  File.WriteAllText(dest,"outside");
  Reject(plan,proof,3);
  Check(dest,"outside");
  plan=new DownloadFile(dest);
  File.WriteAllText(plan.Stage,"new");
  using(var locked=new FileStream(dest,FileMode.Open,FileAccess.Read,FileShare.None))Reject(plan,proof,3);
  Check(dest,"outside");
  plan=new DownloadFile(dest);
  File.WriteAllText(plan.Stage,"new");
  plan.Commit(proof,3);
  plan.Cleanup();
  Check(dest,"new");
  string empty=Path.Combine(args[0],"other.mcpack");
  plan=new DownloadFile(empty);
  File.WriteAllText(plan.Stage,"new");
  plan.Commit(proof,3);
  plan.Cleanup();
  Check(empty,"new");
  Console.WriteLine("PASS Windows host logic: cancellation, interruption, altered bytes, external edit, locked file, replace, create");
 }
}
"""

def run(*args):
    subprocess.run(args,check=True)

def android(tmp):
    src=tmp/'VerifyDelivery.java'
    src.write_text(JAVA,encoding='utf8')
    run('javac','-encoding','UTF-8','-d',tmp,ROOT/'app/PackFiles.java',src)
    run('java','-cp',tmp,'app.ime.bridgemobile.VerifyDelivery',tmp)

def windows(tmp):
    src=tmp/'VerifyDelivery.cs'
    src.write_text(CS,encoding='utf8')
    # Compile the same self-contained helper as the host without GUI dependencies.
    host=(ROOT/'desktop/host/BridgePC.cs').read_text(encoding='utf8')
    source=tmp/'DownloadFile.cs'
    source.write_text('using System;\nusing System.IO;\nnamespace BridgePC {\n'+
        host[host.index('    internal sealed class DownloadFile {'):],encoding='utf8')
    csc=Path(os.environ['WINDIR'])/'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
    exe=tmp/'delivery.exe'
    run(csc,'/nologo','/warnaserror+','/codepage:65001','/out:'+str(exe),source,src)
    run(exe,tmp)

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as temp:
        if (ROOT/'app/PackFiles.java').is_file():android(Path(temp))
        elif os.name=='nt':windows(Path(temp))
        else:print('Windows host test requires the Windows checkout and .NET Framework')
