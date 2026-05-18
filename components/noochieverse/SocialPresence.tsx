'use client'

import type { FormEvent } from 'react'
import type { Avatar, ChatMessage } from '@/types/noochieverse'

interface SocialPresenceProps {
  avatars: Avatar[]
  messages: ChatMessage[]
  draft: string
  joined: boolean
  onDraftChange: (value: string) => void
  onSubmit: () => void
  onAvatarSelect: (id: string) => void
}

export function SocialPresence({ avatars, messages, draft, joined, onDraftChange, onSubmit, onAvatarSelect }: SocialPresenceProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit()
  }

  return (
    <section className="nv-social-panel" aria-label="Social presence">
      <div className="nv-social-head">
        <span>Online now</span>
        <strong>{avatars.filter((avatar) => avatar.online).length + 1}</strong>
      </div>
      <div className="nv-online-list">
        {avatars.slice(0, 5).map((avatar) => (
          <button key={avatar.id} type="button" onClick={() => onAvatarSelect(avatar.id)}>
            <span>{avatar.name}</span>
            <strong>{avatar.batch}</strong>
            <small>{avatar.message}</small>
          </button>
        ))}
      </div>
      <form className="nv-chat" onSubmit={handleSubmit}>
        <div className="nv-chat-feed">
          {messages.map((message) => (
            <p key={message.id}><strong>{message.name}:</strong> {message.text}</p>
          ))}
        </div>
        <label>
          <span>Nearby chat</span>
          <input
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            maxLength={90}
            placeholder={joined ? 'Production becomes social' : 'Say hi as guest'}
          />
        </label>
      </form>
    </section>
  )
}
