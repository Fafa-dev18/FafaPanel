import { useState, useEffect, useRef, useMemo } from 'react';
import { Zap, Package, Trash2, Activity } from 'lucide-react';
import Optimizer from './Optimizer';
import SoftwareManager from './SoftwareManager';
import type { HardwareStats, InstalledApp } from './types/electron';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'optimizer' | 'software' | 'uninstaller'>('dashboard');
  const [hardware, setHardware] = useState<HardwareStats | null>(null);
  const [installedApps, setInstalledApps] = useState<InstalledApp[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingApps, setLoadingApps] = useState(false);

  // OTIMIZAÇÃO: useRef para evitar múltiplos listeners
  const hardwareListenerRef = useRef(false);

  useEffect(() => {
    // OTIMIZAÇÃO: Listener único, não duplicado
    if (!hardwareListenerRef.current) {
      hardwareListenerRef.current = true;
      window.electronAPI?.onHardwareData((data) => {
        setHardware(data);
      });
    }
  }, []);

  const fetchInstalledApps = async () => {
    setLoadingApps(true);
    try {
      const result = await window.electronAPI.runOptimization('get-installed-apps', true);
      if (result.success && result.apps) {
        setInstalledApps(result.apps);
      }
    } catch (err) {
      console.error('[FafaPanel] Erro ao carregar apps:', err);
    } finally {
      setLoadingApps(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'uninstaller') {
      fetchInstalledApps();
    }
  }, [activeTab]);

  const handleRowUninstall = async (id: string) => {
    if (window.confirm(`Deseja remover o aplicativo "${id}"?`)) {
      await window.electronAPI.runOptimization('uninstall_software_by_id', id);
      setTimeout(fetchInstalledApps, 3000);
    }
  };

  // OTIMIZAÇÃO: useMemo para evitar re-filtro desnecessário
  const filteredApps = useMemo(() => 
    installedApps.filter((app) => 
      app.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      app.id.toLowerCase().includes(searchQuery.toLowerCase())
    ),
    [installedApps, searchQuery]
  );

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100">
      {/* SIDEBAR */}
      <aside className="w-64 bg-zinc-900 border-r border-zinc-800 flex flex-col">
        <div className="p-6 border-b border-zinc-800">
          <h1 className="text-2xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-orange-400">FafaPanel</h1>
          <p className="text-xs text-zinc-500 mt-1">v1.0.0 • Otimizador Windows</p>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: Activity },
            { id: 'optimizer', label: 'Otimizações', icon: Zap },
            { id: 'software', label: 'Software', icon: Package },
            { id: 'uninstaller', label: 'Desinstalar', icon: Trash2 },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as typeof activeTab)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                activeTab === id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-zinc-400 hover:bg-zinc-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-zinc-800 space-y-2">
          <button
            onClick={() => window.electronAPI?.minimizeWindow?.()}
            className="w-full bg-zinc-800 hover:bg-zinc-700 px-4 py-2 rounded-lg text-xs font-medium transition"
          >
            Minimizar
          </button>
          <button
            onClick={() => window.electronAPI?.closeWindow?.()}
            className="w-full bg-red-600 hover:bg-red-500 px-4 py-2 rounded-lg text-xs font-medium transition"
          >
            Fechar
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 overflow-y-auto bg-zinc-950/50">
        <div className="p-8">
          {/* DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-8">
              <div>
                <h2 className="text-3xl font-bold tracking-tight mb-2">Dashboard do Sistema</h2>
                <p className="text-zinc-400">Monitoramento em tempo real (atualiza a cada 3 segundos para otimizar CPU)</p>
              </div>

              {hardware ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* CPU */}
                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
                    <div className="text-xs font-mono text-zinc-500 mb-2">PROCESSADOR</div>
                    <div className="text-lg font-bold text-zinc-100 truncate">{hardware.cpu.name}</div>
                    <div className="mt-4 bg-zinc-800 rounded-full h-2 overflow-hidden">
                      <div className="bg-indigo-500 h-full transition-all" style={{ width: `${parseFloat(hardware.cpu.load)}%` }} />
                    </div>
                    <div className="text-xs text-zinc-400 mt-2">{hardware.cpu.load}% de carga</div>
                  </div>

                  {/* RAM */}
                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
                    <div className="text-xs font-mono text-zinc-500 mb-2">MEMÓRIA RAM</div>
                    <div className="text-sm font-bold text-zinc-100">{hardware.ram.used} / {hardware.ram.total} GB</div>
                    <div className="mt-4 bg-zinc-800 rounded-full h-2 overflow-hidden">
                      <div className="bg-emerald-500 h-full transition-all" style={{ width: `${parseFloat(hardware.ram.percent)}%` }} />
                    </div>
                    <div className="text-xs text-zinc-400 mt-2">{hardware.ram.percent}% utilizado</div>
                  </div>

                  {/* ARMAZENAMENTO */}
                  {hardware.storage.map((disk) => (
                    <div key={disk.drive} className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
                      <div className="text-xs font-mono text-zinc-500 mb-2">{disk.drive}</div>
                      <div className="text-sm font-bold text-zinc-100">{disk.used} / {disk.total} GB</div>
                      <div className="mt-4 bg-zinc-800 rounded-full h-2 overflow-hidden">
                        <div className="bg-orange-500 h-full transition-all" style={{ width: `${disk.usedPercent}%` }} />
                      </div>
                      <div className="text-xs text-zinc-400 mt-2">{disk.usedPercent}% cheio</div>
                    </div>
                  ))}

                  {/* GPU */}
                  {hardware.gpu.length > 0 && (
                    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
                      <div className="text-xs font-mono text-zinc-500 mb-2">PLACA DE VÍDEO</div>
                      <div className="text-sm font-bold text-zinc-100 truncate">{hardware.gpu[0].name}</div>
                      <div className="text-xs text-zinc-400 mt-2">VRAM: {hardware.gpu[0].vram} MB</div>
                    </div>
                  )}

                  {/* REDE */}
                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
                    <div className="text-xs font-mono text-zinc-500 mb-2">REDE</div>
                    <div className="text-sm font-bold text-zinc-100">{hardware.network.interface}</div>
                    <div className="text-xs text-zinc-400 mt-2">Ping: {hardware.network.ping}ms</div>
                  </div>
                </div>
              ) : (
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-12 text-center text-zinc-500 animate-pulse">
                  ⏳ Carregando dados de hardware...
                </div>
              )}
            </div>
          )}

          {/* OTIMIZADOR */}
          {activeTab === 'optimizer' && <Optimizer />}

          {/* GERENCIADOR DE SOFTWARE */}
          {activeTab === 'software' && <SoftwareManager />}

          {/* DESINSTALADOR */}
          {activeTab === 'uninstaller' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-3xl font-bold tracking-tight mb-2 flex items-center gap-2">
                  <Trash2 className="text-red-500 w-7 h-7" /> Desinstalador
                </h2>
                <p className="text-zinc-400">Remova programas de forma segura</p>
              </div>

              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-zinc-100">Programas Instalados</h3>
                    <p className="text-xs text-zinc-400 mt-1">Total: {installedApps.length} aplicativos</p>
                  </div>
                  <button
                    onClick={fetchInstalledApps}
                    disabled={loadingApps}
                    className="bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 px-4 py-2 rounded-lg text-xs font-mono transition text-zinc-300 disabled:opacity-50"
                  >
                    {loadingApps ? 'Atualizando...' : 'Recarregar 🔄'}
                  </button>
                </div>

                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Pesquisar por nome ou ID..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-xs text-zinc-200 focus:outline-none focus:border-red-500 font-mono mb-4"
                />
              </div>

              <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                {loadingApps ? (
                  <div className="text-center py-12 text-zinc-500 text-xs font-medium animate-pulse">
                    ⏳ Carregando lista de softwares...
                  </div>
                ) : filteredApps.length === 0 ? (
                  <div className="text-center py-12 text-zinc-600 text-xs font-mono">
                    Nenhum aplicativo encontrado.
                  </div>
                ) : (
                  <div className="max-h-[600px] overflow-y-auto divide-y divide-zinc-800/60">
                    {filteredApps.map((app, idx) => (
                      <div key={idx} className="p-4 flex items-center justify-between hover:bg-zinc-950/40 transition-colors">
                        <div className="flex flex-col gap-1 pr-4 truncate flex-1">
                          <span className="text-xs font-bold text-zinc-200 truncate">{app.name}</span>
                          <span className="text-[10px] font-mono text-zinc-500 truncate">ID: {app.id}</span>
                        </div>
                        <button
                          onClick={() => handleRowUninstall(app.id)}
                          className="bg-red-950/40 hover:bg-red-600 hover:text-zinc-100 border border-red-900/60 text-red-400 font-bold text-[11px] px-4 py-2 rounded-lg transition shrink-0"
                        >
                          Remover
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
