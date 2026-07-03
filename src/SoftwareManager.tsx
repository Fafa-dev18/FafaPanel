import { useState, useEffect, useRef } from 'react';
import { Package, Download, RefreshCw, Loader2, Terminal } from 'lucide-react';

interface SoftwareKit {
  id: string;
  title: string;
  description: string;
  apps: string[];
}

const KITS: SoftwareKit[] = [
  { id: 'winget_update_all', title: 'Atualizar Sistema Geral', description: 'Verifica todos os programas instalados na sua máquina e atualiza-os em lote de forma 100% automatizada.', apps: ['Todos os softwares elegíveis do PC'] },
  { id: 'install_dev_kit', title: 'Kit de Desenvolvimento (DEV)', description: 'Instala o ecossistema essencial para programação sem precisar de abrir o navegador ou instaladores manuais.', apps: ['VS Code', 'Node.js LTS', 'Git Client', 'GitHub Desktop'] },
  { id: 'install_gamer_kit', title: 'Kit Gamer Avançado', description: 'Prepara a máquina com as principais plataformas de jogos e softwares de comunicação do mercado.', apps: ['Steam Client', 'Discord', 'OBS Studio'] },
  { id: 'install_visual_mods', title: 'Customização Visual Windows', description: 'Instala utilitários para modernizar o aspeto visual do Windows, deixando a barra transparente e fundo animado.', apps: ['TranslucentTB', 'Lively Wallpaper'] },
];

export default function SoftwareManager() {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>(['[Dogoptimizer]: Gestor de Softwares pronto para instalações...']);

  const consoleEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.electronAPI?.onLogUpdate((message: string) => {
      setLogs((prev) => [...prev, message]);
    });
  }, []);

  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const handleInstall = async (id: string) => {
    setLoadingId(id);
    try {
      const result = await window.electronAPI.runOptimization(id, true);
      setLogs((prev) => [...prev, `[INFO]: ${result.message ?? result.error}`]);
    } catch (err) {
      console.error(err);
      setLogs((prev) => [...prev, '[ERRO]: Falha ao tentar iniciar o instalador Winget.']);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="space-y-6 pb-48">
      <div>
        <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Package className="text-orange-500 w-6 h-6 animate-pulse" /> Gerenciador de Softwares
        </h2>
        <p className="text-zinc-400 text-sm mt-1">Instale kits completos de aplicações ou atualize os seus programas usando o Windows Package Manager (Winget).</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {KITS.map((kit) => (
          <div key={kit.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 flex flex-col justify-between hover:border-zinc-700 transition-all shadow-lg">
            <div>
              <h3 className="text-lg font-bold text-zinc-100 flex items-center justify-between">
                {kit.title}
                {kit.id === 'winget_update_all' ? <RefreshCw className="w-4 h-4 text-orange-400" /> : <Download className="w-4 h-4 text-indigo-400" />}
              </h3>
              <p className="text-xs text-zinc-400 mt-2 leading-relaxed mb-4">{kit.description}</p>

              <div className="flex flex-wrap gap-1.5 mb-6">
                {kit.apps.map((app, idx) => (
                  <span key={idx} className="bg-zinc-950 border border-zinc-800/80 px-2.5 py-1 rounded text-[11px] font-mono text-zinc-300">{app}</span>
                ))}
              </div>
            </div>

            <button
              disabled={loadingId !== null}
              onClick={() => handleInstall(kit.id)}
              className="w-full bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-zinc-100 font-semibold text-xs py-2.5 px-4 rounded-lg transition flex items-center justify-center gap-2"
            >
              {loadingId === kit.id ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> A processar...
                </>
              ) : (
                <>{kit.id === 'winget_update_all' ? 'Buscar Atualizações' : 'Instalar Kit Completo'}</>
              )}
            </button>
          </div>
        ))}
      </div>

      <div className="fixed bottom-0 right-0 left-64 bg-zinc-950 border-t border-zinc-800 p-4 h-44 shadow-2xl z-50 flex flex-col gap-2">
        <div className="flex items-center gap-2 text-xs font-mono font-bold text-zinc-400 border-b border-zinc-900 pb-1.5">
          <Terminal className="w-4 h-4 text-orange-500" /> STATUS DO INSTALADOR (WINGET EM TEMPO REAL)
        </div>
        <div className="flex-1 bg-zinc-900/60 rounded-lg p-3 font-mono text-xs text-zinc-300 overflow-y-auto space-y-1 select-text border border-zinc-900/40 custom-scrollbar">
          {logs.map((log, index) => (
            <div key={index} className="whitespace-pre-wrap leading-relaxed">{log}</div>
          ))}
          <div ref={consoleEndRef} />
        </div>
      </div>
    </div>
  );
}
