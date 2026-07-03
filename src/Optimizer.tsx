import { useState, useEffect, useRef } from 'react';
import { Shield, Zap, Wifi, Cpu, Loader2, Terminal, Clock } from 'lucide-react';

interface OptimizationItem {
  id: string;
  title: string;
  description: string;
  category: 'sistema' | 'jogos_rede';
  isAdvanced: boolean;
}

const OPTIMIZATIONS: OptimizationItem[] = [
  { id: 'optimize_storage', title: 'Otimizar SSD/HDD (TRIM & Defrag)', description: 'Ativa o comando TRIM para SSDs e executa a desfragmentação inteligente em HDDs em segundo plano para acelerar a leitura de arquivos.', category: 'sistema', isAdvanced: false },
  { id: 'disable_hibernation', title: 'Desativar Hibernação & Fast Startup', description: 'Remove o arquivo oculto hiberfil.sys, liberando gigabytes de espaço no seu disco principal e prevenindo bugs de memória.', category: 'sistema', isAdvanced: false },
  { id: 'dev_focus_mode', title: 'Modo Foco DEV / Trabalho', description: 'Pausa serviços secundários desnecessários do Windows e congela temporariamente os processos de telemetria e coleta de dados.', category: 'sistema', isAdvanced: true },
  { id: 'unlock_max_power', title: 'Desbloquear Energia Máxima da CPU', description: 'Força o plano de energia do Windows para Desempenho Máximo, evitando quedas de clock ou oscilações nos núcleos do processador.', category: 'sistema', isAdvanced: false },
  { id: 'optimize_responsiveness', title: 'Otimizar Resposta do Sistema', description: 'Reduz o delay de exibição de menus, acelera animações nativas de janelas e otimiza o tempo de resposta de periféricos.', category: 'sistema', isAdvanced: false },
  { id: 'repair_windows_files', title: 'Reparar Arquivos Corrompidos (SFC/DISM)', description: 'Executa uma varredura profunda no Windows para encontrar, reparar e substituir arquivos do sistema que estejam danificados.', category: 'sistema', isAdvanced: true },
  { id: 'clean_gpu_cache', title: 'Limpeza Profunda de Cache de Vídeo', description: 'Elimina o cache acumulado do DirectX, Shader Cache e diretórios gráficos para remover stutters e travamentos em jogos.', category: 'jogos_rede', isAdvanced: false },
  { id: 'clean_games_cache', title: 'Limpeza de Cache de Jogos', description: 'Apaga arquivos temporários pesados e logs acumulados de plataformas como Roblox, FiveM e Valorant, reduzindo crashes.', category: 'jogos_rede', isAdvanced: false },
  { id: 'game_mode_hags', title: 'Ativar Modo Jogo & HAGS', description: 'Configura o Agendamento de GPU acelerado por Hardware e prioriza os recursos de hardware para o jogo que estiver em primeiro plano.', category: 'jogos_rede', isAdvanced: false },
  { id: 'network_reset', title: 'Rede: Reset Completo', description: 'Limpa as tabelas de IP, realiza o flush do DNS, renova o DHCP e restaura o Winsock para corrigir instabilidades na internet.', category: 'jogos_rede', isAdvanced: false },
  { id: 'tcp_nodelay', title: 'Rede: Reduzir Ping (TCP NoDelay)', description: 'Desativa o algoritmo de Nagle aplicando chaves de registro para forçar o envio imediato de pacotes de rede.', category: 'jogos_rede', isAdvanced: true },
];

