import { useMemo, useState } from 'react'
import './App.css'

const people = {
  maya: { name: 'Maya Johnson', image: 'photo-1534528741775-53994a69daeb', status: 'online' },
  noah: { name: 'Noah Williams', image: 'photo-1500648767791-00dcc994a43e', status: 'last seen today at 11:42' },
  sophia: { name: 'Sophia Chen', image: 'photo-1531123897727-8f129e1688ce', status: 'online' },
  liam: { name: 'Liam Carter', image: 'photo-1506794778202-cad84cf45f1d', status: 'last seen today at 10:18' },
  ava: { name: 'Ava Martinez', image: 'photo-1524504388940-b1c1722653e1', status: 'online' },
  ethan: { name: 'Ethan Brooks', image: 'photo-1507003211169-0a1dd7228f2d', status: 'last seen yesterday' },
}

const photo = (image, width = 120) => `https://images.unsplash.com/${image}?auto=format&fit=crop&w=${width}&h=${width}&q=80`

const initialChats = [
  {
    id: 'maya', name: people.maya.name, image: people.maya.image, time: 'now', unread: 2,
    preview: 'That sounds like the perfect plan ✨', online: true,
    messages: [
      { from: 'them', text: 'Hey! Are we still on for coffee this afternoon?', time: '12:41' },
      { from: 'me', text: 'Absolutely! I found a lovely little place near the park.', time: '12:43' },
      { from: 'them', text: 'Ooh, send me the name! I’m always up for a new coffee spot ☕', time: '12:45' },
      { from: 'me', text: 'It’s called Sunday House. They do the best matcha too.', time: '12:47' },
      { from: 'them', text: 'That sounds like the perfect plan ✨', time: '12:49' },
    ],
  },
  {
    id: 'weekend', name: 'Weekend crew', image: null, color: 'coral', time: '11:56', unread: 4,
    preview: 'Noah: I’ll bring the snacks 🥑', members: ['maya', 'noah', 'sophia'],
    messages: [
      { from: 'them', text: 'Maya: I’m so ready for a little sunshine 🌞', time: '11:48' },
      { from: 'them', text: 'Sophia: Same! I can bring the picnic blanket.', time: '11:52' },
      { from: 'them', text: 'Noah: I’ll bring the snacks 🥑', time: '11:56' },
    ],
  },
  {
    id: 'noah', name: people.noah.name, image: people.noah.image, time: '10:32', unread: 0,
    preview: 'You: Haha, deal. See you there!', messages: [
      { from: 'them', text: 'Found those concert tickets we talked about!', time: '10:21' },
      { from: 'me', text: 'Wait, really? You’re the best 🙌', time: '10:24' },
      { from: 'them', text: 'Saturday, 8pm. Don’t be late this time 😄', time: '10:27' },
      { from: 'me', text: 'Haha, deal. See you there!', time: '10:32' },
    ],
  },
  {
    id: 'sophia', name: people.sophia.name, image: people.sophia.image, time: 'Yesterday', unread: 0,
    preview: 'A photo', messages: [{ from: 'them', text: 'A photo', time: 'Yesterday', photo: true }],
  },
  {
    id: 'design', name: 'Design besties', image: null, color: 'violet', time: 'Yesterday', unread: 0,
    preview: 'Ava: Dropped the new mockups in Figma!', members: ['ava', 'liam', 'ethan'],
    messages: [{ from: 'them', text: 'Ava: Dropped the new mockups in Figma!', time: 'Yesterday' }],
  },
  {
    id: 'liam', name: people.liam.name, image: people.liam.image, time: 'Tuesday', unread: 0,
    preview: 'Voice message · 0:18', messages: [{ from: 'them', text: 'Voice message · 0:18', time: 'Tuesday' }],
  },
  {
    id: 'ava', name: people.ava.name, image: people.ava.image, time: 'Monday', unread: 0,
    preview: 'You: That’s so kind of you 💛', messages: [{ from: 'me', text: 'That’s so kind of you 💛', time: 'Monday' }],
  },
]

const statuses = ['maya', 'noah', 'sophia', 'ava']

