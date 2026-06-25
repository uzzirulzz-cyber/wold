'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { GlassCard, SectionHeader, StatusPill, TableSkeleton, EmptyState } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  MessageCircle, Facebook, Instagram, Youtube, Plus, Settings2, Trash2, Send,
  ArrowUpRight, ArrowDownLeft, Phone, Lock, Eye, EyeOff, CheckCircle2, Zap, Users,
} from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

type SocialAccount = {
  id: string
  platform: string
  label: string
  username: string | null
  password: string | null
  token: string | null
  phoneNumber: string | null
  accountId: string | null
  status: string
  autoReply: string | null
  lastSync: string | null
  createdAt: string
}

type SocialMessage = {
  id: string
  accountId: string
  platform: string
  direction: string
  senderName: string | null
  content: string
  status: string
  createdAt: string
}

const PLATFORMS = [
  { key: 'facebook', label: 'Facebook', icon: Facebook, color: 'from-blue-600 to-blue-700', bgColor: 'bg-blue-500/10', textColor: 'text-blue-500' },
  { key: 'instagram', label: 'Instagram', icon: Instagram, color: 'from-pink-500 to-rose-600', bgColor: 'bg-pink-500/10', textColor: 'text-pink-500' },
  { key: 'tiktok', label: 'TikTok', icon: Youtube, color: 'from-slate-700 to-slate-900', bgColor: 'bg-slate-500/10', textColor: 'text-slate-400' },
  { key: 'whatsapp', label: 'WhatsApp', icon: Phone, color: 'from-emerald-500 to-green-600', bgColor: 'bg-emerald-500/10', textColor: 'text-emerald-500' },
]

function getPlatform(key: string) {
  return PLATFORMS.find((p) => p.key === key) || PLATFORMS[0]
}

