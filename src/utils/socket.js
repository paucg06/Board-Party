import { Peer } from 'peerjs';
import { GameManager } from '../../shared/gameEngineCore.js';

const PEER_PREFIX = 'cumbreparty-';
const PEER_CONFIG = {
  debug: 0,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
      { urls: 'stun:stun3.l.google.com:19302' },
      { urls: 'stun:stun4.l.google.com:19302' },
    ],
  },
};

class PeerVirtualSocket {
  constructor() {
    this.listeners = new Map();
    this.connected = true;

    // Host-side state (only activated when HostPage creates a room)
    this.gameManager = null;
    this.hostPeer = null;
    this.hostConns = new Map(); // peerId -> DataConnection
    this.hostRoomCode = null;

    // Client-side state (only activated when PlayerPage peeks/joins a room)
    this.clientPeer = null;
    this.clientPeerReady = null;
    this.clientConn = null;
    this.clientTargetCode = null;
    this.pendingAcks = new Map();
    this.reqSeq = 1;
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(fn);
    return this;
  }

  off(event, fn) {
    if (!fn) {
      this.listeners.delete(event);
    } else {
      this.listeners.get(event)?.delete(fn);
    }
    return this;
  }

  _triggerLocal(event, data) {
    const set = this.listeners.get(event);
    if (!set) return;
    set.forEach((fn) => {
      try {
        fn(data);
      } catch (err) {
        console.error('[PeerSocket listener error]', event, err);
      }
    });
  }

  // ==================== HOST SIDE (Runs GameManager locally in Host Browser!) ====================
  _ensureGameManager() {
    if (this.gameManager) return this.gameManager;
    const ioAdapter = {
      to: (target) => ({
        emit: (event, data) => {
          // Deliver to Host UI directly
          if (target === this.hostRoomCode) {
            this._triggerLocal(event, data);
          }
          // Deliver to all connected mobile peers over WebRTC DataChannels
          const packet = { type: 'event', event, data };
          this.hostConns.forEach((conn) => {
            if (conn.open) {
              try {
                conn.send(packet);
              } catch {
                // ignore broken channel
              }
            }
          });
        },
      }),
    };
    this.gameManager = new GameManager(ioAdapter);
    return this.gameManager;
  }

  _startHostPeer(room, cb, attempts = 0) {
    if (this.hostPeer) {
      try {
        this.hostPeer.destroy();
      } catch {
        // ignore
      }
      this.hostPeer = null;
    }
    this.hostConns.clear();
    this.hostRoomCode = room.code;

    const peerId = `${PEER_PREFIX}${room.code.toLowerCase()}`;
    const peer = new Peer(peerId, PEER_CONFIG);
    this.hostPeer = peer;

    let settled = false;
    const done = (payload) => {
      if (settled) return;
      settled = true;
      if (cb) cb(payload);
    };

    peer.on('open', () => {
      this.connected = true;
      this._triggerLocal('connect');
      done({ ok: true, code: room.code, state: this.gameManager.serializeRoom(room) });
    });

    peer.on('connection', (conn) => {
      conn.on('open', () => {
        this.hostConns.set(conn.peer, conn);
      });
      conn.on('data', (msg) => {
        if (!msg || msg.type !== 'emit') return;
        this._handleRemoteClientEmit(conn, msg.event, msg.payload, msg.reqId);
      });
      conn.on('close', () => {
        this.hostConns.delete(conn.peer);
        this.gameManager?.handleDisconnect(conn.peer);
      });
      conn.on('error', () => {
        this.hostConns.delete(conn.peer);
        this.gameManager?.handleDisconnect(conn.peer);
      });
    });

    peer.on('disconnected', () => {
      // Auto-reconnect to PeerJS signaling server while keeping existing P2P DataChannels alive!
      try {
        peer.reconnect();
      } catch {
        // ignore
      }
    });

    peer.on('error', (err) => {
      if (err?.type === 'unavailable-id' && attempts < 3) {
        // Rare code collision on public PeerJS — pick a fresh room code!
        this.gameManager.rooms.delete(room.code);
        const fresh = this.gameManager.createRoom('host-local');
        this._startHostPeer(fresh, cb, attempts + 1);
        return;
      }
      // Still allow local Host + Bots play even if signaling server hiccups
      done({ ok: true, code: room.code, state: this.gameManager.serializeRoom(room) });
    });
  }

