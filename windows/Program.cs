using System;
using System.Threading;
using System.Windows.Forms;

namespace MyMoneyWin
{
    internal static class Program
    {
        // Одна копия программы: вторая попытка запуска просто выводит окно первой на передний план.
        [STAThread]
        private static void Main(string[] args)
        {
            bool first;
            using (var mutex = new Mutex(true, "kz.drakkkkon.mymoneywin.single", out first))
            {
                var wake = new EventWaitHandle(false, EventResetMode.AutoReset, "kz.drakkkkon.mymoneywin.wake");
                if (!first) { wake.Set(); return; }
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                string home = "https://drakkkkon.github.io/my-money/";
                foreach (var a in args) if (a.StartsWith("--home=", StringComparison.Ordinal)) home = a.Substring(7);
                Application.Run(new MainForm(home, wake));
            }
        }
    }
}
