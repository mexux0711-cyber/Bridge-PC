using System;
using System.ComponentModel;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Windows.Forms;

namespace SuperiorBridge
{
    internal sealed class Window : Form
    {
        readonly CheckBox spanish = new CheckBox { Text = "Español" };
        readonly CheckBox owner = new CheckBox();
        readonly CheckBox recent = new CheckBox();
        readonly Label heading = new Label();
        readonly Label help = new Label();
        readonly ComboBox code = new ComboBox { MaxLength = 1024, DropDownHeight = 230 };
        readonly Button explain = new Button();
        readonly Button read = new Button();
        readonly Button copy = new Button();
        readonly TextBox report = new TextBox {
            ReadOnly = true, Multiline = true, ScrollBars = ScrollBars.Vertical,
            BackColor = Color.FromArgb(30, 30, 34), ForeColor = Color.WhiteSmoke,
            BorderStyle = BorderStyle.None
        };

        string T(string en, string es) { return spanish.Checked ? es : en; }

        internal Window()
        {
            Text = "Superior Bridge";
            Font = new Font("Segoe UI", 10);
            BackColor = Color.FromArgb(21, 21, 24);
            ForeColor = Color.WhiteSmoke;
            AutoScaleMode = AutoScaleMode.Dpi;
            StartPosition = FormStartPosition.CenterScreen;
            ClientSize = new Size(700, 590);
            MinimumSize = new Size(620, 470);
            var table = new TableLayoutPanel {
                Dock = DockStyle.Fill, Padding = new Padding(16, 10, 16, 10),
                ColumnCount = 3, RowCount = 8, AutoScroll = true
            };
            table.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 59));
            table.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
            table.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 182));
            foreach (int height in new [] { 63, 44, 59, 34, 34, 46, 0, 46 })
                table.RowStyles.Add(height > 0 ? new RowStyle(SizeType.Absolute, height) : new RowStyle(SizeType.Percent, 100));
            Controls.Add(table);
            using (Stream png = Assembly.GetExecutingAssembly().GetManifestResourceStream("superior.png"))
            using (var image = Image.FromStream(png))
                table.Controls.Add(new PictureBox { Image = new Bitmap(image, 96, 96), SizeMode = PictureBoxSizeMode.Zoom }, 0, 0);
            heading.Font = new Font("Segoe UI", 13, FontStyle.Bold);
            heading.TextAlign = help.TextAlign = ContentAlignment.MiddleLeft;
            help.ForeColor = Color.LightGray;
            table.Controls.Add(heading, 1, 0);
            table.Controls.Add(spanish, 2, 0);
            table.Controls.Add(code, 0, 1);
            table.SetColumnSpan(code, 2);
            table.Controls.Add(explain, 2, 1);
            Control[] rows = { help, owner, recent, read, report };
            for (int i = 0; i < rows.Length; i++)
            {
                table.Controls.Add(rows[i], 0, i + 2);
                table.SetColumnSpan(rows[i], 3);
            }
            table.Controls.Add(copy, 2, 7);
            foreach (Control item in table.Controls)
                item.Dock = DockStyle.Fill;
            foreach (Button button in new [] { explain, read, copy })
            {
                button.FlatStyle = FlatStyle.Flat;
                button.FlatAppearance.BorderSize = 0;
                button.BackColor = button == read ? Color.FromArgb(190, 9, 24) : Color.FromArgb(58, 58, 66);
            }
            code.Items.AddRange(new Check(false).Codes);
            code.KeyDown += (s, e) => {
                if (e.KeyCode == Keys.Enter) { explain.PerformClick(); e.SuppressKeyPress = true; }
            };
            spanish.Checked = System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "es";
            spanish.CheckedChanged += (s, e) => Translate();
            owner.CheckedChanged += (s, e) => {
                read.Enabled = owner.Checked;
                read.BackColor = owner.Checked ? Color.FromArgb(190, 9, 24) : Color.LightGray;
                if (!owner.Checked) recent.Checked = false;
            };
            explain.Click += (s, e) => {
                report.Text = new Check(spanish.Checked).Explain(code.Text);
                code.Text = "";
            };
            copy.Click += (s, e) => {
                try { Clipboard.SetText(report.Text); }
                catch (Exception) { MessageBox.Show(T("Select and copy the text manually.", "Selecciona y copia el texto manualmente.")); }
            };
            read.Click += (s, e) => ReadPhone();
            Translate();
        }

        void Translate()
        {
            heading.Text = T("Android installation", "Instalación en Android");
            help.Text = T("Or connect one phone authorized for USB debugging. Choose adb.exe from Google's Platform Tools. This check only reads information.",
                          "O conecta un teléfono autorizado para depuración USB. Elige adb.exe de Platform Tools de Google. Esta consulta solo lee información.");
            owner.Text = T("The owner authorizes this check on the only connected device.",
                           "El propietario autoriza la consulta en el único dispositivo conectado.");
            recent.Text = T("Also check recent system logs for installer codes linked to Superior Bridge.",
                            "Consultar también registros recientes del sistema para buscar códigos de Superior Bridge.");
            explain.Text = T("Explain code", "Explicar código");
            read.Text = T("Choose adb.exe and check", "Elegir adb.exe y consultar");
            copy.Text = T("Copy report", "Copiar informe");
            owner.Checked = recent.Checked = read.Enabled = false;
            read.BackColor = Color.LightGray;
            report.Text = T("Paste the installer code above or select one from the list to learn what it means. This works offline without a phone.",
                            "Pega arriba el código del instalador o selecciona uno de la lista para consultar su significado. Funciona sin conexión ni teléfono.");
        }

        void ReadPhone()
        {
            if (!owner.Checked) return;
            string path;
            using (var dialog = new OpenFileDialog { Filter = "Android SDK Platform Tools|adb.exe", RestoreDirectory = true })
            {
                if (dialog.ShowDialog(this) != DialogResult.OK) return;
                path = dialog.FileName;
            }
            bool logs = recent.Checked;
            var check = new Check(spanish.Checked);
            report.Text = T("Checking device…", "Consultando el dispositivo…");
            Enabled = false;
            UseWaitCursor = true;
            var worker = new BackgroundWorker();
            worker.DoWork += (s, e) => {
                string text;
                check.Report(path, null, true, logs, out text);
                e.Result = text;
            };
            worker.RunWorkerCompleted += (s, e) => {
                worker.Dispose();
                if (IsDisposed) return;
                report.Text = e.Error == null ? (string)e.Result : T("Unable to finish the check.", "No se pudo terminar la consulta.");
                UseWaitCursor = false;
                Enabled = true;
                owner.Checked = false;
            };
            worker.RunWorkerAsync();
        }

        [STAThread]
        static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new Window());
        }
    }
}