function Icon({ name, size = 20, className = '' }) {
  const paths = {
    chat: <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" /></>,
    phone: <><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.8 2.1z" /></>,
    video: <><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3z" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    more: <><circle cx="12" cy="5" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="12" cy="19" r="1" /></>,
    send: <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>,
    paperclip: <><path d="m21.4 11.1-8.5 8.5a5.7 5.7 0 0 1-8.1-8.1l9.2-9.2a3.8 3.8 0 0 1 5.4 5.4L10.2 17a1.9 1.9 0 0 1-2.7-2.7l8.5-8.5" /></>,
    smile: <><circle cx="12" cy="12" r="10" /><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" /></>,
    mic: <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    arrow: <><path d="m9 18 6-6-6-6" /></>,
    back: <><path d="m15 18-6-6 6-6" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" /></>,
    image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
    check: <><path d="m5 12 4 4L19 6" /><path d="m9 12 4 4L23 6" /></>,
    moon: <><path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" /></>,
    group: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></>,
    sparkle: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3zM19 14l1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14z" /></>,
    phoneOff: <><path d="M10.7 13.3a16 16 0 0 0 4 2.6l1.2-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.8 2.1v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 9.9" /><path d="m2 2 20 20" /></>,
  }
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.sparkle}</svg>
}

