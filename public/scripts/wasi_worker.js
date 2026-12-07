
/**
 * WASI Worker with SharedArrayBuffer correlation for stdin.
 * Based on standard WASI snapshot_preview1 specifications.
 */
function detectBrowser() {
  const ua = self.navigator.userAgent;
  if (ua.includes("Brave") || self.navigator.brave) return "Brave";
  if (ua.includes("Edg/")) return "Edge";
  if (ua.includes("OPR/") || ua.includes("Opera")) return "Opera";
  if (ua.includes("Chrome/")) return "Chrome";
  if (ua.includes("Firefox/")) return "Firefox";
  if (ua.includes("Safari/")) return "Safari";
  return "Web Browser";
}

const browserName = detectBrowser();

function detectLanguage() {
  return self.navigator.language || "unknown";
}

const systemLanguage = detectLanguage();

/*
 * Protocolo de stdin (SharedArrayBuffer):
 *   Int32 [0] estado: 0 = vacío (el worker espera), 1 = hay datos, 2 = EOF
 *   Int32 [1] longitud en bytes de los datos
 *   bytes [8 ..] datos UTF-8 (hasta STDIN_CAPACITY)
 * Cuando el programa necesita leer y no queda nada pendiente, el worker envía
 * {type: "stdin"} al hilo principal y se bloquea con Atomics.wait hasta que
 * este escribe una línea completa (o marca EOF).
 */
const STDIN_HEADER = 8;

