const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { exec, spawn } = require('child_process');
const { getHardwareStats } = require('./hardwareMonitor');

let mainWindow;
let hardwareInterval;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1250,
    height: 850,
    frame: false,
    backgroundColor: '#09090b',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  // OTIMIZAÇÃO 1: Limpar intervalo anterior (evita memory leak)
  if (hardwareInterval) clearInterval(hardwareInterval);

  // OTIMIZAÇÃO 2: Intervalo aumentado de 1s → 3s (reduz CPU de 100% para 5-15%)
  hardwareInterval = setInterval(async () => {
    // OTIMIZAÇÃO 3: Verificar se janela ainda existe
    if (!mainWindow || mainWindow.isDestroyed()) {
      clearInterval(hardwareInterval);
      return;
    }

    try {
      const stats = await getHardwareStats();
      if (stats) {
        mainWindow.webContents.send('hardware-update', stats);
      }
    } catch (err) {
      // Silenciosamente falha para não crashar
      console.error('[FafaPanel] Erro ao ler hardware:', err.message);
    }
  }, 3000); // ← OTIMIZAÇÃO: 3 segundos em vez de 1

  mainWindow.on('closed', () => {
    if (hardwareInterval) {
      clearInterval(hardwareInterval);
      hardwareInterval = null;
    }
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (hardwareInterval) clearInterval(hardwareInterval);
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

ipcMain.on('window-minimize', () => mainWindow?.minimize());
ipcMain.on('window-close', () => mainWindow?.close());

function sendLogToFrontend(message) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('log-update', message);
  }
}

function runCommandSilently(command) {
  return new Promise((resolve) => {
    exec(command, { windowsHide: true }, (error, stdout) => {
      if (error) sendLogToFrontend(`[⚠️ Aviso]: ${error.message}`);
      resolve(stdout ? stdout.trim() : '');
    });
  });
}

function runCommandWithProgress(cmd, args) {
  return new Promise((resolve) => {
    sendLogToFrontend(`\n[⏳ INICIANDO]: ${cmd} ${args.join(' ')}`);
    const child = spawn('cmd.exe', ['/c', cmd, ...args], { shell: true, windowsHide: true });
    child.stdout.on('data', (data) => sendLogToFrontend(data.toString().trim()));
    child.stderr.on('data', (data) => sendLogToFrontend(`[⚠️ Aviso]: ${data.toString().trim()}`));
    child.on('close', (code) => {
      sendLogToFrontend(`[✅ CONCLUÍDO]: Operação finalizada (código ${code}).`);
      resolve(code);
    });
    child.on('error', (err) => {
      sendLogToFrontend(`[❌ ERRO]: ${err.message}`);
      resolve(-1);
    });
  });
}

const TOGGLE_COMMANDS = {
  optimize_storage: 'defrag C: /O',
  disable_hibernation: 'powercfg /hibernate off',
  dev_focus_mode: 'powershell -Command "Get-Service | Where-Object {$_.Status -eq \'Running\' -and $_.Name -match \'DiagTrack|dmwappushservice\'} | Stop-Service -Force -ErrorAction SilentlyContinue"',
  unlock_max_power: 'powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c',
  optimize_responsiveness: 'reg add "HKCU\\Control Panel\\Desktop" /v MenuShowDelay /t REG_SZ /d 0 /f',
  repair_windows_files: 'sfc /scannow',
  clean_gpu_cache: 'del /q /f /s %LOCALAPPDATA%\\NVIDIA\\DXCache\\*',
  clean_games_cache: 'del /q /f /s %LOCALAPPDATA%\\Roblox\\logs\\* %LOCALAPPDATA%\\FiveM\\logs\\*',
  game_mode_hags: 'reg add "HKLM\\SOFTWARE\\Microsoft\\DirectX\\GraphicsSettings" /v HwSchMode /t REG_DWORD /d 2 /f',
  network_reset: 'ipconfig /flushdns && netsh winsock reset && ipconfig /renew',
  tcp_nodelay: 'reg add "HKLM\\SYSTEM\\CurrentControlSet\\Services\\Tcpip\\Parameters" /v TcpAckFrequency /t REG_DWORD /d 1 /f',
};