export function SocialMediaView() {
  const qc = useQueryClient()
  const [addOpen, setAddOpen] = useState(false)
  const [editingAccount, setEditingAccount] = useState<SocialAccount | null>(null)
  const [messageAccount, setMessageAccount] = useState<SocialAccount | null>(null)

  const { data, isLoading } = useQuery<{ accounts: SocialAccount[] }>({
    queryKey: ['social-accounts'],
    queryFn: () => fetch('/api/social/accounts').then((r) => r.json()),
  })
  const accounts = data?.accounts || []

  const { data: msgData } = useQuery<{ messages: SocialMessage[] }>({
    queryKey: ['social-messages'],
    queryFn: () => fetch('/api/social/messages').then((r) => r.json()),
  })
  const messages = msgData?.messages || []

  const deleteMut = useMutation({
    mutationFn: (id: string) => fetch(`/api/social/accounts/${id}`, { method: 'DELETE' }).then((r) => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['social-accounts'] }); toast.success('Account removed') },
  })

  const toggleStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      fetch(`/api/social/accounts/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }).then((r) => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['social-accounts'] }); toast.success('Status updated') },
  })

  // Group accounts by platform
  const byPlatform = (platform: string) => accounts.filter((a) => a.platform === platform)
  const connectedCount = accounts.filter((a) => a.status === 'connected').length
  const totalMessages = messages.length
  const incomingCount = messages.filter((m) => m.direction === 'incoming').length

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Social Media Management"
        subtitle="Connect Facebook, Instagram, TikTok & WhatsApp — manage messages from one place"
        icon={MessageCircle}
        action={
          <Button size="sm" className="pb-gradient-brand" onClick={() => setAddOpen(true)}>
            <Plus className="mr-2 h-4 w-4" /> Add Account
          </Button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatBox label="Connected Accounts" value={connectedCount} icon={CheckCircle2} color="from-emerald-500 to-teal-500" />
        <StatBox label="Total Accounts" value={accounts.length} icon={Users} color="from-blue-500 to-cyan-500" />
        <StatBox label="Messages Sent" value={totalMessages} icon={Send} color="from-yellow-500 to-amber-500" />
        <StatBox label="Messages Received" value={incomingCount} icon={ArrowDownLeft} color="from-violet-500 to-purple-500" />
      </div>

      {/* Platform sections */}
      {isLoading ? (
        <div className="space-y-4">
          {PLATFORMS.map((p) => (
            <div key={p.key} className="h-40 rounded-2xl bg-muted pb-shimmer" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {PLATFORMS.map((platform) => {
            const platformAccounts = byPlatform(platform.key)
            const platformMessages = messages.filter((m) => m.platform === platform.key)
            return (
              <GlassCard key={platform.key} className="overflow-hidden">
                {/* Platform header */}
                <div className="flex items-center justify-between border-b border-border/60 px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className={cn('flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md', platform.color)}>
                      <platform.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{platform.label}</p>
                      <p className="text-xs text-muted-foreground">{platformAccounts.length} account(s) · {platformMessages.length} messages</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => { setAddOpen(true) }}>
                    <Plus className="mr-1 h-3.5 w-3.5" /> Add {platform.label}
                  </Button>
                </div>

                {/* Account cards */}
                {platformAccounts.length === 0 ? (
                  <div className="p-5">
                    <div className="flex items-center justify-center gap-3 rounded-xl border border-dashed border-border p-6">
                      <platform.icon className={cn('h-6 w-6', platform.textColor)} />
                      <p className="text-sm text-muted-foreground">No {platform.label} accounts connected. Click "Add" to connect.</p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                    {platformAccounts.map((acc) => (
                      <AccountCard
                        key={acc.id}
                        account={acc}
                        messageCount={messages.filter((m) => m.accountId === acc.id).length}
                        onEdit={() => setEditingAccount(acc)}
                        onDelete={() => deleteMut.mutate(acc.id)}
                        onMessage={() => setMessageAccount(acc)}
                        onToggle={() => toggleStatus.mutate({ id: acc.id, status: acc.status === 'connected' ? 'disconnected' : 'connected' })}
                      />
                    ))}
                  </div>
                )}
              </GlassCard>
            )
          })}
        </div>
      )}

      {/* Add/Edit dialog */}
      <Dialog open={addOpen || !!editingAccount} onOpenChange={(o) => { if (!o) { setAddOpen(false); setEditingAccount(null) } }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto pb-scroll">
          <DialogHeader>
            <DialogTitle>{editingAccount ? 'Edit Account' : 'Add Social Account'}</DialogTitle>
          </DialogHeader>
          <AccountForm
            initial={editingAccount}
            onCancel={() => { setAddOpen(false); setEditingAccount(null) }}
            onSubmit={async (body) => {
              if (editingAccount) {
                const res = await fetch(`/api/social/accounts/${editingAccount.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
                if (!res.ok) { toast.error('Failed to update'); return }
                toast.success('Account updated')
              } else {
                const res = await fetch('/api/social/accounts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
                if (!res.ok) { toast.error('Failed to create'); return }
                toast.success(`${body.platform} account added`)
              }
              qc.invalidateQueries({ queryKey: ['social-accounts'] })
              setAddOpen(false); setEditingAccount(null)
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Message dialog */}
      <Dialog open={!!messageAccount} onOpenChange={(o) => !o && setMessageAccount(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto pb-scroll">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {messageAccount && (() => {
                const p = getPlatform(messageAccount.platform)
                return <div className={cn('flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br text-white', p.color)}><p.icon className="h-4 w-4" /></div>
              })()}
              Messages — {messageAccount?.label}
            </DialogTitle>
          </DialogHeader>
          {messageAccount && <MessagePanel account={messageAccount} />}
        </DialogContent>
      </Dialog>
    </div>
  )
}