  _handleRemoteClientEmit(conn, event, payload, reqId) {
    const gm = this._ensureGameManager();
    const reply = (res) => {
      if (reqId && conn.open) {
        try {
          conn.send({ type: 'ack', reqId, res });
        } catch {
          // ignore
        }
      }
    };

    if (event === 'client:heartbeat') {
      reply({ ok: true });
      return;
    }

    if (event === 'room:peek') {
      const room = gm.getRoom(payload?.code);
      if (!room) {
        reply({ ok: false, takenColors: [] });
        return;
      }
      reply({ ok: true, takenColors: room.players.map((p) => p.color) });
      return;
    }

    if (event === 'player:join') {
      const result = gm.addPlayer(payload?.code, {
        socketId: conn.peer,
        playerId: payload?.playerId,
        name: payload?.name,
        color: payload?.color,
        avatar: payload?.avatar,
      });
      if (result.error) {
        reply({ error: result.error });
        return;
      }
      reply({ ok: true, player: result.player, state: gm.serializeRoom(result.room) });
      return;
    }

    if (event === 'player:roll') {
      gm.rollDice(payload?.code, payload?.playerId, false);
      reply({ ok: true });
      return;
    }

    if (event === 'player:vote') {
      gm.submitVote(payload?.code, payload?.playerId, payload?.optionIndex);
      reply({ ok: true });
      return;
    }

    if (event === 'minigame:action') {
      gm.handleMinigameAction(payload?.code, payload?.playerId, payload?.action, payload?.payload);
      reply({ ok: true });
      return;
    }

    if (event === 'player:buy-item') {
      const res = gm.buyItem(payload?.code, payload?.buyerId, payload?.itemId, payload?.targetPlayerId);
      reply(res);
      return;
    }

    if (event === 'player:reaction') {
      const cleanCode = String(payload?.code || '').trim().toUpperCase();
      gm.triggerExpression(cleanCode, payload?.playerId, payload?.emoji);
      this._triggerLocal('room:reaction', {
        playerId: payload?.playerId,
        playerName: payload?.playerName,
        color: payload?.color,
        emoji: payload?.emoji,
        ts: Date.now(),
      });
      reply({ ok: true });
    }
  }

  // ==================== CLIENT SIDE (Mobile connects P2P to Host Browser!) ====================
  _ensureClientPeer() {
    if (this.clientPeer && !this.clientPeer.destroyed) {
      if (this.clientPeer.disconnected) {
        try {
          this.clientPeer.reconnect();
        } catch {
          // ignore
        }
      }
      return this.clientPeerReady;
    }

    this.clientPeerReady = new Promise((resolve, reject) => {
      const peer = new Peer(PEER_CONFIG);
      this.clientPeer = peer;
      const timer = setTimeout(() => reject(new Error('Tiempo agotado conectando con la red P2P')), 12000);
      peer.on('open', () => {
        clearTimeout(timer);
        resolve(peer);
      });
      peer.on('disconnected', () => {
        try {
          peer.reconnect();
        } catch {
          // ignore
        }
      });
      peer.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
    });
    return this.clientPeerReady;
  }

  async _ensureClientConn(code) {
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode) throw new Error('Código de sala inválido');

    if (this.clientConn && this.clientConn.open && this.clientTargetCode === cleanCode) {
      return this.clientConn;
    }

    const peer = await this._ensureClientPeer();
    if (this.clientConn) {
      try {
        this.clientConn.close();
      } catch {
        // ignore
      }
      this.clientConn = null;
    }

    this.clientTargetCode = cleanCode;
    const hostId = `${PEER_PREFIX}${cleanCode.toLowerCase()}`;

