using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Forms;

// Read-only Raw Input sink. Only the two known Sunday98 device IDs leave this process.
// No text translation, hooks, device commands, key suppression, or file logging.
internal sealed class KeyboardInput : NativeWindow, IDisposable {
    [StructLayout(LayoutKind.Sequential)] struct Device {
        public ushort page, usage; public uint flags; public IntPtr target;
    }
    [StructLayout(LayoutKind.Sequential)] struct DeviceEntry { public IntPtr handle; public uint type; }
    [DllImport("user32.dll", SetLastError=true)] static extern bool RegisterRawInputDevices(Device[] devices, uint count, uint size);
    [DllImport("user32.dll")] static extern uint GetRawInputData(IntPtr input, uint command, IntPtr data, ref uint size, uint headerSize);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern uint GetRawInputDeviceInfo(IntPtr device, uint command, StringBuilder data, ref uint size);
    [DllImport("user32.dll")] static extern uint GetRawInputDeviceList([In,Out] DeviceEntry[] entries, ref uint count, uint size);
    readonly Dictionary<IntPtr,bool> known = new Dictionary<IntPtr,bool>();
    readonly System.Windows.Forms.Timer parentTimer = new System.Windows.Forms.Timer();
    readonly int parent;
    static readonly int Header = IntPtr.Size == 8 ? 24 : 16;
    static void Send(string value) { try { Console.WriteLine(value); Console.Out.Flush(); } catch { Application.Exit(); } }
    bool Matches(IntPtr device) {
        bool result; if(known.TryGetValue(device,out result)) return result;
        uint count=0;GetRawInputDeviceInfo(device,0x20000007,null,ref count);
        if(count==0||count>4096) return false;
        StringBuilder name=new StringBuilder((int)count+1);
        if(GetRawInputDeviceInfo(device,0x20000007,name,ref count)==uint.MaxValue) return false;
        string path=name.ToString().ToUpperInvariant();
        result=path.Contains("VID_258A&PID_010C")||path.Contains("VID_3554&PID_FA09");known[device]=result;return result;
    }
    int DeviceCount() {
        uint count=0,size=(uint)Marshal.SizeOf(typeof(DeviceEntry));GetRawInputDeviceList(null,ref count,size);
        if(count==0||count>256)return 0;
        DeviceEntry[] devices=new DeviceEntry[count];if(GetRawInputDeviceList(devices,ref count,size)==uint.MaxValue)return 0;
        int matched=0;foreach(DeviceEntry d in devices)if(d.type==1&&Matches(d.handle))matched++;return matched;
    }
    KeyboardInput(int parentId) {
        parent=parentId;CreateHandle(new CreateParams{Caption="Sunday98 input counter",Parent=new IntPtr(-3)});
        Device[] devices={new Device{page=1,usage=6,flags=0x2100,target=Handle},new Device{page=0xff00,usage=1,flags=0x2100,target=Handle}};
        if(!RegisterRawInputDevices(devices,(uint)devices.Length,(uint)Marshal.SizeOf(typeof(Device))))throw new InvalidOperationException("Raw Input registration failed: "+Marshal.GetLastWin32Error());
        Send("{\"kind\":\"ready\",\"devices\":"+DeviceCount()+"}");
        parentTimer.Interval=3000;parentTimer.Tick+=(s,e)=>{try{if(Process.GetProcessById(parent).HasExited)Application.Exit();}catch{Application.Exit();}};parentTimer.Start();
    }
    protected override void WndProc(ref Message m) {
        if(m.Msg==0xfe) { known.Clear();Send("{\"kind\":\"reset\",\"devices\":"+DeviceCount()+"}"); }
        if(m.Msg==0xff) {
            uint size=0;
            if(GetRawInputData(m.LParam,0x10000003,IntPtr.Zero,ref size,(uint)Header)!=uint.MaxValue && size>=Header && size<8192) {
                IntPtr buffer=Marshal.AllocHGlobal((int)size);
                try {
                    if(GetRawInputData(m.LParam,0x10000003,buffer,ref size,(uint)Header)==size) {
                        IntPtr device=Marshal.ReadIntPtr(buffer,8);int type=Marshal.ReadInt32(buffer,0);
                        if(Matches(device)&&type==1&&size>=Header+16) {
                            int scan=(ushort)Marshal.ReadInt16(buffer,Header),flags=(ushort)Marshal.ReadInt16(buffer,Header+2),vk=(ushort)Marshal.ReadInt16(buffer,Header+6);
                            if(scan!=255&&vk<255)Send("{\"kind\":\"key\",\"scan\":"+scan+",\"flags\":"+flags+",\"vk\":"+vk+",\"down\":"+((flags&1)==0?"true":"false")+"}");
                        }
                        // Vendor reports are not decoded without a physically verified format.
                    }
                }finally{Marshal.FreeHGlobal(buffer);}
            }
        }
        base.WndProc(ref m);
    }
    public void Dispose(){parentTimer.Stop();parentTimer.Dispose();DestroyHandle();}
    [STAThread] static int Main(string[] args) {
        if(args.Length>0&&args[0]=="--self-test"){Send("{\"ok\":true,\"headerBytes\":"+Header+",\"deviceStructBytes\":"+Marshal.SizeOf(typeof(Device))+"}");return 0;}
        try{int pid=args.Length>0?int.Parse(args[0]):Process.GetCurrentProcess().Id;using(KeyboardInput input=new KeyboardInput(pid))Application.Run();return 0;}
        catch(Exception error){Send("{\"kind\":\"error\",\"message\":\""+error.Message.Replace("\\","/").Replace("\"","'")+"\"}");return 1;}
    }
}