function Avatar({ image, name, size = 'regular', color, online, ring }) {
  return (
    <span className={`avatar avatar-${size} ${color ? `avatar-${color}` : ''} ${ring ? 'avatar-ring' : ''}`}>
      {image ? <img src={photo(image)} alt="" /> : <span>{name?.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span>}
      {online && <i className="online-dot" />}
    </span>
  )
}

function App() {
  const [chats, setChats] = useState(initialChats)
  const [activeId, setActiveId] = useState('maya')
  const [search, setSearch] = useState('')
  const [message, setMessage] = useState('')
  const [tab, setTab] = useState('All')
  const [view, setView] = useState('chats')
  const [modal, setModal] = useState(null)
  const [groupName, setGroupName] = useState('')
  const [groupMembers, setGroupMembers] = useState([])
  const [statusIndex, setStatusIndex] = useState(0)
  const [callMuted, setCallMuted] = useState(false)

  const activeChat = chats.find((chat) => chat.id === activeId) || chats[0]
  const filteredChats = useMemo(() => chats.filter((chat) => {
    const matchesSearch = `${chat.name} ${chat.preview}`.toLowerCase().includes(search.toLowerCase())
    return matchesSearch && (tab !== 'Unread' || chat.unread > 0) && (tab !== 'Groups' || chat.members)
  }), [chats, search, tab])

  const sendMessage = (event) => {
    event.preventDefault()
    const text = message.trim()
    if (!text) return
    const now = new Date()
    const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    setChats((current) => current.map((chat) => chat.id === activeId
      ? { ...chat, preview: text, time: 'now', messages: [...chat.messages, { from: 'me', text, time }] }
      : chat))
    setMessage('')
  }

  const openChat = (id) => {
    setActiveId(id)
    setChats((current) => current.map((chat) => chat.id === id ? { ...chat, unread: 0 } : chat))
    setView('chats')
  }

  const createGroup = (event) => {
    event.preventDefault()
    const name = groupName.trim()
    if (!name) return
    const group = {
      id: `group-${Date.now()}`, name, image: null, color: 'mint', time: 'now', unread: 0,
      preview: 'Your group is ready. Say hello!', members: groupMembers,
      messages: [{ from: 'them', text: `Welcome to ${name}! 🎉`, time: 'now' }],
    }
    setChats((current) => [group, ...current])
    setGroupName('')
    setGroupMembers([])
    setModal(null)
    openChat(group.id)
  }

  const startCall = (type) => {
    setCallMuted(false)
    setModal(type)
  }

  const getAvatarProps = (chat) => ({
    image: chat.image,
    name: chat.name,
    color: chat.color,
    online: chat.online,
  })

  return (
    <main className="app-shell">
      <aside className="rail">
        <button className="brand-mark" aria-label="Home"><span>m</span></button>
        <div className="rail-divider" />
        <button className={`rail-button ${view === 'chats' ? 'selected' : ''}`} onClick={() => setView('chats')} aria-label="Chats"><Icon name="chat" /><i className="rail-indicator" /></button>
        <button className={`rail-button ${view === 'calls' ? 'selected' : ''}`} onClick={() => setView('calls')} aria-label="Calls"><Icon name="phone" /></button>
        <button className={`rail-button ${view === 'status' ? 'selected' : ''}`} onClick={() => setView('status')} aria-label="Status"><span className="rail-status-icon"><Icon name="sparkle" size={18} /></span></button>
        <div className="rail-spacer" />
        <button className="rail-button" onClick={() => setModal('settings')} aria-label="Settings"><Icon name="settings" /></button>
        <button className="rail-profile" aria-label="Your profile"><Avatar image="photo-1535713875002-d1d0cf377fde" name="You" size="small" /></button>
      </aside>

      <section className={`sidebar ${view !== 'chats' ? 'sidebar-panel' : ''} ${activeId ? 'has-active' : ''}`}>
        <header className="sidebar-heading">
          <div>
            <p className="eyebrow">{view === 'chats' ? 'YOUR SPACE' : view === 'status' ? 'LITTLE MOMENTS' : 'STAY IN TOUCH'}</p>
            <h1>{view === 'chats' ? 'Messages' : view === 'status' ? 'Status' : 'Calls'}<span className="heading-count">{view === 'chats' ? chats.length.toString().padStart(2, '0') : ''}</span></h1>
          </div>
          <button className="icon-button soft-button" aria-label="New group" onClick={() => setModal('group')}><Icon name="plus" /></button>
        </header>

        {view === 'chats' ? (
          <>
            <label className="search-field">
              <Icon name="search" size={18} />
              <input aria-label="Search conversations" placeholder="Search conversations" value={search} onChange={(event) => setSearch(event.target.value)} />
              <kbd>⌘ K</kbd>
            </label>

            <div className="status-preview">
              <div className="section-label"><span>STORIES</span><button onClick={() => setView('status')}>See all <Icon name="arrow" size={13} /></button></div>
              <div className="story-row">
                <button className="story add-story" onClick={() => setModal('your-status')}>
                  <span className="story-add"><Avatar image="photo-1535713875002-d1d0cf377fde" name="You" size="story" /><i>+</i></span>
                  <span>Your status</span>
                </button>
                {statuses.slice(0, 3).map((id, index) => (
                  <button className="story" key={id} onClick={() => { setStatusIndex(index); setModal('status') }}>
                    <Avatar image={people[id].image} name={people[id].name} size="story" ring />
                    <span>{people[id].name.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="chat-section-title">
              <span>MESSAGES <span className="message-count">{chats.length.toString().padStart(2, '0')}</span></span>
              <button onClick={() => setModal('group')} aria-label="Create group"><Icon name="group" size={17} /></button>
            </div>
            <div className="filter-tabs" role="tablist" aria-label="Filter chats">
              {['All', 'Unread', 'Groups'].map((filter) => <button key={filter} role="tab" aria-selected={tab === filter} className={tab === filter ? 'active' : ''} onClick={() => setTab(filter)}>{filter}</button>)}
            </div>
            <div className="chat-list">
              {filteredChats.map((chat) => (
                <button key={chat.id} className={`chat-row ${activeId === chat.id ? 'active-chat' : ''}`} onClick={() => openChat(chat.id)}>
                  <Avatar {...getAvatarProps(chat)} size="large" />
                  <span className="chat-row-copy">
                    <span className="chat-row-top"><strong>{chat.name}</strong><time>{chat.time}</time></span>
                    <span className="chat-row-bottom"><span className="chat-preview">{chat.preview.startsWith('You:') && <Icon name="check" size={14} />}{chat.preview}</span>{chat.unread > 0 && <span className="unread-count">{chat.unread}</span>}</span>
                  </span>
                </button>
              ))}
              {filteredChats.length === 0 && <div className="empty-search"><span>Nothing here just yet</span><small>Try a different search or filter.</small></div>}
            </div>
            <footer className="sidebar-footer"><span className="encryption-mark"><Icon name="check" size={13} /></span><span>Your conversations are <strong>private</strong></span></footer>
          </>
        ) : view === 'status' ? (
          <div className="panel-list">
            <button className="status-own-row" onClick={() => setModal('your-status')}>
              <span className="own-story-avatar"><Avatar image="photo-1535713875002-d1d0cf377fde" name="You" size="large" /><i>+</i></span>
              <span><strong>My status</strong><small>Share a little moment</small></span><Icon name="plus" size={18} />
            </button>
            <p className="panel-eyebrow">RECENT UPDATES</p>
            {statuses.map((id, index) => <button className="status-contact" key={id} onClick={() => { setStatusIndex(index); setModal('status') }}><Avatar image={people[id].image} name={people[id].name} size="large" ring /><span><strong>{people[id].name}</strong><small>{index === 0 ? '12 minutes ago' : `${index + 1} hours ago`}</small></span></button>)}
          </div>
        ) : view === 'calls' ? (
          <div className="panel-list call-history">
            <p className="panel-eyebrow">RECENT</p>
            {[['maya', 'Today, 11:32 AM', 'video'], ['noah', 'Yesterday, 6:14 PM', 'phone'], ['sophia', 'Monday, 2:05 PM', 'video']].map(([id, time, type]) => <div className="call-row" key={id}><Avatar image={people[id].image} name={people[id].name} size="large" /><span><strong>{people[id].name}</strong><small><Icon name={type === 'video' ? 'video' : 'phone'} size={13} /> {time}</small></span><button className="icon-button call-back" onClick={() => startCall(type)} aria-label={`Call ${people[id].name}`}><Icon name={type} size={18} /></button></div>)}
            <button className="start-group-call" onClick={() => startCall('group-call')}><span><Icon name="group" /></span><div><strong>Start a group call</strong><small>Bring everyone together</small></div><Icon name="arrow" size={17} /></button>
          </div>
        ) : null}
      </section>

      {view === 'chats' ? (
        <section className={`conversation ${activeId ? 'conversation-open' : ''}`}>
          <header className="conversation-header">
            <button className="mobile-back icon-button" onClick={() => setActiveId('')} aria-label="Back to conversations"><Icon name="back" /></button>
            <Avatar {...getAvatarProps(activeChat)} size="medium" />
            <div className="conversation-person"><strong>{activeChat.name}</strong><span>{activeChat.members ? `${activeChat.members.length + 1} ${activeChat.members.length === 0 ? 'member' : 'members'} · ` : ''}{activeChat.online ? 'online now' : activeChat.members ? 'tap for group info' : (people[activeChat.id]?.status || 'last seen recently')}</span></div>
            <div className="header-actions">
              <button className="icon-button" onClick={() => startCall('video')} aria-label="Start video call"><Icon name="video" /></button>
              <button className="icon-button" onClick={() => startCall('phone')} aria-label="Start voice call"><Icon name="phone" /></button>
              <span className="action-divider" />
              <button className="icon-button" aria-label="More options" onClick={() => setModal('chat-info')}><Icon name="more" /></button>
            </div>
          </header>
          <div className="conversation-banner"><span className="lock-circle"><Icon name="check" size={13} /></span><span>Messages are end-to-end encrypted. <button onClick={() => setModal('encryption')}>Learn more</button></span></div>
          <div className="messages-area" key={activeChat.id}>
            <div className="date-divider"><span>TODAY</span></div>
            {activeChat.id === 'maya' && <div className="day-note"><Icon name="sparkle" size={15} /> A lovely day to catch up</div>}
            {activeChat.messages.map((item, index) => (
              <div className={`message-line ${item.from === 'me' ? 'sent' : 'received'}`} key={`${activeChat.id}-${index}`}>
                {item.from === 'them' && activeChat.members && <Avatar image={null} name={item.text.split(':')[0]} size="tiny" color="mint" />}
                <div className={`message-bubble ${item.from === 'me' ? 'my-bubble' : ''}`}>
                  {activeChat.members && item.from === 'them' && <small className="group-sender">{item.text.split(':')[0]}</small>}
                  {item.photo ? <div className="shared-photo"><img src={photo('photo-1470252649378-9c29740c9fa8', 520)} alt="A sunny landscape shared in the conversation" /><span>Such a pretty view from this morning 🌿</span></div> : <p>{activeChat.members && item.text.includes(':') && item.from === 'them' ? item.text.slice(item.text.indexOf(':') + 1).trim() : item.text}</p>}
                  <div className="message-meta"><time>{item.time}</time>{item.from === 'me' && <Icon name="check" size={14} />}</div>
                </div>
              </div>
            ))}
            {activeChat.id === 'maya' && <div className="typing-indicator"><Avatar image={activeChat.image} name={activeChat.name} size="tiny" /><span><i /><i /><i /></span><small>Maya is typing</small></div>}
          </div>
          <form className="composer" onSubmit={sendMessage}>
            <button type="button" className="icon-button attachment-button" aria-label="Attach a file" onClick={() => setModal('attachment')}><Icon name="paperclip" /></button>
            <button type="button" className="icon-button image-button" aria-label="Send a photo" onClick={() => setModal('attachment')}><Icon name="image" /></button>
            <input aria-label="Type a message" placeholder="Write a message..." value={message} onChange={(event) => setMessage(event.target.value)} />
            <button type="button" className="icon-button emoji-button" aria-label="Add a smile" onClick={() => setMessage((current) => `${current} 😊`)}><Icon name="smile" /></button>
            {message.trim() ? <button className="send-button" type="submit" aria-label="Send message"><Icon name="send" size={19} /></button> : <button className="icon-button mic-button" type="button" aria-label="Record a voice message" onClick={() => setMessage('Voice message 🎙️')}><Icon name="mic" /></button>}
          </form>
          <div className="composer-note"><Icon name="sparkle" size={12} /> Good conversations make good days.</div>
        </section>
      ) : (
        <section className="welcome-panel">
          <div className="welcome-art">
            <div className="welcome-orbit orbit-one" /><div className="welcome-orbit orbit-two" />
            <div className="welcome-blob"><Icon name={view === 'calls' ? 'video' : 'sparkle'} size={42} /></div>
            <span className="float-dot dot-one">✦</span><span className="float-dot dot-two">♡</span><span className="float-dot dot-three">✧</span>
          </div>
          <p className="eyebrow">{view === 'status' ? 'A WINDOW INTO THEIR DAY' : 'CLOSER, EVEN FROM AFAR'}</p>
          <h2>{view === 'status' ? 'Little moments, shared.' : 'Good to hear from you.'}</h2>
          <p className="welcome-copy">{view === 'status' ? 'See what your people have been up to. A photo, a thought, a tiny piece of today.' : 'Catch up over a call, or bring your favorite people together in a group.'}</p>
          <button className="welcome-cta" onClick={() => view === 'status' ? setModal('your-status') : startCall('group-call')}><Icon name={view === 'status' ? 'plus' : 'video'} size={17} />{view === 'status' ? 'Share your status' : 'Start a group call'}</button>
          {view === 'calls' && <p className="welcome-footnote"><Icon name="check" size={13} /> Free, secure calls with your people</p>}
        </section>
      )}

      {modal && (
        <div className={`modal-backdrop ${modal === 'status' ? 'status-backdrop' : ''}`} onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null) }}>
          {modal === 'group' ? (
            <form className="modal-card group-modal" onSubmit={createGroup}>
              <div className="modal-top"><span className="modal-icon lavender"><Icon name="group" /></span><button type="button" className="icon-button" onClick={() => setModal(null)} aria-label="Close"><Icon name="close" /></button></div>
              <p className="eyebrow">BETTER TOGETHER</p><h2>Create a group</h2><p className="modal-copy">Gather your favorite people in one little corner.</p>
              <label className="form-label">GROUP NAME<input autoFocus placeholder="e.g. Sunday brunch crew" value={groupName} onChange={(event) => setGroupName(event.target.value)} /></label>
              <div className="form-label">ADD PEOPLE <span className="optional-text">OPTIONAL</span></div>
              <div className="member-picker">
                {Object.entries(people).filter(([id]) => !groupMembers.includes(id)).slice(0, 5).map(([id, person]) => <button type="button" key={id} onClick={() => setGroupMembers((current) => [...current, id])}><Avatar image={person.image} name={person.name} size="small" /><span>{person.name.split(' ')[0]}</span><i>+</i></button>)}
              </div>
              {groupMembers.length > 0 && <div className="selected-members">{groupMembers.map((id) => <button type="button" key={id} onClick={() => setGroupMembers((current) => current.filter((member) => member !== id))}><Avatar image={people[id].image} name={people[id].name} size="tiny" />{people[id].name.split(' ')[0]} <Icon name="close" size={13} /></button>)}</div>}
              <button className="modal-primary" type="submit" disabled={!groupName.trim()}>Create group <Icon name="arrow" size={17} /></button>
            </form>
          ) : modal === 'status' ? (
            <div className="status-viewer">
              <div className="status-progress"><i /><i className="current" /><i /><i /></div>
              <div className="status-viewer-top"><div><Avatar image={people[statuses[statusIndex]].image} name={people[statuses[statusIndex]].name} size="small" /><span><strong>{people[statuses[statusIndex]].name}</strong><small>12 minutes ago</small></span></div><button className="icon-button" onClick={() => setModal(null)} aria-label="Close status"><Icon name="close" /></button></div>
              <div className={`status-art status-art-${statusIndex}`}><span className="status-sun" /><span className="status-caption">{['slow mornings & good coffee ☕', 'a little fresh air goes a long way 🌿', 'making room for the little things ✨', 'the kind of day you bottle up ☀️'][statusIndex]}</span></div>
              <div className="status-next"><button aria-label="Previous status" onClick={() => setStatusIndex((statusIndex + statuses.length - 1) % statuses.length)} /><button aria-label="Next status" onClick={() => setStatusIndex((statusIndex + 1) % statuses.length)} /></div>
              <div className="status-reply"><input placeholder="Reply to their status..." /><button onClick={() => setModal(null)} aria-label="Send reply"><Icon name="send" size={19} /></button></div>
            </div>
          ) : modal === 'video' || modal === 'phone' || modal === 'group-call' ? (
            <div className={`call-modal ${modal === 'video' ? 'video-call' : ''}`}>
              <button className="call-close icon-button" onClick={() => setModal(null)} aria-label="Close call"><Icon name="close" /></button>
              {modal === 'video' && <div className="video-self-view"><span>You</span></div>}
              <Avatar image={activeChat.image} name={activeChat.name} size="call" color={activeChat.color} />
              <p className="call-overline">{modal === 'group-call' ? 'YOUR PEOPLE, TOGETHER' : 'A LITTLE HELLO'}</p>
              <h2>{modal === 'group-call' ? 'Group call' : activeChat.name}</h2>
              <p className="call-status">{modal === 'group-call' ? 'Calling your group…' : modal === 'video' ? 'Starting video call…' : 'Calling…'}</p>
              <div className="call-actions"><button onClick={() => setCallMuted((current) => !current)} className={callMuted ? 'call-action-toggled' : ''} aria-label={callMuted ? 'Unmute microphone' : 'Mute microphone'}><Icon name="mic" /><span>{callMuted ? 'Muted' : 'Mute'}</span></button><button onClick={() => setModal(null)} className="hangup" aria-label="End call"><Icon name="phoneOff" /></button><button onClick={() => setModal('video')} aria-label="Turn on video"><Icon name="video" /><span>Video</span></button></div>
            </div>
          ) : modal === 'your-status' ? (
            <div className="modal-card quick-modal"><div className="modal-top"><span className="modal-icon peach"><Icon name="sparkle" /></span><button className="icon-button" onClick={() => setModal(null)} aria-label="Close"><Icon name="close" /></button></div><p className="eyebrow">YOUR LITTLE MOMENT</p><h2>Share a status</h2><p className="modal-copy">Let your people in on what your day looks like.</p><div className="status-compose"><textarea autoFocus placeholder="What’s on your mind?" /><span>✨  Keep it lovely</span></div><button className="modal-primary" onClick={() => setModal(null)}>Share with friends <Icon name="arrow" size={17} /></button></div>
          ) : (
            <div className="modal-card quick-modal"><div className="modal-top"><span className="modal-icon lavender"><Icon name={modal === 'chat-info' ? 'group' : modal === 'settings' ? 'settings' : 'check'} /></span><button className="icon-button" onClick={() => setModal(null)} aria-label="Close"><Icon name="close" /></button></div><p className="eyebrow">{modal === 'chat-info' ? 'A LITTLE ABOUT THIS CHAT' : modal === 'settings' ? 'MAKE YOURSELF AT HOME' : modal === 'attachment' ? 'SHARE SOMETHING' : 'YOUR PRIVACY MATTERS'}</p><h2>{modal === 'chat-info' ? activeChat.name : modal === 'settings' ? 'Settings' : modal === 'attachment' ? 'Coming right up' : 'Just between you'}</h2><p className="modal-copy">{modal === 'attachment' ? 'Photo and file sharing will be ready to connect once your chat server is set up.' : modal === 'chat-info' ? (activeChat.members ? `${activeChat.members.length + 1} lovely people in this group.` : `${people[activeChat.id]?.status || 'Your conversation with ' + activeChat.name}`) : modal === 'settings' ? 'Your account, notifications and privacy preferences will live here.' : 'Only you and the person you’re chatting with can read what’s sent here.'}</p><button className="modal-primary" onClick={() => setModal(null)}>Got it <Icon name="arrow" size={17} /></button></div>
          )}
        </div>
      )}
    </main>
  )
}

export default App