    return new Promise((resolve, reject) => {
      const conn = peer.connect(hostId, { reliable: true });
      const timer = setTimeout(() => {
        try {
          conn.close();
        } catch {
          // ignore
        }
        reject(new Error('Sala no encontrada. Comprueba el código de la pantalla del Host.'));
      }, 10000);

      conn.on('open', () => {
        clearTimeout(timer);
        this.clientConn = conn;
        this.connected = true;
        this._triggerLocal('connect');
        resolve(conn);
      });

      conn.on('data', (msg) => {
        if (!msg) return;
        if (msg.type === 'ack' && msg.reqId) {
          const cb = this.pendingAcks.get(msg.reqId);
          if (cb) {
            this.pendingAcks.delete(msg.reqId);
            cb(msg.res);
          }
        } else if (msg.type === 'event') {
          this._triggerLocal(msg.event, msg.data);
        }
      });

      conn.on('close', () => {
        if (this.clientConn === conn) {
          this.clientConn = null;
          this.connected = false;
          this._triggerLocal('disconnect');
        }
      });

      conn.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
    });
  }

  // ==================== UNIFIED SOCKET.IO-COMPATIBLE EMIT ====================
  emit(event, payload, cb) {
    if (typeof payload === 'function') {
      cb = payload;
      payload = {};
    }

    // 1) Host-local events (executed directly on in-browser GameManager!)
    if (event.startsWith('host:')) {
      const gm = this._ensureGameManager();
      if (event === 'host:create-room') {
        const room = gm.createRoom('host-local');
        this._startHostPeer(room, cb);
        return;
      }
      if (event === 'host:reconnect-room') {
        const room = gm.getRoom(payload?.code);
        if (!room) {
          if (cb) cb({ error: 'Sala no encontrada' });
          return;
        }
        if (cb) cb({ ok: true, state: gm.serializeRoom(room) });
        return;
      }
      if (event === 'host:set-mode') return gm.setMode(payload?.code, payload?.mode);
      if (event === 'host:set-dice-mode') return gm.setDiceMode(payload?.code, payload?.diceMode);
      if (event === 'host:add-bot') return gm.addBot(payload?.code);
      if (event === 'host:remove-player') return gm.removePlayer(payload?.code, payload?.playerId);
      if (event === 'host:start-game') {
        const res = gm.startGame(payload?.code);
        if (cb) cb(res);
        return;
      }
      if (event === 'host:force-roll') {
        const room = gm.getRoom(payload?.code);
        const active = room?.players?.[room.currentPlayerIndex];
        if (active) gm.rollDice(payload?.code, active.id, true);
        return;
      }
      if (event === 'host:continue-reveal') return gm.continueFromReveal(payload?.code);
      if (event === 'host:skip-cooldown') return gm.skipCooldown(payload?.code);
      if (event === 'host:end-game') return gm.endGame(payload?.code);
      return;
    }

    // 2) Client heartbeat
    if (event === 'client:heartbeat') {
      if (this.hostPeer) {
        if (cb) cb({ ok: true });
        return;
      }
      if (!this.clientConn || !this.clientConn.open) {
        if (this.clientTargetCode) {
          this._ensureClientConn(this.clientTargetCode)
            .then(() => cb && cb({ ok: true }))
            .catch(() => cb && cb({ ok: false }));
        } else if (cb) {
          cb({ ok: true });
        }
        return;
      }
    }

    // 3) Mobile P2P events -> sent over WebRTC DataChannel to the Host's room!
    const targetCode = payload?.code || this.clientTargetCode;
    if (!targetCode) {
      if (cb) cb({ error: 'Introduce el código de 4 caracteres de la pantalla.' });
      return;
    }

    this._ensureClientConn(targetCode)
      .then((conn) => {
        const reqId = cb ? `r${this.reqSeq++}` : null;
        if (reqId && cb) {
          this.pendingAcks.set(reqId, cb);
          setTimeout(() => {
            if (this.pendingAcks.has(reqId)) {
              this.pendingAcks.delete(reqId);
              cb({ error: 'Sin respuesta del Host. Intenta de nuevo.' });
            }
          }, 9000);
        }
        conn.send({ type: 'emit', event, payload, reqId });
      })
      .catch((err) => {
        if (cb) cb({ error: err?.message || 'No se pudo conectar con la sala.' });
      });
  }
}

let socketInstance = null;

export function getSocket() {
  if (!socketInstance) {
    socketInstance = new PeerVirtualSocket();
  }
  return socketInstance;
}
