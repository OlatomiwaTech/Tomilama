import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api, apiBlob, connectSocket } from './api'
import './App.css'

function Icon({ name, size = 20 }) {
  const paths = {
    chat: <><path d="M20 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" /></>,
    phone: <><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.8 2.1z" /></>,
    video: <><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3z" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    more: <><circle cx="12" cy="5" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="12" cy="19" r="1" /></>,
    send: <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>,
    smile: <><circle cx="12" cy="12" r="10" /><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    back: <><path d="m15 18-6-6 6-6" /></>,
    group: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" /></>,
    volume: <><path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13" /></>,
    mute: <><path d="M11 5 6 9H3v6h3l5 4z" /><path d="m17 9 5 6m0-6-5 6" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    info: <><circle cx="12" cy="12" r="10" /><path d="M12 16v-4m0-4h.01" /></>,
    userPlus: <><path d="M15 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M19 8v6m3-3h-6" /></>,
    logOut: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5m5 5H9" /></>,
    status: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
    image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.chat}</svg>
}

function initials(name = '?') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
}

function ProtectedImage({ src, token, alt = '', className = '' }) {
  const [objectUrl, setObjectUrl] = useState('')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!src || !token) return undefined
    let active = true
    let nextObjectUrl = ''
    apiBlob(src, token)
      .then((blob) => {
        if (!active) return
        nextObjectUrl = URL.createObjectURL(blob)
        setObjectUrl(nextObjectUrl)
        setFailed(false)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
      if (nextObjectUrl) URL.revokeObjectURL(nextObjectUrl)
    }
  }, [src, token])

  if (!src) return null
  if (!objectUrl) return failed ? <span className={`image-fallback ${className}`}>Image unavailable</span> : null
  return <img className={className} src={objectUrl} alt={alt} />
}

function Avatar({ name, size = 'regular', online = false, story = false, avatarUrl, token }) {
  const background = useMemo(() => {
    const palette = ['#d6e8df', '#f0d9ce', '#dce3f2', '#f0e2b9', '#e7d8ed', '#cfe5ea', '#ead8dc']
    const key = name || '?'
    const index = [...key].reduce((sum, character) => sum + character.charCodeAt(0), 0) % palette.length
    return palette[index]
  }, [name])
  return (
    <span className={`avatar avatar-${size} ${story ? 'avatar-story-ring' : ''}`} style={{ backgroundColor: background }}>
      <span>{initials(name)}</span>
      {avatarUrl && <ProtectedImage src={avatarUrl} token={token} alt="" className="avatar-photo" />}
      {online && <i className="presence-dot" />}
    </span>
  )
}

function shortTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const today = new Date()
  if (date.toDateString() === today.toDateString()) return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

function messageTime(value) {
  return new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

function messageSound(context) {
  if (!context || context.state !== 'running') return
  const tones = [{ frequency: 740, delay: 0 }, { frequency: 988, delay: 0.11 }]
  tones.forEach(({ frequency, delay }) => {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    const start = context.currentTime + delay
    oscillator.type = 'sine'
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.055, start + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start(start)
    oscillator.stop(start + 0.17)
  })
}

async function prepareImage(file) {
  const supportedTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!supportedTypes.includes(file.type)) throw new Error('Choose a JPG, PNG or WebP image.')
  if (file.size > 12 * 1024 * 1024) throw new Error('Choose an image smaller than 12 MB.')
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('This image could not be opened. Try another JPG, PNG or WebP.')
  }
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Image editing is unavailable in this browser.')
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

    let blob
    for (const quality of [0.86, 0.75, 0.64]) {
      blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
      if (blob?.size <= 5 * 1024 * 1024) break
    }
    if (!blob || blob.size > 5 * 1024 * 1024) throw new Error('This image is too large to upload.')
    const bytes = new Uint8Array(await blob.arrayBuffer())
    let binary = ''
    const chunkSize = 0x8000
    for (let offset = 0; offset < bytes.length; offset += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize))
    }
    return { mimeType: blob.type, data: btoa(binary) }
  } finally {
    bitmap.close()
  }
}

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await api(`/auth/${mode === 'login' ? 'login' : 'register'}`, null, {
        method: 'POST',
        body: { username, displayName, password },
      })
      onAuthenticated(result)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-brand"><span className="brand-symbol">t</span><span>tomilama</span></div>
        <div className="auth-heading">
          <p>MESSAGES THAT FEEL CLOSE</p>
          <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
          <span>{mode === 'login' ? 'Sign in to pick up where you left off.' : 'Make an account and find your people.'}</span>
        </div>
        <form onSubmit={submit} className="auth-form">
          {mode === 'register' && <label>Your name<input autoComplete="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} required maxLength={40} /></label>}
          <label>Username<input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required minLength={3} maxLength={24} /></label>
          <label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} maxLength={128} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button auth-submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
        </form>
        <p className="auth-switch">{mode === 'login' ? 'New to Tomilama?' : 'Already have an account?'} <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
      </div>
    </main>
  )
}