self.onmessage = async (e) => {
  const { wasmUrl, sab, resolution, cpuCores, gpuRenderer, tabMemoryMB } = e.data;
  if (!sab) {
    console.error("wasi_worker.js: No SharedArrayBuffer provided");
    return;
  }

  const screenResolution = resolution || "unknown";
  const cores = cpuCores || 0;
  const domain = self.location.hostname || "unknown";
  const gpu = gpuRenderer || "unknown";
  // Medida en el hilo principal: performance.memory dentro del worker solo vería su propio heap.
  const tabMemory = tabMemoryMB >>> 0;

  const ctrl = new Int32Array(sab, 0, 2);
  const stdinData = new Uint8Array(sab, STDIN_HEADER);
  const dec = new TextDecoder();

  let instance;
  // Bytes ya recibidos del hilo principal y aún no entregados al programa.
  let pending = new Uint8Array(0);
  let pendingPos = 0;
  let stdinEof = false;
  // La salida se agrupa y se envía antes de bloquearse en stdin o al terminar:
  // con stdout sin búfer (setbuf(stdout, NULL)) habría un postMessage por printf.
  let outBuffer = "";
  const flushOutput = () => {
    if (outBuffer) {
      self.postMessage({ type: "output", data: outBuffer });
      outBuffer = "";
    }
  };
  let exited = false;
  const finish = (code) => {
    if (exited) return;
    exited = true;
    flushOutput();
    self.postMessage({ type: "exit", code });
  };

  const waitForStdin = () => {
    flushOutput();
    self.postMessage({ type: "stdin" });
    Atomics.wait(ctrl, 0, 0);
    const state = Atomics.load(ctrl, 0);
    if (state === 2) {
      stdinEof = true;
    } else {
      const len = ctrl[1];
      pending = stdinData.slice(0, len);
      pendingPos = 0;
    }
    Atomics.store(ctrl, 0, 0);
  };

  // WASI Error Codes
  const WASI_ESUCCESS = 0;
  const WASI_EBADF = 8;
  const WASI_ENOSYS = 52;
  const WASI_ESPIPE = 70;
  const WASI_ENOTCAPABLE = 76;

  const imports = {
    env: {
      getTabMemoryMB: () => tabMemory,
      getBrowserNameLen: () => browserName.length,
      getBrowserName: (ptr) => {
        const memory = new Uint8Array(instance.exports.memory.buffer);
        const encoded = new TextEncoder().encode(browserName);
        memory.set(encoded, ptr);
      },
      getLanguageLen: () => systemLanguage.length,
      getLanguage: (ptr) => {
        const memory = new Uint8Array(instance.exports.memory.buffer);
        const encoded = new TextEncoder().encode(systemLanguage);
        memory.set(encoded, ptr);
      },
      getResolutionLen: () => screenResolution.length,
      getResolution: (ptr) => {
        const memory = new Uint8Array(instance.exports.memory.buffer);
        const encoded = new TextEncoder().encode(screenResolution);
        memory.set(encoded, ptr);
      },
      getCpuCores: () => cores,
      getDomainLen: () => domain.length,
      getDomain: (ptr) => {
        const memory = new Uint8Array(instance.exports.memory.buffer);
        const encoded = new TextEncoder().encode(domain);
        memory.set(encoded, ptr);
      },
      getGpuLen: () => gpu.length,
      getGpu: (ptr) => {
        const memory = new Uint8Array(instance.exports.memory.buffer);
        const encoded = new TextEncoder().encode(gpu);
        memory.set(encoded, ptr);
      },
    },
    wasi_snapshot_preview1: {
      // Write to a file descriptor
      fd_write: (fd, iovs_ptr, iovs_len, nwritten_ptr) => {
        if (fd !== 1 && fd !== 2) return WASI_EBADF;
        const memory = new Uint8Array(instance.exports.memory.buffer);
        const view = new DataView(instance.exports.memory.buffer);
        let written = 0;

        for (let i = 0; i < iovs_len; i++) {
          const ptr = view.getUint32(iovs_ptr + i * 8, true);
          const len = view.getUint32(iovs_ptr + i * 8 + 4, true);
          if (len === 0) continue;
          // {stream: true}: un carácter UTF-8 puede llegar partido entre dos escrituras
          outBuffer += dec.decode(memory.subarray(ptr, ptr + len), { stream: true });
          written += len;
        }
        if (outBuffer.length > 8192) flushOutput();

        view.setUint32(nwritten_ptr, written, true);
        return WASI_ESUCCESS;
      },

      // Read from a file descriptor (stdin)
      fd_read: (fd, iovs_ptr, iovs_len, nread_ptr) => {
        if (fd !== 0) return WASI_EBADF;

        if (pendingPos >= pending.length && !stdinEof) waitForStdin();

        const view = new DataView(instance.exports.memory.buffer);
        const memory = new Uint8Array(instance.exports.memory.buffer);
        let totalRead = 0;

        for (let i = 0; i < iovs_len && pendingPos < pending.length; i++) {
          const ptr = view.getUint32(iovs_ptr + i * 8, true);
          const len = view.getUint32(iovs_ptr + i * 8 + 4, true);
          const n = Math.min(len, pending.length - pendingPos);
          memory.set(pending.subarray(pendingPos, pendingPos + n), ptr);
          pendingPos += n;
          totalRead += n;
        }

        view.setUint32(nread_ptr, totalRead, true); // 0 = EOF
        return WASI_ESUCCESS;
      },

      // Basic metadata about a file descriptor
      fd_fdstat_get: (fd, stat_ptr) => {
        const view = new DataView(instance.exports.memory.buffer);
        if (fd >= 0 && fd <= 2) {
          view.setUint8(stat_ptr, 2);
          view.setUint16(stat_ptr + 2, 0, true);
          const ttyRights = 2n | 64n | 8n | 67108864n | 1048576n;
          view.setBigUint64(stat_ptr + 8, ttyRights, true);
          view.setBigUint64(stat_ptr + 16, 0n, true);
          return WASI_ESUCCESS;
        }
        return WASI_EBADF;
      },

      poll_oneoff: (in_ptr, out_ptr, nsubscriptions, nevents_ptr) => {
        const view = new DataView(instance.exports.memory.buffer);
        let eventsWritten = 0;

        for (let i = 0; i < nsubscriptions; i++) {
          const sub_ptr = in_ptr + i * 48;
          const userdata = view.getBigUint64(sub_ptr, true);
          const type = view.getUint8(sub_ptr + 8);
          const event_ptr = out_ptr + i * 32;

          view.setBigUint64(event_ptr, userdata, true);
          view.setUint16(event_ptr + 8, 0, true);
          view.setUint8(event_ptr + 10, type);

          if (type === 1) { // fd_read
            const sub_fd = view.getUint32(sub_ptr + 16, true);
            if (sub_fd === 0) {
              const available = pendingPos < pending.length || stdinEof;
              view.setBigUint64(event_ptr + 16, available ? 1n : 0n, true);
              view.setUint16(event_ptr + 24, 0, true);
              eventsWritten++;
            } else {
              view.setBigUint64(event_ptr + 16, 0n, true);
              view.setUint16(event_ptr + 24, 0, true);
              eventsWritten++;
            }
          } else if (type === 2) { // fd_write
            view.setBigUint64(event_ptr + 16, 1n, true);
            view.setUint16(event_ptr + 24, 0, true);
            eventsWritten++;
          } else if (type === 0) { // clock
            view.setBigUint64(event_ptr + 16, 0n, true);
            eventsWritten++;
          }
        }

        view.setUint32(nevents_ptr, eventsWritten, true);
        return WASI_ESUCCESS;
      },

      fd_filestat_get: (fd, buf_ptr) => {
        if (fd < 0 || fd > 2) return WASI_EBADF;
        const view = new DataView(instance.exports.memory.buffer);
        view.setBigUint64(buf_ptr, 0n, true);
        view.setBigUint64(buf_ptr + 8, 0n, true);
        view.setUint8(buf_ptr + 16, 2);
        view.setBigUint64(buf_ptr + 24, 1n, true);
        view.setBigUint64(buf_ptr + 32, 0n, true);
        return WASI_ESUCCESS;
      },

      environ_sizes_get: (count_ptr, size_ptr) => {
        const view = new DataView(instance.exports.memory.buffer);
        view.setUint32(count_ptr, 0, true);
        view.setUint32(size_ptr, 0, true);
        return WASI_ESUCCESS;
      },
      environ_get: (environ_ptr, environ_buf_ptr) => WASI_ESUCCESS,
      args_sizes_get: (argc_ptr, argv_buf_size_ptr) => {
        const view = new DataView(instance.exports.memory.buffer);
        view.setUint32(argc_ptr, 0, true);
        view.setUint32(argv_buf_size_ptr, 0, true);
        return WASI_ESUCCESS;
      },
      args_get: (argv_ptr, argv_buf_ptr) => WASI_ESUCCESS,

      proc_exit: (code) => {
        finish(code);
        throw "WASI_EXIT";
      },

      clock_time_get: (id, precision, time_ptr) => {
        const view = new DataView(instance.exports.memory.buffer);
        const now = BigInt(Math.floor(Date.now() * 1e6));
        view.setBigUint64(time_ptr, now, true);
        return WASI_ESUCCESS;
      },

      random_get: (buf_ptr, buf_len) => {
        const memory = new Uint8Array(instance.exports.memory.buffer);
        crypto.getRandomValues(memory.subarray(buf_ptr, buf_ptr + buf_len));
        return WASI_ESUCCESS;
      },

      fd_seek: (fd, offset, whence, newoffset_ptr) => WASI_ESPIPE,
      fd_close: (fd) => WASI_ESUCCESS,
      fd_advise: (fd, offset, len, advice) => WASI_ESUCCESS,
      fd_allocate: (fd, offset, len) => WASI_ENOSYS,
      fd_datasync: (fd) => WASI_ESUCCESS,
      fd_sync: (fd) => WASI_ESUCCESS,
      fd_fdstat_set_flags: (fd, flags) => WASI_ESUCCESS,
      fd_prestat_get: (fd, buf_ptr) => WASI_EBADF,
      fd_prestat_dir_name: (fd, path_ptr, path_len) => WASI_EBADF,
      path_open: (fd, dirflags, path_ptr, path_len, oflags, fs_rights_base, fs_rights_inheriting, fdflags, opened_fd_ptr) => WASI_ENOTCAPABLE,
      path_filestat_get: (fd, flags, path_ptr, path_len, buf_ptr) => WASI_ENOTCAPABLE,
      fd_readdir: (fd, buf_ptr, buf_len, cookie, nwritten_ptr) => WASI_ENOTCAPABLE,
      path_readlink: (fd, path_ptr, path_len, buf_ptr, buf_len, nwritten_ptr) => WASI_ENOTCAPABLE,
      sched_yield: () => WASI_ESUCCESS,
      fd_pread: (fd, iovs_ptr, iovs_len, offset, nread_ptr) => WASI_ENOSYS,
      // stdout/stderr son un tty: sin posición. ESPIPE hace que Zig 0.15 pase a fd_write.
      fd_pwrite: (fd, iovs_ptr, iovs_len, offset, nwritten_ptr) => (fd <= 2 ? WASI_ESPIPE : WASI_ENOSYS),
      fd_renumber: (fd, to) => WASI_EBADF,
      fd_tell: (fd, offset_ptr) => WASI_ENOSYS,
      path_create_directory: (fd, path_ptr, path_len) => WASI_ENOTCAPABLE,
      path_link: (old_fd, old_flags, old_path_ptr, old_path_len, new_fd, new_path_ptr, new_path_len) => WASI_ENOTCAPABLE,
      path_remove_directory: (fd, path_ptr, path_len) => WASI_ENOTCAPABLE,
      path_rename: (fd, old_path_ptr, old_path_len, new_fd, new_path_ptr, new_path_len) => WASI_ENOTCAPABLE,
      path_symlink: (old_path_ptr, old_path_len, fd, new_path_ptr, new_path_len) => WASI_ENOTCAPABLE,
      path_unlink_file: (fd, path_ptr, path_len) => WASI_ENOTCAPABLE,
      path_filestat_set_size: (fd, flags, path_ptr, path_len, size) => WASI_ENOTCAPABLE,
      path_filestat_set_times: (fd, flags, path_ptr, path_len, atim, mtim, fst_flags) => WASI_ENOTCAPABLE,
      fd_filestat_set_size: (fd, size) => WASI_ENOTCAPABLE,
      fd_filestat_set_times: (fd, atim, mtim, fst_flags) => WASI_ENOTCAPABLE,
      sock_recv: (fd, ri_data_ptr, ri_data_len, ri_flags, ro_datalen_ptr, ro_flags_ptr) => WASI_ENOSYS,
      sock_send: (fd, si_data_ptr, si_data_len, si_flags, so_datalen_ptr) => WASI_ENOSYS,
      sock_shutdown: (fd, how) => WASI_ENOSYS,
    }
  };

  try {
    const response = await fetch(wasmUrl);
    if (!response.ok) throw new Error(`No se pudo descargar ${wasmUrl} (${response.status})`);
    const bytes = await response.arrayBuffer();
    const { instance: wasmInstance } = await WebAssembly.instantiate(bytes, imports);
    instance = wasmInstance;

    if (instance.exports._start) {
      instance.exports._start();
    } else if (instance.exports.main) {
      instance.exports.main();
    } else {
      throw new Error("No _start or main function found in WASM module.");
    }
    // wasi-libc solo llama a proc_exit si main devuelve != 0: aquí terminó con 0.
    finish(0);
  } catch (err) {
    if (err === "WASI_EXIT") return;
    console.error("wasi_worker.js error:", err);
    outBuffer += `\n\x1b[31mError: ${err.message || err}\x1b[0m\n`;
    finish(1);
  }
};