/* ---------- Account Card ---------- */
function AccountCard({ account, messageCount, onEdit, onDelete, onMessage, onToggle }: {
  account: SocialAccount
  messageCount: number
  onEdit: () => void
  onDelete: () => void
  onMessage: () => void
  onToggle: () => void
}) {
  const p = getPlatform(account.platform)
  const [showCreds, setShowCreds] = useState(false)

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-border/60 p-4 transition hover:border-primary/30"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className={cn('flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow', p.color)}>
            <p.icon className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold">{account.label}</p>
            <p className="text-xs text-muted-foreground">{account.phoneNumber || account.username || account.accountId || '—'}</p>
          </div>
        </div>
        <StatusPill status={account.status} />
      </div>

      {/* Credentials (toggleable) */}
      <div className="mt-3 rounded-lg border border-border/40 bg-muted/20 p-2.5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1 text-[10px] font-medium text-muted-foreground"><Lock className="h-3 w-3" /> Login Details</span>
          <button onClick={() => setShowCreds((v) => !v)} className="text-muted-foreground hover:text-foreground">
            {showCreds ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
        </div>
        {showCreds && (
          <div className="mt-2 space-y-1 text-xs">
            {account.username && <p><span className="text-muted-foreground">User:</span> {account.username}</p>}
            {account.password && <p><span className="text-muted-foreground">Pass:</span> {account.password}</p>}
            {account.token && <p className="truncate"><span className="text-muted-foreground">Token:</span> {account.token.slice(0, 20)}...</p>}
            {account.phoneNumber && <p><span className="text-muted-foreground">Phone:</span> {account.phoneNumber}</p>}
            {!account.username && !account.password && !account.token && !account.phoneNumber && <p className="text-muted-foreground">No credentials stored</p>}
          </div>
        )}
        {!showCreds && <p className="mt-1 text-[10px] text-muted-foreground/60">Click eye icon to reveal</p>}
      </div>

      {/* Auto-reply */}
      {account.autoReply && (
        <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-yellow-500/10 px-2 py-1 text-[10px] text-yellow-600 dark:text-yellow-400">
          <Zap className="h-3 w-3" /> Auto-reply: {account.autoReply.slice(0, 40)}{account.autoReply.length > 40 ? '...' : ''}
        </div>
      )}

      {/* Actions */}
      <div className="mt-3 flex items-center gap-1.5">
        <Button size="sm" variant="outline" className="h-7 flex-1 gap-1 text-xs" onClick={onMessage}>
          <Send className="h-3 w-3" /> Messages ({messageCount})
        </Button>
        <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={onEdit} title="Edit"><Settings2 className="h-3.5 w-3.5" /></Button>
        <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={onToggle} title={account.status === 'connected' ? 'Disconnect' : 'Connect'}>
          <Switch checked={account.status === 'connected'} />
        </Button>
        <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-red-500 hover:text-red-600" onClick={onDelete} title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
      </div>
    </motion.div>
  )
}

/* ---------- Account Form ---------- */
function AccountForm({ initial, onCancel, onSubmit }: {
  initial: SocialAccount | null
  onCancel: () => void
  onSubmit: (body: any) => Promise<void>
}) {
  const [platform, setPlatform] = useState(initial?.platform || 'whatsapp')
  const [label, setLabel] = useState(initial?.label || '')
  const [username, setUsername] = useState(initial?.username || '')
  const [password, setPassword] = useState(initial?.password || '')
  const [token, setToken] = useState(initial?.token || '')
  const [phoneNumber, setPhoneNumber] = useState(initial?.phoneNumber || '')
  const [accountId, setAccountId] = useState(initial?.accountId || '')
  const [autoReply, setAutoReply] = useState(initial?.autoReply || '')
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    if (!label.trim()) { toast.error('Label is required'); return }
    setSaving(true)
    await onSubmit({
      platform, label: label.trim(),
      username: username || undefined,
      password: password || undefined,
      token: token || undefined,
      phoneNumber: phoneNumber || undefined,
      accountId: accountId || undefined,
      autoReply: autoReply || undefined,
      status: initial?.status || 'disconnected',
    })
    setSaving(false)
  }

  return (
    <div className="space-y-4">
      {/* Platform selector */}
      <div className="space-y-1.5">
        <Label>Platform</Label>
        <div className="grid grid-cols-4 gap-2">
          {PLATFORMS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setPlatform(p.key)}
              className={cn(
                'flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 transition',
                platform === p.key ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40',
              )}
            >
              <div className={cn('flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow', p.color)}>
                <p.icon className="h-4 w-4" />
              </div>
              <span className="text-[10px] font-medium">{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Label *</Label>
          <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. WhatsApp Line 1" />
        </div>
        {platform === 'whatsapp' ? (
          <div className="space-y-1.5">
            <Label>Phone Number</Label>
            <Input value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="0339 000 5715" />
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label>Account/Page ID</Label>
            <Input value={accountId} onChange={(e) => setAccountId(e.target.value)} placeholder="Platform account ID" />
          </div>
        )}
        <div className="space-y-1.5">
          <Label>Username / Email</Label>
          <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Login email or username" />
        </div>
        <div className="space-y-1.5">
          <Label>Password</Label>
          <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Login password" />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>API Token / Access Token (optional)</Label>
        <Input value={token} onChange={(e) => setToken(e.target.value)} placeholder="For automated messaging" />
      </div>

      <div className="space-y-1.5">
        <Label>Auto-Reply Message (optional)</Label>
        <Textarea rows={2} value={autoReply} onChange={(e) => setAutoReply(e.target.value)} placeholder="Hi! Thanks for messaging Playbeat.Digital. How can we help?" />
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button className="pb-gradient-brand" onClick={submit} disabled={saving}>
          {saving ? 'Saving...' : initial ? 'Save Changes' : 'Add Account'}
        </Button>
      </DialogFooter>
    </div>
  )
}