function Modal({ title, subtitle, onClose, children, className = '' }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className={`modal-card ${className}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal-header">
          <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
          <button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </header>
        {children}
      </section>
    </div>
  )
}

function ConversationPicker({ token, mode, onClose, onCreated }) {
  const [query, setQuery] = useState('')
  const [title, setTitle] = useState('')
  const [peopleResult, setPeopleResult] = useState({ query: '', users: [] })
  const [selected, setSelected] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const people = peopleResult.query === query.trim() ? peopleResult.users : []

  useEffect(() => {
    if (query.trim().length < 2) return undefined
    let active = true
    const searchQuery = query.trim()
    const timer = setTimeout(() => {
      api(`/users?q=${encodeURIComponent(searchQuery)}`, token)
        .then((result) => { if (active) setPeopleResult({ query: searchQuery, users: result.users }) })
        .catch((requestError) => { if (active) setError(requestError.message) })
    }, 180)
    return () => { active = false; clearTimeout(timer) }
  }, [query, token])

  async function choosePerson(person) {
    if (mode === 'group') {
      setSelected((current) => current.some((item) => item.id === person.id)
        ? current.filter((item) => item.id !== person.id)
        : [...current, person])
      return
    }
    setBusy(true)
    setError('')
    try {
      const result = await api('/conversations/direct', token, { method: 'POST', body: { username: person.username } })
      onCreated(result.conversation)
    } catch (requestError) {
      setError(requestError.message)
      setBusy(false)
    }
  }

  async function createGroup(event) {
    event.preventDefault()
    if (!title.trim()) return
    setBusy(true)
    setError('')
    try {
      const result = await api('/conversations/groups', token, {
        method: 'POST',
        body: { title: title.trim(), usernames: selected.map((person) => person.username) },
      })
      onCreated(result.conversation)
    } catch (requestError) {
      setError(requestError.message)
      setBusy(false)
    }
  }

  return (
    <Modal title={mode === 'group' ? 'New group' : 'New conversation'} subtitle={mode === 'group' ? 'Choose a name and add people.' : 'Find someone by their username.'} onClose={onClose}>
      {mode === 'group' && <form onSubmit={createGroup} className="group-form"><label>Group name<input autoFocus placeholder="Group name" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={60} required /></label></form>}
      <label className="modal-search"><Icon name="search" size={18} /><input autoFocus={mode !== 'group'} placeholder="Search username or name" value={query} onChange={(event) => { setQuery(event.target.value); setError('') }} /></label>
      {mode === 'group' && selected.length > 0 && <div className="selected-people">{selected.map((person) => <button key={person.id} onClick={() => choosePerson(person)}><Avatar name={person.displayName} size="tiny" />{person.displayName}<Icon name="close" size={13} /></button>)}</div>}
      <div className="people-results">
        {people.map((person) => {
          const isSelected = selected.some((item) => item.id === person.id)
          return <button key={person.id} className="person-result" onClick={() => choosePerson(person)} disabled={busy}><Avatar name={person.displayName} online={person.online} avatarUrl={person.avatarUrl} token={token} /><span><strong>{person.displayName}</strong><small>@{person.username}</small></span>{mode === 'group' ? <span className={`select-check ${isSelected ? 'checked' : ''}`}>{isSelected && <Icon name="check" size={14} />}</span> : <Icon name="chat" size={17} />}</button>
        })}
        {query.trim().length >= 2 && !people.length && !error && <p className="empty-results">No accounts found for “{query}”.</p>}
        {query.trim().length < 2 && <p className="empty-results">Enter at least 2 characters to search.</p>}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {mode === 'group' && <button className="primary-button modal-submit" disabled={busy || !title.trim()} onClick={createGroup}>{busy ? 'Creating…' : `Create group${selected.length ? ` · ${selected.length + 1} people` : ''}`}</button>}
    </Modal>
  )
}

function AddMemberModal({ token, conversation, onClose, onUpdated }) {
  const [query, setQuery] = useState('')
  const [peopleResult, setPeopleResult] = useState({ query: '', users: [] })
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const people = peopleResult.query === query.trim()
    ? peopleResult.users.filter((person) => !conversation.members.some((member) => member.id === person.id))
    : []

  useEffect(() => {
    if (query.trim().length < 2) return undefined
    let active = true
    const searchQuery = query.trim()
    const timer = setTimeout(() => {
      api(`/users?q=${encodeURIComponent(searchQuery)}`, token)
        .then((result) => { if (active) setPeopleResult({ query: searchQuery, users: result.users }) })
        .catch((requestError) => { if (active) setError(requestError.message) })
    }, 180)
    return () => { active = false; clearTimeout(timer) }
  }, [query, token, conversation.members])

  async function addPerson(person) {
    setBusyId(person.id)
    setError('')
    try {
      const result = await api(`/conversations/${conversation.id}/members`, token, { method: 'POST', body: { username: person.username } })
      onUpdated(result.conversation)
    } catch (requestError) {
      setError(requestError.message)
      setBusyId('')
    }
  }

  return (
    <Modal title={conversation.title} subtitle={`${conversation.members.length} members`} onClose={onClose}>
      <div className="member-list">{conversation.members.map((member) => <div className="person-result" key={member.id}><Avatar name={member.displayName} online={member.online} avatarUrl={member.avatarUrl} token={token} /><span><strong>{member.displayName}</strong><small>@{member.username}{member.online ? ' · online' : ''}</small></span></div>)}</div>
      <label className="modal-search"><Icon name="userPlus" size={18} /><input autoFocus placeholder="Add someone by username" value={query} onChange={(event) => { setQuery(event.target.value); setError('') }} /></label>
      <div className="people-results member-results">
        {people.map((person) => <button key={person.id} className="person-result" onClick={() => addPerson(person)} disabled={Boolean(busyId)}><Avatar name={person.displayName} online={person.online} avatarUrl={person.avatarUrl} token={token} /><span><strong>{person.displayName}</strong><small>@{person.username}</small></span><span className="add-person-label">{busyId === person.id ? 'Adding…' : 'Add'}</span></button>)}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </Modal>
  )
}

function VideoTile({ stream, label, muted = false, audioOnly = false, onError }) {
  const mediaRef = useRef(null)
  useEffect(() => {
    if (!mediaRef.current || !stream) return
    mediaRef.current.srcObject = stream
    mediaRef.current.play().catch(() => onError('Allow audio playback in your browser to hear the call.'))
  }, [stream, onError])
  return audioOnly
    ? <audio ref={mediaRef} autoPlay />
    : <video ref={mediaRef} autoPlay playsInline muted={muted} aria-label={label} />
}

function CallOverlay({ call, socket, onClose, notify }) {
  const [remotePeers, setRemotePeers] = useState([])
  const peerConnections = useRef(new Map())
  const pendingCandidates = useRef(new Map())

  const makePeer = useCallback((socketId, peerUser) => {
    const existing = peerConnections.current.get(socketId)
    if (existing) return existing
    const connection = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    })
    call.stream.getTracks().forEach((track) => connection.addTrack(track, call.stream))
    connection.onicecandidate = (event) => {
      if (event.candidate) socket.emit('call:signal', { callId: call.callId, toSocketId: socketId, candidate: event.candidate })
    }
    connection.ontrack = (event) => {
      const stream = event.streams[0]
      if (!stream) return
      setRemotePeers((current) => current.some((peer) => peer.socketId === socketId)
        ? current.map((peer) => peer.socketId === socketId ? { ...peer, stream } : peer)
        : [...current, { socketId, user: peerUser, stream }])
    }
    connection.onconnectionstatechange = () => {
      if (connection.connectionState === 'failed') notify('The connection failed. Check your network and try again.')
    }
    peerConnections.current.set(socketId, connection)
    return connection
  }, [call.callId, call.stream, notify, socket])

  useEffect(() => {
    const connections = peerConnections.current
    const candidates = pendingCandidates.current
    async function offerToPeer(peer) {
      const connection = makePeer(peer.socketId, peer.user)
      const offer = await connection.createOffer()
      await connection.setLocalDescription(offer)
      socket.emit('call:signal', { callId: call.callId, toSocketId: peer.socketId, description: connection.localDescription })
    }
    async function receiveSignal({ callId, fromSocketId, description, candidate }) {
      if (callId !== call.callId) return
      const peer = peerConnections.current.get(fromSocketId) || makePeer(fromSocketId, { displayName: 'Participant' })
      try {
        if (description?.type === 'offer') {
          await peer.setRemoteDescription(description)
          for (const queued of pendingCandidates.current.get(fromSocketId) || []) await peer.addIceCandidate(queued)
          pendingCandidates.current.delete(fromSocketId)
          const answer = await peer.createAnswer()
          await peer.setLocalDescription(answer)
          socket.emit('call:signal', { callId, toSocketId: fromSocketId, description: peer.localDescription })
        } else if (description?.type === 'answer') {
          await peer.setRemoteDescription(description)
          for (const queued of pendingCandidates.current.get(fromSocketId) || []) await peer.addIceCandidate(queued)
          pendingCandidates.current.delete(fromSocketId)
        } else if (candidate) {
          if (peer.remoteDescription) await peer.addIceCandidate(candidate)
          else pendingCandidates.current.set(fromSocketId, [...(pendingCandidates.current.get(fromSocketId) || []), candidate])
        }
      } catch {
        notify('Couldn’t establish the call connection. Please try again.')
      }
    }
    function peerJoined(peer) {
      if (peer.callId === call.callId) makePeer(peer.socketId, peer.user)
    }
    function peerLeft(peer) {
      if (peer.callId !== call.callId) return
      peerConnections.current.get(peer.socketId)?.close()
      peerConnections.current.delete(peer.socketId)
      setRemotePeers((current) => current.filter((item) => item.socketId !== peer.socketId))
    }

    socket.on('call:signal', receiveSignal)
    socket.on('call:peer-joined', peerJoined)
    socket.on('call:peer-left', peerLeft)
    for (const peer of call.peers || []) void offerToPeer(peer).catch(() => notify('Couldn’t start the call. Please try again.'))

    return () => {
      socket.off('call:signal', receiveSignal)
      socket.off('call:peer-joined', peerJoined)
      socket.off('call:peer-left', peerLeft)
      for (const peer of connections.values()) peer.close()
      connections.clear()
      candidates.clear()
    }
  }, [call.callId, call.peers, makePeer, notify, socket])

  const onError = useCallback((error) => notify(error), [notify])
  const isVideo = call.type === 'video'
  return (
    <div className={`call-overlay ${isVideo ? 'call-overlay-video' : ''}`}>
      <div className="call-topline"><span>{isVideo ? <Icon name="video" size={16} /> : <Icon name="phone" size={16} />}{call.conversation.title}</span><button className="icon-button call-close-button" onClick={onClose} aria-label="End call"><Icon name="close" /></button></div>
      <div className={`call-tiles ${isVideo ? '' : 'audio-call-tiles'}`}>
        {isVideo && <div className="call-tile local-tile"><VideoTile stream={call.stream} muted label="Your camera" audioOnly={!isVideo} onError={onError} /><span>You</span></div>}
        {remotePeers.map((peer) => <div className="call-tile" key={peer.socketId}>
          {isVideo && peer.stream?.getVideoTracks().length > 0
            ? <VideoTile stream={peer.stream} label={peer.user.displayName} onError={onError} />
            : <><Avatar name={peer.user.displayName} size="call-avatar" /><VideoTile stream={peer.stream} audioOnly onError={onError} /></>}
          <span>{peer.user.displayName}</span>
        </div>)}
        {!remotePeers.length && <div className="call-waiting"><Avatar name={call.conversation.title} size="call-avatar" /><strong>{call.conversation.title}</strong><span>Waiting for someone to join…</span></div>}
      </div>
      <div className="call-controls"><span className="call-status-label">{remotePeers.length ? `${remotePeers.length} connected` : 'Calling…'}</span><button className="hangup-button" onClick={onClose} aria-label="End call"><Icon name="phone" size={22} /></button></div>
    </div>
  )
}

function IncomingCall({ call, onAccept, onDecline }) {
  return (
    <div className="incoming-call-backdrop">
      <section className="incoming-call">
        <Avatar name={call.caller.displayName} size="call-avatar" />
        <p>INCOMING {call.type === 'video' ? 'VIDEO' : 'VOICE'} CALL</p>
        <h2>{call.caller.displayName}</h2>
        <span>{call.conversation.title}</span>
        <div><button className="decline-button" onClick={onDecline}><Icon name="phone" />Decline</button><button className="accept-button" onClick={onAccept}><Icon name={call.type === 'video' ? 'video' : 'phone'} />Answer</button></div>
      </section>
    </div>
  )
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('tomilama:token') || '')
  const [user, setUser] = useState(null)
  const [booting, setBooting] = useState(Boolean(localStorage.getItem('tomilama:token')))
  const [conversations, setConversations] = useState([])
  const [statuses, setStatuses] = useState([])
  const [activeId, setActiveId] = useState('')
  const [messages, setMessages] = useState([])
  const [view, setView] = useState('chats')
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [draft, setDraft] = useState('')
  const [imageDraft, setImageDraft] = useState(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [modal, setModal] = useState('')
  const [incomingCall, setIncomingCall] = useState(null)
  const [call, setCall] = useState(null)
  const [socket, setSocket] = useState(null)
  const [connected, setConnected] = useState(false)
  const [toast, setToast] = useState('')
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('tomilama:sound') === 'on')
  const activeIdRef = useRef(activeId)
  const userRef = useRef(user)
  const soundEnabledRef = useRef(soundEnabled)
  const audioContextRef = useRef(null)
  const messagesAreaRef = useRef(null)
  const imageInputRef = useRef(null)

  useEffect(() => () => {
    if (imageDraft?.preview) URL.revokeObjectURL(imageDraft.preview)
  }, [imageDraft])
  const toastTimerRef = useRef(null)

  useEffect(() => { activeIdRef.current = activeId }, [activeId])
  useEffect(() => { userRef.current = user }, [user])
  useEffect(() => { soundEnabledRef.current = soundEnabled }, [soundEnabled])

  const notify = useCallback((text) => {
    setToast(text)
    window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 4200)
  }, [])

  useEffect(() => {
    if (!token) {
      return undefined
    }
    let active = true
    api('/me', token)
      .then(({ user: currentUser }) => { if (active) setUser(currentUser) })
      .catch(() => {
        localStorage.removeItem('tomilama:token')
        if (active) {
          setToken('')
          setUser(null)
        }
      })
      .finally(() => { if (active) setBooting(false) })
    return () => { active = false }
  }, [token])

  useEffect(() => {
    if (!token || !user) return undefined
    let active = true
    Promise.all([api('/conversations', token), api('/statuses', token)])
      .then(([conversationResult, statusResult]) => {
        if (!active) return
        setConversations(conversationResult.conversations)
        setStatuses(statusResult.statuses)
        setActiveId((current) => current || conversationResult.conversations[0]?.id || '')
      })
      .catch((error) => { if (active) notify(error.message) })
    return () => { active = false }
  }, [token, user, notify])

  useEffect(() => {
    if (!token || !user) return undefined
    let active = true
    let connection
    connectSocket(token)
      .then((client) => {
        if (!active) {
          client.disconnect()
          return
        }
        connection = client
        setSocket(client)
        client.on('connect', () => setConnected(true))
        client.on('disconnect', () => setConnected(false))
        client.on('connect_error', (error) => notify(error.message || 'Couldn’t connect to chat.'))
        client.on('server:error', ({ message: errorMessage }) => notify(errorMessage || 'The chat server reported an error.'))
        client.on('message:new', (message) => {
          if (message.senderId !== userRef.current?.id &&
              (activeIdRef.current !== message.conversationId || document.hidden) &&
              soundEnabledRef.current) {
            messageSound(audioContextRef.current)
          }
          if (activeIdRef.current === message.conversationId) {
            setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message])
          }
          setConversations((current) => {
            const existing = current.find((item) => item.id === message.conversationId)
            if (!existing) return current
            return current.map((item) => item.id === message.conversationId ? {
              ...item,
              lastMessage: message,
              unreadCount: activeIdRef.current === message.conversationId || message.senderId === userRef.current?.id ? 0 : item.unreadCount + 1,
            } : item).sort((a, b) => (b.lastMessage?.createdAt || b.createdAt).localeCompare(a.lastMessage?.createdAt || a.createdAt))
          })
        })
        client.on('conversation:created', ({ conversation }) => {
          setConversations((current) => current.some((item) => item.id === conversation.id)
            ? current.map((item) => item.id === conversation.id ? conversation : item)
            : [conversation, ...current])
          client.emit('conversation:join', conversation.id)
        })
        client.on('conversation:updated', ({ conversation }) => {
          setConversations((current) => current.map((item) => item.id === conversation.id ? conversation : item))
        })
        client.on('status:new', ({ status }) => setStatuses((current) => [status, ...current.filter((item) => item.userId !== status.userId)]))
        client.on('status:deleted', ({ id }) => setStatuses((current) => current.filter((item) => item.id !== id)))
        client.on('presence:update', ({ userId, online }) => setConversations((current) => current.map((conversation) => ({
          ...conversation,
          members: conversation.members.map((member) => member.id === userId ? { ...member, online } : member),
        }))))
        client.on('profile:updated', ({ user: updatedUser }) => {
          setConversations((current) => current.map((conversation) => ({
            ...conversation,
            members: conversation.members.map((member) => member.id === updatedUser.id
              ? { ...member, avatarUrl: updatedUser.avatarUrl }
              : member),
          })))
          if (userRef.current?.id === updatedUser.id) setUser((current) => ({ ...current, ...updatedUser }))
          setStatuses((current) => current.map((status) => status.userId === updatedUser.id
            ? { ...status, avatarUrl: updatedUser.avatarUrl }
            : status))
        })
        client.on('call:incoming', (incoming) => {
          if (soundEnabledRef.current) messageSound(audioContextRef.current)
          setIncomingCall(incoming)
        })
        client.on('call:ended', ({ callId }) => {
          setIncomingCall((current) => current?.callId === callId ? null : current)
          setCall((current) => {
            if (current?.callId !== callId) return current
            current.stream.getTracks().forEach((track) => track.stop())
            return null
          })
        })
        client.on('call:declined', ({ user: declinedBy }) => notify(`${declinedBy.displayName} declined the call.`))
        client.connect()
      })
      .catch((error) => notify(error.message || 'Couldn’t connect to the chat server.'))
    return () => {
      active = false
      connection?.disconnect()
      setSocket(null)
    }
  }, [token, user, notify])

  const activeConversation = conversations.find((conversation) => conversation.id === activeId) || null
  const filteredConversations = useMemo(() => conversations.filter((conversation) => {
    const matchesText = `${conversation.title} ${conversation.lastMessage?.body || ''} ${conversation.members.map((member) => member.username).join(' ')}`
      .toLowerCase().includes(search.toLowerCase())
    return matchesText &&
      (filter !== 'unread' || conversation.unreadCount > 0) &&
      (filter !== 'groups' || conversation.type === 'group')
  }), [conversations, filter, search])

  useEffect(() => {
    if (!activeId || !token) return undefined
    let active = true
    api(`/conversations/${activeId}/messages`, token)
      .then(({ messages: result }) => {
        if (!active) return
        setMessages(result)
        setConversations((current) => current.map((conversation) => conversation.id === activeId ? { ...conversation, unreadCount: 0 } : conversation))
      })
      .catch((error) => { if (active) notify(error.message) })
    return () => { active = false }
  }, [activeId, token, notify])

  useEffect(() => {
    if (messagesAreaRef.current) messagesAreaRef.current.scrollTop = messagesAreaRef.current.scrollHeight
  }, [messages, activeId])

  async function authenticated(result) {
    localStorage.setItem('tomilama:token', result.token)
    setToken(result.token)
    setUser(result.user)
  }

  async function signOut() {
    closeCall()
    try {
      if (token) await api('/auth/session', token, { method: 'DELETE' })
    } catch (error) {
      notify(error.message)
    } finally {
      localStorage.removeItem('tomilama:token')
      setToken('')
      setUser(null)
      setConversations([])
      setStatuses([])
      setActiveId('')
      setImageDraft(null)
      setView('chats')
    }
  }

  async function openConversation(conversation) {
    setActiveId(conversation.id)
    activeIdRef.current = conversation.id
    setMessages([])
    setView('chats')
    setConversations((current) => current.map((item) => item.id === conversation.id ? { ...item, unreadCount: 0 } : item))
  }

  function createdConversation(conversation) {
    setConversations((current) => current.some((item) => item.id === conversation.id)
      ? current.map((item) => item.id === conversation.id ? conversation : item)
      : [conversation, ...current])
    setModal('')
    openConversation(conversation)
    socket?.emit('conversation:join', conversation.id)
  }

  async function sendMessage(event) {
    event.preventDefault()
    const body = draft.trim()
    if ((!body && !imageDraft) || !activeConversation || uploadingImage) return
    try {
      setUploadingImage(Boolean(imageDraft))
      const result = await api(`/conversations/${activeConversation.id}/messages`, token, {
        method: 'POST',
        body: { body, ...(imageDraft ? { image: imageDraft.data } : {}) },
      })
      setMessages((current) => current.some((item) => item.id === result.message.id) ? current : [...current, result.message])
      setDraft('')
      setImageDraft(null)
    } catch (error) {
      notify(error.message)
    } finally {
      setUploadingImage(false)
    }
  }

  async function selectChatImage(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      setImageDraft({ data: await prepareImage(file), preview: URL.createObjectURL(file), name: file.name })
    } catch (error) {
      notify(error.message)
    }
  }

  function updateProfile(updatedUser) {
    setUser((current) => ({ ...current, ...updatedUser }))
    setConversations((current) => current.map((conversation) => ({
      ...conversation,
      members: conversation.members.map((member) => member.id === updatedUser.id
        ? { ...member, avatarUrl: updatedUser.avatarUrl }
        : member),
    })))
  }

  function openOwnStatus() {
    const ownStatus = statuses.find((status) => status.userId === user.id)
    setModal(ownStatus ? `status:${ownStatus.id}` : 'status')
  }

  async function startCall(type, conversation = activeConversation, incoming = null) {
    if (!conversation) return
    if (!socket?.connected) {
      notify('Connect to the chat server before starting a call.')
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      notify('Calls need camera and microphone access on a secure connection.')
      return
    }
    let stream
    let callId
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: type === 'video' })
      callId = incoming?.callId
      if (!incoming) {
        const started = await socket.timeout(7000).emitWithAck('call:start', { conversationId: conversation.id, type })
        if (started.error) throw new Error(started.error)
        callId = started.callId
      }
      const joined = await socket.timeout(7000).emitWithAck('call:join', { conversationId: conversation.id, callId })
      if (joined.error) throw new Error(joined.error)
      setIncomingCall(null)
      setCall({
        callId,
        type,
        conversation,
        stream,
        peers: joined.peers || [],
        isHost: !incoming,
      })
    } catch (error) {
      if (callId) socket.emit('call:leave', { callId })
      stream?.getTracks().forEach((track) => track.stop())
      notify(error.message || 'The call could not be started.')
    }
  }

  function closeCall() {
    if (call) {
      socket?.emit('call:leave', { callId: call.callId })
      call.stream.getTracks().forEach((track) => track.stop())
      setCall(null)
    }
  }

  function declineCall() {
    if (!incomingCall) return
    socket?.emit('call:decline', { callId: incomingCall.callId })
    setIncomingCall(null)
  }

  async function toggleSound() {
    const next = !soundEnabled
    setSoundEnabled(next)
    soundEnabledRef.current = next
    localStorage.setItem('tomilama:sound', next ? 'on' : 'off')
    if (next && typeof AudioContext !== 'undefined') {
      try {
        if (!audioContextRef.current) audioContextRef.current = new AudioContext()
        await audioContextRef.current.resume()
        messageSound(audioContextRef.current)
      } catch {
        notify('Sound is unavailable in this browser.')
      }
    }
  }

  if (booting) return <main className="loading-screen"><span className="brand-symbol">t</span><p>Connecting…</p></main>
  if (!token || !user) return <AuthScreen onAuthenticated={authenticated} />

  return (
    <main className="app-shell">
      <aside className="rail">
        <button className="brand-symbol rail-brand" aria-label="Tomilama home" onClick={() => setView('chats')}>t</button>
        <div className="rail-rule" />
        <button className={`rail-button ${view === 'chats' ? 'selected' : ''}`} onClick={() => setView('chats')} aria-label="Chats" title="Chats"><Icon name="chat" /><span className="rail-dot" /></button>
        <button className={`rail-button ${view === 'status' ? 'selected' : ''}`} onClick={() => setView('status')} aria-label="Status" title="Status"><Icon name="status" /></button>
        <button className={`rail-button ${view === 'calls' ? 'selected' : ''}`} onClick={() => setView('calls')} aria-label="Calls" title="Calls"><Icon name="phone" /></button>
        <button className="rail-button" onClick={toggleSound} aria-label={soundEnabled ? 'Turn message sounds off' : 'Turn message sounds on'} title={soundEnabled ? 'Message sounds on' : 'Message sounds off'}><Icon name={soundEnabled ? 'volume' : 'mute'} size={18} /></button>
        <button className="rail-button mobile-profile-button" onClick={() => setModal('profile')} aria-label="Edit profile" title="Your profile"><Avatar name={user.displayName} size="tiny" avatarUrl={user.avatarUrl} token={token} /></button>
        <div className="rail-spacer" />
        <div className="rail-user" title={`Signed in as @${user.username}`}><button className="profile-avatar-button" onClick={() => setModal('profile')} aria-label="Edit profile"><Avatar name={user.displayName} size="small" online={connected} avatarUrl={user.avatarUrl} token={token} /></button><button onClick={signOut} aria-label="Sign out" title="Sign out"><Icon name="logOut" size={16} /></button></div>
      </aside>

      <section className={`sidebar ${view !== 'chats' ? 'sidebar-panel' : ''} ${view === 'chats' && activeId ? 'chat-open' : ''}`}>
        <header className="sidebar-header">
          <div><div className="sidebar-brand">tomilama</div><h1>{view === 'chats' ? 'Chats' : view === 'status' ? 'Status' : 'Calls'}</h1></div>
          {view === 'chats' && <div className="sidebar-actions"><button className="icon-button" onClick={() => setModal('direct')} aria-label="New conversation" title="New conversation"><Icon name="plus" /></button><button className="icon-button" onClick={() => setModal('group')} aria-label="New group" title="New group"><Icon name="group" /></button></div>}
          {view !== 'chats' && <span className={`connection-state ${connected ? 'online' : ''}`} title={connected ? 'Connected' : 'Connecting'} />}
        </header>

        {view === 'chats' ? (
          <>
            <label className="search-field"><Icon name="search" size={17} /><input aria-label="Search conversations" placeholder="Search or start a new chat" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
            <div className="status-strip">
              <button className="status-item own-status" onClick={openOwnStatus}>
                <span className="status-avatar">                <Avatar name={user.displayName} size="story" avatarUrl={user.avatarUrl} token={token} /><i>+</i></span>
                <span><strong>Your status</strong><small>{statuses.some((status) => status.userId === user.id) ? 'View your update' : 'Add a status'}</small></span>
              </button>
              {statuses.filter((status) => status.userId !== user.id).slice(0, 3).map((status) => <button className="status-item" key={status.id} onClick={() => setModal(`status:${status.id}`)}><Avatar name={status.displayName} size="story" story avatarUrl={status.avatarUrl} token={token} /><span><strong>{status.displayName.split(' ')[0]}</strong><small>{shortTime(status.createdAt)}</small></span></button>)}
            </div>
            <div className="chat-section-heading"><span>CONVERSATIONS</span><span>{conversations.length}</span></div>
            <div className="filter-tabs" role="tablist" aria-label="Filter conversations">
              {[['all', 'All'], ['unread', 'Unread'], ['groups', 'Groups']].map(([value, label]) => <button key={value} role="tab" aria-selected={filter === value} className={filter === value ? 'active' : ''} onClick={() => setFilter(value)}>{label}</button>)}
            </div>
            <div className="conversation-list">
              {filteredConversations.map((conversation) => <button key={conversation.id} className={`conversation-row ${activeId === conversation.id ? 'active' : ''}`} onClick={() => openConversation(conversation)}>
                    <Avatar name={conversation.title} size="large" online={conversation.type === 'direct' && conversation.members.find((member) => member.id !== user.id)?.online} avatarUrl={conversation.type === 'direct' ? conversation.members.find((member) => member.id !== user.id)?.avatarUrl : null} token={token} />
                <span className="conversation-copy">
                  <span className="conversation-row-top"><strong>{conversation.title}</strong><time>{shortTime(conversation.lastMessage?.createdAt || conversation.createdAt)}</time></span>
                  <span className="conversation-row-bottom"><span>{conversation.type === 'group' && conversation.lastMessage ? `${conversation.lastMessage.senderId === user.id ? 'You' : conversation.lastMessage.senderName}: ` : ''}{conversation.lastMessage?.hasImage ? '📷 Photo' : conversation.lastMessage?.body || (conversation.type === 'group' ? `${conversation.members.length} members` : 'Start a conversation')}</span>{conversation.unreadCount > 0 && <i>{conversation.unreadCount}</i>}</span>
                </span>
              </button>)}
              {!filteredConversations.length && <div className="empty-list"><Icon name="chat" size={25} /><strong>{conversations.length ? 'No matching conversations' : 'No conversations yet'}</strong><span>{conversations.length ? 'Try another search or filter.' : 'Start a chat with someone by username.'}</span>{!conversations.length && <button onClick={() => setModal('direct')}>Find people</button>}</div>}
            </div>
            <div className={`sidebar-status ${connected ? 'connected' : ''}`}><i />{connected ? 'Connected' : 'Connecting to server…'}</div>
          </>
        ) : view === 'status' ? (
          <div className="side-panel-list">
            <button className="status-own-row" onClick={openOwnStatus}><span className="status-avatar"><Avatar name={user.displayName} size="large" avatarUrl={user.avatarUrl} token={token} /><i>+</i></span><span><strong>My status</strong><small>{statuses.some((status) => status.userId === user.id) ? 'View your update' : 'Add an update'}</small></span></button>
            <p className="list-label">RECENT UPDATES</p>
            {statuses.filter((status) => status.userId !== user.id).map((status) => <button key={status.id} className="status-contact-row" onClick={() => setModal(`status:${status.id}`)}><Avatar name={status.displayName} size="large" story avatarUrl={status.avatarUrl} token={token} /><span><strong>{status.displayName}</strong><small>{shortTime(status.createdAt)}</small></span></button>)}
            {!statuses.some((status) => status.userId !== user.id) && <p className="quiet-note">Updates from other people will appear here.</p>}
          </div>
        ) : (
          <div className="side-panel-list call-list">
            <p className="list-label">START A CALL</p>
            {conversations.map((conversation) => <div className="call-contact-row" key={conversation.id}><Avatar name={conversation.title} size="large" avatarUrl={conversation.type === 'direct' ? conversation.members.find((member) => member.id !== user.id)?.avatarUrl : null} token={token} /><span><strong>{conversation.title}</strong><small>{conversation.type === 'group' ? `${conversation.members.length} members` : conversation.members.find((member) => member.id !== user.id)?.online ? 'online' : 'voice or video call'}</small></span><button className="icon-button" onClick={() => startCall('audio', conversation)} aria-label={`Call ${conversation.title}`}><Icon name="phone" size={18} /></button><button className="icon-button" onClick={() => startCall('video', conversation)} aria-label={`Video call ${conversation.title}`}><Icon name="video" size={18} /></button></div>)}
            {!conversations.length && <p className="quiet-note">Start a conversation first, then call from its chat.</p>}
          </div>
        )}
      </section>

      <section className={`main-panel ${activeConversation && view === 'chats' ? 'has-chat' : ''}`}>
        {view === 'chats' && activeConversation ? (
          <>
            <header className="conversation-header">
              <button className="mobile-back icon-button" onClick={() => { setActiveId(''); activeIdRef.current = ''; setMessages([]); setView('chats') }} aria-label="Back to conversations"><Icon name="back" /></button>
              <Avatar name={activeConversation.title} size="medium" online={activeConversation.type === 'direct' && activeConversation.members.find((member) => member.id !== user.id)?.online} avatarUrl={activeConversation.type === 'direct' ? activeConversation.members.find((member) => member.id !== user.id)?.avatarUrl : null} token={token} />
              <button className="conversation-title" onClick={() => activeConversation.type === 'group' ? setModal('members') : setModal('details')}>
                <strong>{activeConversation.title}</strong>
                <span>{activeConversation.type === 'group' ? `${activeConversation.members.length} members` : activeConversation.members.find((member) => member.id !== user.id)?.online ? 'online' : `@${activeConversation.members.find((member) => member.id !== user.id)?.username || ''}`}</span>
              </button>
              <div className="conversation-actions">
                <button className="icon-button" onClick={() => startCall('video')} aria-label="Start video call" title="Video call"><Icon name="video" /></button>
                <button className="icon-button" onClick={() => startCall('audio')} aria-label="Start voice call" title="Voice call"><Icon name="phone" /></button>
                <span className="header-separator" />
                <button className="icon-button" onClick={() => setModal(activeConversation.type === 'group' ? 'members' : 'details')} aria-label="Conversation details" title="Conversation details"><Icon name="more" /></button>
              </div>
            </header>
            <div className="message-list" ref={messagesAreaRef}>
              {messages.length > 0 && <div className="date-pill">TODAY</div>}
              {messages.map((message) => <div className={`message-row ${message.senderId === user.id ? 'mine' : ''}`} key={message.id}>
                <div className="message-bubble">
                  {activeConversation.type === 'group' && message.senderId !== user.id && <strong className="message-sender">{message.senderName}</strong>}
                  {message.hasImage && <button className="message-image-button" onClick={() => setModal(`image:${message.id}`)} aria-label="Open shared image"><ProtectedImage src={message.imageUrl} token={token} alt="Shared in chat" className="message-image" /></button>}
                  {message.body && <p>{message.body}</p>}
                  <span className="message-time">{messageTime(message.createdAt)}{message.senderId === user.id && <Icon name="check" size={13} />}</span>
                </div>
              </div>)}
              {!messages.length && <div className="empty-thread"><span className="empty-chat-icon"><Icon name="chat" size={24} /></span><strong>This is the beginning of your conversation.</strong><span>Say hello to {activeConversation.title}.</span></div>}
            </div>
            <form className="message-composer" onSubmit={sendMessage}>
              <input ref={imageInputRef} className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={selectChatImage} aria-label="Choose image to send" />
              <button type="button" className="icon-button attach-image-button" aria-label="Attach an image" title="Attach image" onClick={() => imageInputRef.current?.click()}><Icon name="image" /></button>
              <button type="button" className="icon-button emoji-button" aria-label="Add emoji" onClick={() => setDraft((current) => `${current} 😊`)}><Icon name="smile" /></button>
              <input aria-label="Type a message" placeholder="Type a message" value={draft} maxLength={4000} onChange={(event) => setDraft(event.target.value)} />
              {(draft.trim() || imageDraft) ? <button className="send-button" type="submit" aria-label="Send message" disabled={uploadingImage}>{uploadingImage ? <span className="send-spinner" /> : <Icon name="send" size={18} />}</button> : <span className="composer-hint">Enter to send</span>}
            </form>
            {imageDraft && <div className="image-draft"><img src={imageDraft.preview} alt="Selected image preview" /><span>{imageDraft.name}</span><button onClick={() => setImageDraft(null)} aria-label="Remove selected image"><Icon name="close" size={16} /></button></div>}
          </>
        ) : view === 'status' ? (
          <div className="main-empty-panel"><div className="panel-illustration"><Icon name="status" size={36} /></div><h2>Status updates</h2><p>Share a quick thought with people who have your username.</p><button className="primary-button" onClick={() => setModal('status')}>Add a status</button></div>
        ) : view === 'calls' ? (
          <div className="main-empty-panel"><div className="panel-illustration"><Icon name="phone" size={34} /></div><h2>Calls</h2><p>Start a voice or video call from one of your conversations.</p>{connected ? <span className="call-readiness"><i /> Calls are ready on this device</span> : <span className="call-readiness"><i /> Waiting for the chat server</span>}</div>
        ) : (
          <div className="main-empty-panel welcome-panel"><div className="panel-illustration"><Icon name="chat" size={36} /></div><h2>Keep in touch</h2><p>Choose a conversation or find someone by their username.</p><button className="primary-button" onClick={() => setModal('direct')}>Start a conversation</button><span className="welcome-account">@{user.username}</span></div>
        )}
      </section>

      {modal === 'direct' && <ConversationPicker token={token} mode="direct" onClose={() => setModal('')} onCreated={createdConversation} />}
      {modal === 'group' && <ConversationPicker token={token} mode="group" onClose={() => setModal('')} onCreated={createdConversation} />}
      {modal === 'status' && <StatusComposer token={token} onClose={() => setModal('')} onPosted={(status) => setStatuses((current) => [status, ...current.filter((item) => item.userId !== status.userId)])} notify={notify} />}
      {modal.startsWith('status:') && <StatusViewer status={statuses.find((status) => status.id === modal.slice(7))} userId={user.id} token={token} onClose={() => setModal('')} onAddMore={() => setModal('status')} onDeleted={(id) => setStatuses((current) => current.filter((status) => status.id !== id))} notify={notify} />}
      {modal === 'members' && activeConversation && <AddMemberModal token={token} conversation={activeConversation} onClose={() => setModal('')} onUpdated={(conversation) => { setConversations((current) => current.map((item) => item.id === conversation.id ? conversation : item)); socket?.emit('conversation:join', conversation.id) }} />}
      {modal === 'details' && activeConversation && <Modal title={activeConversation.title} subtitle={`@${activeConversation.members.find((member) => member.id !== user.id)?.username || ''}`} onClose={() => setModal('')}><div className="detail-card"><Avatar name={activeConversation.title} size="detail-avatar" avatarUrl={activeConversation.members.find((member) => member.id !== user.id)?.avatarUrl} token={token} online={activeConversation.members.find((member) => member.id !== user.id)?.online} /><strong>{activeConversation.title}</strong><span>{activeConversation.members.find((member) => member.id !== user.id)?.online ? 'online' : 'on Tomilama'}</span></div></Modal>}
      {modal === 'profile' && <ProfileModal token={token} user={user} onClose={() => setModal('')} onUpdated={updateProfile} onSignOut={signOut} notify={notify} />}
      {modal.startsWith('image:') && <ImageLightbox token={token} message={messages.find((item) => item.id === modal.slice(6))} onClose={() => setModal('')} />}
      {incomingCall && !call && <IncomingCall call={{ ...incomingCall, conversation: conversations.find((item) => item.id === incomingCall.conversationId) || { id: incomingCall.conversationId, title: incomingCall.caller.displayName } }} onAccept={() => startCall(incomingCall.type, conversations.find((item) => item.id === incomingCall.conversationId), incomingCall)} onDecline={declineCall} />}
      {call && socket && <CallOverlay call={call} socket={socket} onClose={closeCall} notify={notify} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  )
}

function ProfileModal({ token, user, onClose, onUpdated, onSignOut, notify }) {
  const [busy, setBusy] = useState(false)

  async function changePhoto(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      const image = await prepareImage(file)
      const result = await api('/me/avatar', token, { method: 'PUT', body: { image } })
      onUpdated(result.user)
      notify('Profile photo updated.')
    } catch (error) {
      notify(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function removePhoto() {
    setBusy(true)
    try {
      const result = await api('/me/avatar', token, { method: 'DELETE' })
      onUpdated(result.user)
    } catch (error) {
      notify(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="Your profile" subtitle="Make your account easy for friends to recognize." onClose={onClose}>
      <div className="profile-card">
        <Avatar name={user.displayName} size="detail-avatar" avatarUrl={user.avatarUrl} token={token} />
        <strong>{user.displayName}</strong>
        <span>@{user.username}</span>
      </div>
      <label className="primary-button profile-photo-button">
        {busy ? 'Saving…' : user.avatarUrl ? 'Change profile photo' : 'Add a profile photo'}
        <input className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={changePhoto} />
      </label>
      {user.avatarUrl && <button className="text-button remove-photo-button" onClick={removePhoto} disabled={busy}>Remove photo</button>}
      <button className="profile-sign-out" onClick={onSignOut}><Icon name="logOut" size={16} />Sign out</button>
    </Modal>
  )
}

function StatusComposer({ token, onClose, onPosted, notify }) {
  const [body, setBody] = useState('')
  const [image, setImage] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useRef(null)

  useEffect(() => () => {
    if (image?.preview) URL.revokeObjectURL(image.preview)
  }, [image])

  async function chooseImage(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      setImage({ data: await prepareImage(file), preview: URL.createObjectURL(file) })
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (!body.trim() && !image) return
    setBusy(true)
    setError('')
    try {
      const result = await api('/statuses', token, {
        method: 'POST',
        body: { body: body.trim(), ...(image ? { image: image.data } : {}) },
      })
      onPosted(result.status)
      onClose()
    } catch (requestError) {
      setError(requestError.message)
      notify(requestError.message)
      setBusy(false)
    }
  }

  return (
    <Modal title="Share a status" subtitle="Your update disappears after 24 hours." onClose={onClose}>
      <form className="status-form" onSubmit={submit}>
        <textarea autoFocus maxLength={500} placeholder="What’s on your mind?" value={body} onChange={(event) => setBody(event.target.value)} />
        {image && <div className="status-image-preview"><img src={image.preview} alt="Status image preview" /><button type="button" onClick={() => setImage(null)} aria-label="Remove status image"><Icon name="close" size={16} /></button></div>}
        <div className="status-form-actions">
          <input ref={fileInputRef} className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} />
          <button type="button" className="text-button" onClick={() => fileInputRef.current?.click()}><Icon name="image" size={16} />Add photo</button>
          <span>{body.length}/500</span>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button modal-submit" disabled={(!body.trim() && !image) || busy}>{busy ? 'Sharing…' : 'Share status'}</button>
      </form>
    </Modal>
  )
}

function StatusViewer({ status, userId, token, onClose, onAddMore, onDeleted, notify }) {
  async function deleteStatus() {
    try {
      await api(`/statuses/${status.id}`, token, { method: 'DELETE' })
      onDeleted(status.id)
      onClose()
    } catch (error) {
      notify(error.message)
    }
  }
  if (!status) return null
  return <div className="status-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className={`status-viewer ${status.hasImage ? 'has-status-image' : ''}`} role="dialog" aria-label={`${status.displayName}'s status`}><header><Avatar name={status.displayName} size="small" avatarUrl={status.avatarUrl} token={token} /><span><strong>{status.displayName}</strong><small>{shortTime(status.createdAt)}</small></span><button className="icon-button" onClick={onClose} aria-label="Close status"><Icon name="close" /></button></header><div className="status-viewer-body">{status.hasImage && <ProtectedImage src={status.imageUrl} token={token} alt="Status photo" className="status-photo" />}{status.body && <p>{status.body}</p>}</div>{status.userId === userId && <div className="status-owner-actions"><button className="delete-status" onClick={deleteStatus}>Delete status</button><button className="delete-status" onClick={onAddMore}>Add another</button></div>}</section></div>
}

function ImageLightbox({ token, message, onClose }) {
  if (!message?.hasImage) return null
  return (
    <div className="image-lightbox" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <button className="icon-button lightbox-close" onClick={onClose} aria-label="Close image"><Icon name="close" /></button>
      <ProtectedImage src={message.imageUrl} token={token} alt="Full-size image shared in chat" className="lightbox-image" />
      {message.body && <p>{message.body}</p>}
    </div>
  )
}

export default App