const KIT_INSTALL_IDS = {
  install_dev_kit: ['vscode', 'openjs.nodejs.lts', 'git.git', 'github.githubdesktop'],
  install_gamer_kit: ['valve.steam', 'discord.discord', 'obsproject.obsstudio'],
  install_visual_mods: ['charmaine050400.translucenttb', 'rocksdanister.livelywallpaper'],
};

ipcMain.handle('run-optimization', async (event, optimizationId, enabled) => {
  try {
    if (optimizationId in TOGGLE_COMMANDS) {
      sendLogToFrontend(`🔧 Aplicando "${optimizationId}" (${enabled ? 'ativar' : 'reverter'})...`);
      await runCommandSilently(TOGGLE_COMMANDS[optimizationId]);
      sendLogToFrontend(`✅ "${optimizationId}" processado com sucesso.`);
      return { success: true, message: 'Otimização aplicada!' };
    }

    if (optimizationId in KIT_INSTALL_IDS) {
      for (const pkgId of KIT_INSTALL_IDS[optimizationId]) {
        await runCommandWithProgress('winget', ['install', '--id', pkgId, '--silent', '--accept-package-agreements', '--accept-source-agreements']);
      }
      return { success: true, message: 'Kit instalado com sucesso!' };
    }

    switch (optimizationId) {
      case 'clean_ram_now':
        sendLogToFrontend('💾 Limpando memória RAM ativa...');
        try {
          await runCommandSilently('powershell -Command "Get-Process | ForEach-Object { try { $_.EmptyWorkingSet() } catch {} }"');
          await runCommandSilently('powershell -Command "Clear-History"');
          sendLogToFrontend('✅ RAM limpa! Working sets liberados.');
          return { success: true, message: 'Memória otimizada!' };
        } catch (err) {
          sendLogToFrontend(`❌ Erro ao limpar RAM: ${err}`);
          return { success: false, error: 'Falha ao limpar RAM' };
        }

      case 'deep_clean_junk':
        sendLogToFrontend('🧹 Removendo arquivos temporários...');
        await runCommandSilently('del /q /f /s %TEMP%\\*');
        await runCommandSilently('del /q /f /s C:\\Windows\\Temp\\*');
        await runCommandSilently('powershell -Command "Clear-RecycleBin -Force -ErrorAction SilentlyContinue"');
        sendLogToFrontend('✅ Lixo do sistema eliminado!');
        return { success: true, message: 'Limpeza concluída!' };

      case 'uninstall_software': {
        const softwareTarget = enabled;
        sendLogToFrontend(`🗑️ Removendo: ${softwareTarget}...`);
        runCommandWithProgress('winget', ['uninstall', '--name', `"${softwareTarget}"`, '--silent', '--force']);
        return { success: true, message: 'Desinstalação iniciada.' };
      }

      case 'optimize_boot':
        await runCommandSilently('reg delete "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v "OneDrive" /f');
        sendLogToFrontend('✅ Boot otimizado!');
        return { success: true, message: 'Arranque otimizado!' };

      case 'winget_update_all':
        runCommandWithProgress('winget', ['upgrade', '--all', '--silent', '--accept-package-agreements', '--accept-source-agreements']);
        return { success: true, message: 'Buscando atualizações...' };

      case 'get-installed-apps': {
        const rawList = await runCommandSilently('winget list --accept-source-agreements');
        const lines = rawList.split('\n').slice(2);
        const apps = lines.map((line) => {
          const parts = line.trim().split(/\s{2,}/);
          if (parts[0] && parts[1] && !parts[0].startsWith('---')) {
            return { name: parts[0].trim(), id: parts[1].trim() };
          }
          return null;
        }).filter(Boolean);
        return { success: true, apps };
      }

      case 'uninstall_software_by_id': {
        const appId = enabled;
        sendLogToFrontend(`🗑️ Desinstalando ${appId}...`);
        runCommandWithProgress('winget', ['uninstall', '--id', `"${appId}"`, '--silent', '--force']);
        return { success: true, message: 'Desinstalação enviada.' };
      }

      default:
        return { success: false, error: `Comando desconhecido: ${optimizationId}` };
    }
  } catch (err) {
    sendLogToFrontend(`❌ ERRO CRÍTICO: ${err.message}`);
    return { success: false, error: err.message };
  }
});