export default function Optimizer() {
  const [states, setStates] = useState<Record<string, boolean>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>(['[Dogoptimizer]: Terminal de monitoramento ativo e aguardando comandos...']);
  const [autoCleanRAM, setAutoCleanRAM] = useState(false);
  const [autoCleanInterval, setAutoCleanInterval] = useState(5); // minutos
  const [nextCleanTime, setNextCleanTime] = useState<string>('');

  const consoleEndRef = useRef<HTMLDivElement>(null);
  const cleanupIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    window.electronAPI?.onLogUpdate((message: string) => {
      setLogs((prev) => [...prev, message]);
    });
  }, []);

  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Limpeza automática de RAM
  useEffect(() => {
    if (autoCleanRAM) {
      const intervalMs = autoCleanInterval * 60 * 1000;
      
      const performClean = async () => {
        await window.electronAPI.runOptimization('clean_ram_now', true);
        const nextTime = new Date(Date.now() + intervalMs);
        setNextCleanTime(nextTime.toLocaleTimeString('pt-BR'));
      };

      // Primeira limpeza
      performClean();

      // Limpar a cada intervalo
      cleanupIntervalRef.current = setInterval(performClean, intervalMs);

      return () => {
        if (cleanupIntervalRef.current) clearInterval(cleanupIntervalRef.current);
      };
    }
  }, [autoCleanRAM, autoCleanInterval]);

  const handleToggle = async (id: string) => {
    const currentState = !!states[id];
    const newState = !currentState;

    setLoadingId(id);
    try {
      const result = await window.electronAPI.runOptimization(id, newState);
      if (result.success) {
        setStates((prev) => ({ ...prev, [id]: newState }));
      } else {
        setLogs((prev) => [...prev, `[ERRO]: ${result.error}`]);
      }
    } catch (err) {
      console.error(err);
      setLogs((prev) => [...prev, '[FALHA CRÍTICA]: Falha ao tentar aplicar a modificação no sistema.']);
    } finally {
      setLoadingId(null);
    }
  };

  const renderCategory = (categoryName: OptimizationItem['category'], title: string, icon: React.ReactNode) => {
    const items = OPTIMIZATIONS.filter((opt) => opt.category === categoryName);
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 border-b border-zinc-800 pb-2">
          {icon}
          <h3 className="text-lg font-bold tracking-tight text-zinc-300">{title}</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {items.map((opt) => (
            <div key={opt.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 flex flex-col justify-between hover:border-zinc-700 transition-all shadow-md">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-mono text-zinc-500">ID: {opt.id}</span>
                  {opt.isAdvanced ? (
                    <span className="flex items-center gap-1 text-xs font-semibold bg-red-500/10 text-red-400 px-2.5 py-1 rounded-full border border-red-500/20">
                      <Shield className="w-3 h-3" /> Avançado
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-xs font-semibold bg-emerald-500/10 text-emerald-400 px-2.5 py-1 rounded-full border border-emerald-500/20">
                      <Shield className="w-3 h-3" /> Seguro
                    </span>
                  )}
                </div>
                <h4 className="text-base font-bold text-zinc-100">{opt.title}</h4>
                <p className="text-xs text-zinc-400 mt-2 leading-relaxed mb-6">{opt.description}</p>
              </div>
              <div className="flex justify-between items-center pt-4 border-t border-zinc-800/50">
                <span className="text-xs text-zinc-400">Status</span>
                <button
                  disabled={loadingId === opt.id}
                  onClick={() => handleToggle(opt.id)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none disabled:opacity-50 ${states[opt.id] ? 'bg-indigo-600' : 'bg-zinc-700'}`}
                >
                  {loadingId === opt.id ? (
                    <Loader2 className="w-4 h-4 animate-spin text-zinc-100 mx-auto" />
                  ) : (
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${states[opt.id] ? 'translate-x-6' : 'translate-x-1'}`} />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-12 pb-48">
      <div>
        <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Zap className="text-indigo-500 w-6 h-6 animate-pulse" /> Central de Otimizações
        </h2>
        <p className="text-zinc-400 text-sm mt-1">Gerencie configurações críticas do sistema operacional e monitore as alterações nativas aplicadas.</p>
      </div>

      {/* LIMPEZA AUTOMÁTICA DE RAM */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-5 h-5 text-orange-400" />
          <h3 className="text-lg font-bold text-zinc-100">Limpeza Automática de RAM</h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-zinc-950 rounded-lg p-4">
            <p className="text-xs text-zinc-400 mb-2">Status</p>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${autoCleanRAM ? 'bg-green-500 animate-pulse' : 'bg-zinc-600'}`} />
              <span className="text-sm font-bold text-zinc-200">{autoCleanRAM ? 'Ativo' : 'Inativo'}</span>
            </div>
          </div>

          <div className="bg-zinc-950 rounded-lg p-4">
            <p className="text-xs text-zinc-400 mb-2">Intervalo</p>
            <select
              value={autoCleanInterval}
              onChange={(e) => setAutoCleanInterval(Number(e.target.value))}
              disabled={autoCleanRAM}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-orange-500"
            >
              <option value={1}>1 minuto</option>
              <option value={3}>3 minutos</option>
              <option value={5}>5 minutos</option>
              <option value={10}>10 minutos</option>
              <option value={15}>15 minutos</option>
              <option value={30}>30 minutos</option>
            </select>
          </div>

          <div className="bg-zinc-950 rounded-lg p-4">
            <p className="text-xs text-zinc-400 mb-2">Próx. Limpeza</p>
            <p className="text-sm font-bold text-zinc-200">{nextCleanTime || '—'}</p>
          </div>
        </div>

        <button
          onClick={() => setAutoCleanRAM(!autoCleanRAM)}
          className={`mt-4 w-full py-2 px-4 rounded-lg font-bold text-xs transition flex items-center justify-center gap-2 ${
            autoCleanRAM
              ? 'bg-orange-600 hover:bg-orange-500 text-white'
              : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
          }`}
        >
          <Clock className="w-4 h-4" />
          {autoCleanRAM ? 'Desativar Limpeza Automática' : 'Ativar Limpeza Automática'}
        </button>
      </div>

      {renderCategory('sistema', 'SISTEMA E DESEMPENHO (WINDOWS)', <Cpu className="w-5 h-5 text-indigo-400" />)}
      {renderCategory('jogos_rede', 'JOGOS, REDE E PLACA DE VÍDEO', <Wifi className="w-5 h-5 text-emerald-400" />)}

      <div className="fixed bottom-0 right-0 left-64 bg-zinc-950 border-t border-zinc-800 p-4 h-44 shadow-2xl z-50 flex flex-col gap-2">
        <div className="flex items-center gap-2 text-xs font-mono font-bold text-zinc-400 border-b border-zinc-900 pb-1.5">
          <Terminal className="w-4 h-4 text-indigo-400" /> STATUS DOS COMANDOS EXECUTADOS NO WINDOWS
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