/* ---------- Message Panel ---------- */
function MessagePanel({ account }: { account: SocialAccount }) {
  const qc = useQueryClient()
  const { data } = useQuery<{ messages: SocialMessage[] }>({
    queryKey: ['social-messages', account.id],
    queryFn: () => fetch(`/api/social/messages?accountId=${account.id}`).then((r) => r.json()),
  })
  const messages = data?.messages || []
  const [content, setContent] = useState('')
  const [recipient, setRecipient] = useState('')

  const sendMut = useMutation({
    mutationFn: (body: any) => fetch('/api/social/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['social-messages', account.id] })
      qc.invalidateQueries({ queryKey: ['social-messages'] })
      toast.success('Message sent')
      setContent(''); setRecipient('')
    },
    onError: () => toast.error('Failed to send'),
  })

  const p = getPlatform(account.platform)

  return (
    <div className="space-y-4">
      {/* Message history */}
      <div className="max-h-64 overflow-y-auto pb-scroll rounded-xl border border-border bg-muted/20 p-3">
        {messages.length === 0 ? (
          <div className="py-8 text-center">
            <MessageCircle className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">No messages yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {messages.map((m) => (
              <div key={m.id} className={cn('flex gap-2', m.direction === 'outgoing' ? 'justify-end' : 'justify-start')}>
                <div className={cn(
                  'max-w-[75%] rounded-xl px-3 py-2 text-xs',
                  m.direction === 'outgoing' ? 'bg-primary text-primary-foreground' : 'bg-background border border-border'
                )}>
                  {m.direction === 'incoming' && m.senderName && (
                    <p className="mb-0.5 text-[10px] font-bold opacity-70">{m.senderName}</p>
                  )}
                  <p>{m.content}</p>
                  <p className="mt-0.5 text-[9px] opacity-50">{new Date(m.createdAt).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Compose */}
      <div className="space-y-2">
        {account.platform === 'whatsapp' && (
          <Input
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            placeholder="Recipient phone number"
            className="text-sm"
          />
        )}
        <div className="flex gap-2">
          <Textarea
            rows={2}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={`Type a message to send via ${p.label}...`}
            className="text-sm"
          />
          <Button
            size="sm"
            className="pb-gradient-brand shrink-0"
            disabled={!content.trim() || sendMut.isPending}
            onClick={() => sendMut.mutate({
              accountId: account.id,
              platform: account.platform,
              recipientId: recipient || account.phoneNumber,
              recipientName: recipient || account.label,
              content: content.trim(),
            })}
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
        {account.autoReply && (
          <div className="flex items-center gap-1.5 text-[10px] text-yellow-600 dark:text-yellow-400">
            <Zap className="h-3 w-3" /> Auto-reply active: "{account.autoReply.slice(0, 50)}{account.autoReply.length > 50 ? '...' : ''}"
          </div>
        )}
      </div>
    </div>
  )
}

function StatBox({ label, value, icon: Icon, color }: any) {
  return (
    <div className="pb-glass flex items-center gap-3 rounded-2xl p-4 pb-lift">
      <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white', color)}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xl font-bold pb-count">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  )
}
