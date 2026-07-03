const si = require('systeminformation');

async function getHardwareStats() {
  try {
    const [cpuLoad, cpuData, mem, fsSize, graphics, network, ping] = await Promise.all([
      si.currentLoad(),
      si.cpu(),
      si.mem(),
      si.fsSize(),
      si.graphics(),
      si.networkInterfaceDefault(),
      si.inetLatency().catch(() => 45),
    ]);

    return {
      cpu: {
        name: `${cpuData.manufacturer} ${cpuData.brand}`.trim(),
        load: cpuLoad.currentLoad.toFixed(1),
      },
      ram: {
        total: (mem.total / 1024 / 1024 / 1024).toFixed(2),
        used: (mem.active / 1024 / 1024 / 1024).toFixed(2),
        percent: ((mem.active / mem.total) * 100).toFixed(0),
      },
      storage: fsSize
        .filter((disk) => /^[CD]:/i.test(disk.mount))
        .map((disk) => ({
          drive: disk.mount,
          usedPercent: Number(disk.use ?? 0).toFixed(0),
          total: (disk.size / 1024 / 1024 / 1024).toFixed(1),
          used: (disk.used / 1024 / 1024 / 1024).toFixed(1),
        })),
      gpu: graphics.controllers.map((gpu) => ({
        name: gpu.model ?? 'Desconhecida',
        vram: gpu.vram ?? 0,
      })),
      network: {
        interface: network || 'N/A',
        ping: (ping ?? 0).toFixed ? ping.toFixed(0) : String(ping),
      },
    };
  } catch (error) {
    console.error('Erro ao ler hardware avançado:', error);
    return null;
  }
}

module.exports = { getHardwareStats };
