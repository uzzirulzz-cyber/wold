'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { GlassCard, SectionHeader, StatusPill, TableSkeleton, EmptyState } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  UserCog, UserPlus, ShieldCheck, Shield, MoreHorizontal, Pencil, Ban, KeyRound, Mail, Lock, CheckCircle2, Clock, Sparkles,
  Crown, Briefcase, Headset, Wallet, Megaphone, Trash2, Camera, Upload, Link2, X,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'

type AdminUser = {
  id: string
  name: string
  email: string
  role: string
  status: string
  avatar: string
  lastLogin: string | null
  twoFA: boolean
  createdAt: string
}

const ROLES = [
  { key: 'Super Admin', color: 'from-red-500 to-orange-500', badge: 'bg-red-500/10 text-red-600 dark:text-red-400 ring-red-500/20', icon: Crown },
  { key: 'Admin', color: 'from-orange-500 to-amber-500', badge: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 ring-orange-500/20', icon: Shield },
  { key: 'Manager', color: 'from-blue-500 to-cyan-500', badge: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-blue-500/20', icon: Briefcase },
  { key: 'Support', color: 'from-cyan-500 to-teal-500', badge: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 ring-cyan-500/20', icon: Headset },
  { key: 'Content Editor', color: 'from-violet-500 to-purple-500', badge: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 ring-violet-500/20', icon: Pencil },
  { key: 'Finance', color: 'from-emerald-500 to-green-500', badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20', icon: Wallet },
  { key: 'Marketing', color: 'from-pink-500 to-rose-500', badge: 'bg-pink-500/10 text-pink-600 dark:text-pink-400 ring-pink-500/20', icon: Megaphone },
]

const MODULES = ['Dashboard', 'Products', 'Orders', 'Customers', 'Payments', 'Inventory', 'Marketing', 'Reports', 'Users', 'Security', 'Settings']
const PERMS = ['view', 'edit', 'delete'] as const

type PermMatrix = Record<string, Record<string, { view: boolean; edit: boolean; delete: boolean }>>

// Role descriptions for the UI
const ROLE_DESC: Record<string, string> = {
  'Super Admin': 'Full access to everything. Cannot be restricted.',
  'Admin': 'Full access except Security & User management.',
  'Manager': 'Manage products, orders, customers, inventory & marketing.',
  'Support': 'View dashboard, handle orders & customer queries.',
  'Content Editor': 'Manage products & marketing content.',
  'Finance': 'Manage payments, orders & view financial reports.',
  'Marketing': 'Manage marketing campaigns & products.',
}

export function UsersView() {
  const qc = useQueryClient()
  const { data, isLoading, refetch } = useQuery<{ users: AdminUser[] }>({
    queryKey: ['admin-users'],
    queryFn: () => fetch('/api/admin-users').then((r) => r.json()),
    staleTime: 0,  // Always refetch when the view is shown
  })
  const users = data?.users || []
  const activeNow = users.filter((u) => u.status === 'active').length
  const twoFACount = users.filter((u) => u.twoFA).length

  const [inviteOpen, setInviteOpen] = useState(false)
  const [permRole, setPermRole] = useState<string | null>(null)
  const [editing, setEditing] = useState<AdminUser | null>(null)
  const [deleteUser, setDeleteUser] = useState<AdminUser | null>(null)

  // Helper: fetch + check res.ok + throw on error (so onError runs, not onSuccess)
  const apiCall = async (url: string, options?: RequestInit) => {
    const res = await fetch(url, options)
    const json = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`)
    return json
  }

  // Mutations — all check res.ok so failed deletes show error, not fake success
  const updateMut = useMutation({
    mutationFn: ({ id, body }: { id: string; body: any }) =>
      apiCall(`/api/admin-users/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-users'] }); refetch(); toast.success('User updated') },
    onError: (e: Error) => toast.error('Failed to update user', { description: e.message }),
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => apiCall(`/api/admin-users/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-users'] })
      refetch()
      toast.success('User deleted')
      setDeleteUser(null)
    },
    onError: (e: Error) => toast.error('Failed to delete user', { description: e.message }),
  })

  const toggleStatus = (u: AdminUser) => {
    const next = u.status === 'active' ? 'blocked' : 'active'
    updateMut.mutate({ id: u.id, body: { status: next } }, {
      onSuccess: () => toast.success(`${u.name} ${next === 'blocked' ? 'suspended' : 'reactivated'}`),
      onError: (e: Error) => toast.error(`Failed to ${next === 'blocked' ? 'suspend' : 'reactivate'} ${u.name}`, { description: e.message }),
    })
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="User Roles & Permissions"
        subtitle="Role-based access control for every module"
        icon={UserCog}
        action={
          <>
            <Button variant="outline" size="sm" onClick={() => toast.info('Exporting team directory...')}>
              <Mail className="mr-2 h-4 w-4" /> Export
            </Button>
            <Button size="sm" className="pb-gradient-brand" onClick={() => setInviteOpen(true)}>
              <UserPlus className="mr-2 h-4 w-4" /> Invite User
            </Button>
          </>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatBox label="Total Admins" value={users.length} icon={UserCog} color="from-red-500 to-orange-500" />
        <StatBox label="Active Now" value={activeNow} icon={CheckCircle2} color="from-emerald-500 to-teal-500" />
        <StatBox label="Roles Defined" value={ROLES.length} icon={Shield} color="from-blue-500 to-cyan-500" />
        <StatBox label="2FA Enabled" value={twoFACount} icon={Lock} color="from-violet-500 to-purple-500" />
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Team members */}
        <GlassCard className="overflow-hidden lg:col-span-3">
          <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
            <div>
              <p className="text-sm font-semibold">Team Members</p>
              <p className="text-xs text-muted-foreground">All admin users with marketplace access</p>
            </div>
            <Badge variant="secondary" className="text-xs">{users.length} members</Badge>
          </div>
          {isLoading ? (
            <div className="p-5"><TableSkeleton rows={6} cols={4} /></div>
          ) : users.length === 0 ? (
            <div className="p-5"><EmptyState icon={UserCog} title="No team members" description="Invite your first admin user." /></div>
          ) : (
            <div className="max-h-[640px] overflow-y-auto pb-scroll">
              <div className="space-y-2 p-3">
                {users.map((u) => {
                  const role = ROLES.find((r) => r.key === u.role) || ROLES[1]
                  return (
                    <div key={u.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border/60 p-3 transition hover:bg-accent/40">
                      <Avatar className="h-10 w-10 ring-2 ring-primary/10">
                        <AvatarImage src={u.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(u.name)}`} />
                        <AvatarFallback className="bg-gradient-to-br from-red-500 to-orange-500 text-xs font-bold text-white">{u.name.slice(0, 2)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-[140px] flex-1">
                        <p className="flex items-center gap-1.5 text-sm font-semibold">{u.name} {u.twoFA && <Lock className="h-3 w-3 text-emerald-500" />}</p>
                        <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                      </div>
                      <Badge variant="outline" className={`text-xs ring-1 ring-inset ${role.badge}`}>
                        <span className={`mr-1 h-1.5 w-1.5 rounded-full bg-gradient-to-br ${role.color}`} />
                        {u.role}
                      </Badge>
                      <StatusPill status={u.status} />
                      <div className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
                        <Clock className="h-3 w-3" />
                        {u.lastLogin ? new Date(u.lastLogin).toLocaleDateString() : 'never'}
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setEditing(u)}><Pencil className="mr-2 h-4 w-4" /> Edit user</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => toast.success(`Password reset link sent to ${u.email}`)}><KeyRound className="mr-2 h-4 w-4" /> Reset password</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setPermRole(u.role)}><Shield className="mr-2 h-4 w-4" /> View permissions</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => toggleStatus(u)}>
                            <Ban className="mr-2 h-4 w-4" /> {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-red-600 focus:text-red-600" onClick={() => setDeleteUser(u)}>
                            <Trash2 className="mr-2 h-4 w-4" /> Delete user
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </GlassCard>

        {/* Roles & permissions */}
        <GlassCard className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
            <div>
              <p className="text-sm font-semibold">Roles & Permissions</p>
              <p className="text-xs text-muted-foreground">{ROLES.length} role templates</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => toast.info('Open new role wizard')}><Sparkles className="mr-1.5 h-3.5 w-3.5" /> Add Role</Button>
          </div>
          <ScrollArea className="max-h-[640px]">
            <div className="space-y-2 p-3">
              {ROLES.map((r) => {
                const count = users.filter((u) => u.role === r.key).length
                return (
                  <div key={r.key} className="rounded-xl border border-border/60 p-3 transition hover:bg-accent/40">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${r.color} text-white shadow-md`}>
                        <r.icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{r.key}</p>
                        <p className="text-xs text-muted-foreground">{count} member{count === 1 ? '' : 's'}</p>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => setPermRole(r.key)}>Manage</Button>
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">{ROLE_DESC[r.key]}</p>
                  </div>
                )
              })}
            </div>
          </ScrollArea>
        </GlassCard>
      </div>

      {/* Invite dialog */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Invite team member</DialogTitle>
          </DialogHeader>
          <UserForm
            mode="create"
            onCancel={() => setInviteOpen(false)}
            onSubmit={async (body) => {
              const res = await fetch('/api/admin-users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
              const data = await res.json()
              if (!res.ok) { toast.error(data.error || 'Failed to invite user'); return false }
              qc.invalidateQueries({ queryKey: ['admin-users'] })
              refetch()
              toast.success(`Invitation sent to ${body.email}`, { description: `Role: ${body.role}` })
              setInviteOpen(false)
              return true
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit user</DialogTitle>
          </DialogHeader>
          {editing && (
            <UserForm
              mode="edit"
              initial={editing}
              onCancel={() => setEditing(null)}
              onSubmit={async (body) => {
                const res = await fetch(`/api/admin-users/${editing.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
                const data = await res.json()
                if (!res.ok) { toast.error(data.error || 'Failed to update user'); return false }
                qc.invalidateQueries({ queryKey: ['admin-users'] })
                refetch()
                toast.success(`${editing.name} updated`)
                setEditing(null)
                return true
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteUser} onOpenChange={(o) => !o && setDeleteUser(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteUser?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove {deleteUser?.email} from the admin panel. They will lose all access immediately. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={() => deleteUser && deleteMut.mutate(deleteUser.id)}>
              {deleteMut.isPending ? 'Deleting...' : 'Delete user'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Permissions dialog */}
      <Dialog open={!!permRole} onOpenChange={(o) => !o && setPermRole(null)}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto pb-scroll">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" /> Permissions · {permRole}
            </DialogTitle>
          </DialogHeader>
          {permRole && <PermissionsMatrix role={permRole} />}
        </DialogContent>
      </Dialog>
    </div>
  )
}

/* ---------- Profile Picture Uploader ---------- */
function ProfilePictureUploader({
  name,
  avatar,
  onChange,
}: {
  name: string
  avatar: string
  onChange: (v: string) => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [tab, setTab] = useState<'upload' | 'url'>('upload')
  const [urlInput, setUrlInput] = useState('')
  const [dragOver, setDragOver] = useState(false)

  const handleFile = (file: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) { toast.error('Please select an image file'); return }
    if (file.size > 2 * 1024 * 1024) { toast.error('Image too large. Max 2 MB.'); return }
    const reader = new FileReader()
    reader.onload = () => {
      onChange(reader.result as string)
      toast.success('Profile picture updated')
    }
    reader.onerror = () => toast.error('Failed to read image')
    reader.readAsDataURL(file)
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }

  const initials = name.trim().slice(0, 2).toUpperCase() || '?'

  return (
    <div className="space-y-3">
      <Label>Profile Picture</Label>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {/* Preview */}
        <div className="flex flex-col items-center gap-2">
          <div className="relative">
            <Avatar className="h-24 w-24 ring-4 ring-primary/10">
              {avatar ? (
                <AvatarImage src={avatar} alt={name} />
              ) : null}
              <AvatarFallback className="bg-gradient-to-br from-red-500 to-orange-500 text-2xl font-bold text-white">
                {initials}
              </AvatarFallback>
            </Avatar>
            {avatar && (
              <button
                type="button"
                onClick={() => { onChange(''); toast.success('Picture removed') }}
                className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-red-500 text-white shadow-lg ring-2 ring-background transition hover:bg-red-600"
                title="Remove picture"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <p className="text-[10px] text-muted-foreground">{avatar ? 'Custom picture' : 'Auto initials'}</p>
        </div>

        {/* Controls */}
        <div className="min-w-0 flex-1 space-y-2">
          {/* Tabs */}
          <div className="flex gap-1 rounded-lg border border-border bg-muted/40 p-1">
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); setTab('upload') }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition ${tab === 'upload' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <Upload className="h-3.5 w-3.5" /> Upload
            </button>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); setTab('url') }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition ${tab === 'url' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <Link2 className="h-3.5 w-3.5" /> URL
            </button>
          </div>

          {tab === 'upload' ? (
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              onClick={() => fileRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed p-4 text-center transition ${dragOver ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40 hover:bg-accent/30'}`}
            >
              <Camera className="h-6 w-6 text-muted-foreground" />
              <p className="text-xs font-medium">Click to upload or drag & drop</p>
              <p className="text-[10px] text-muted-foreground">PNG, JPG, GIF up to 2 MB</p>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = '' }}
              />
            </div>
          ) : (
            <div className="flex gap-2">
              <Input
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                className="text-xs"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation()
                  if (!urlInput.trim()) { toast.error('Enter a URL'); return }
                  if (!/^https?:\/\//.test(urlInput)) { toast.error('URL must start with http:// or https://'); return }
                  onChange(urlInput.trim())
                  toast.success('Profile picture set from URL')
                }}
              >
                Use
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function UserForm({
  mode,
  initial,
  onCancel,
  onSubmit,
}: {
  mode: 'create' | 'edit'
  initial?: AdminUser
  onCancel: () => void
  onSubmit: (body: any) => Promise<boolean>
}) {
  const [name, setName] = useState(initial?.name || '')
  const [email, setEmail] = useState(initial?.email || '')
  const [role, setRole] = useState(initial?.role || 'Support')
  const [status, setStatus] = useState(initial?.status || 'active')
  const [twoFA, setTwoFA] = useState(initial?.twoFA ?? true)
  const [avatar, setAvatar] = useState(initial?.avatar || '')
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    if (!name.trim()) { toast.error('Name is required'); return }
    if (!email || !/\S+@\S+\.\S+/.test(email)) { toast.error('Enter a valid email'); return }
    setSaving(true)
    await onSubmit({ name: name.trim(), email: email.trim(), role, status, twoFA, avatar: avatar || undefined })
    setSaving(false)
  }

  return (
    <div className="space-y-4">
      {/* Profile Picture */}
      <ProfilePictureUploader
        name={name}
        avatar={avatar}
        onChange={setAvatar}
      />

      <div className="space-y-1.5">
        <Label>Full Name *</Label>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jane Cooper" />
      </div>
      <div className="space-y-1.5">
        <Label>Email *</Label>
        <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jane@playbeat.digital" type="email" />
      </div>

      {/* Visual role picker */}
      <div className="space-y-1.5">
        <Label>Assign Role</Label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {ROLES.map((r) => {
            const selected = role === r.key
            return (
              <button
                key={r.key}
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => { e.stopPropagation(); setRole(r.key) }}
                className={`flex items-center gap-2.5 rounded-xl border-2 p-2.5 text-left transition ${
                  selected ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40 hover:bg-accent/40'
                }`}
              >
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${r.color} text-white shadow`}>
                  <r.icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 text-xs font-semibold">
                    {r.key}
                    {selected && <CheckCircle2 className="h-3 w-3 text-primary" />}
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">{ROLE_DESC[r.key]}</p>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>Status</Label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="blocked">Suspended</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>2FA</Label>
          <div className="flex h-9 items-center justify-between rounded-lg border border-border bg-background px-3">
            <span className="text-sm">{twoFA ? 'Required' : 'Optional'}</span>
            <Switch checked={twoFA} onCheckedChange={setTwoFA} />
          </div>
        </div>
      </div>

      {mode === 'edit' && initial && (
        <div className="rounded-xl border border-border/60 p-3 text-xs text-muted-foreground">
          <div className="flex justify-between"><span>Last login:</span><span>{initial.lastLogin ? new Date(initial.lastLogin).toLocaleString() : 'never'}</span></div>
          <div className="flex justify-between"><span>Joined:</span><span>{new Date(initial.createdAt).toLocaleDateString()}</span></div>
          <div className="flex justify-between"><span>User ID:</span><span className="font-mono">{initial.id.slice(0, 12)}...</span></div>
        </div>
      )}
      <DialogFooter>
        <Button variant="outline" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button className="pb-gradient-brand" onClick={submit} disabled={saving}>
          {saving ? 'Saving...' : mode === 'create' ? <><Mail className="mr-2 h-4 w-4" /> Send Invite</> : <><CheckCircle2 className="mr-2 h-4 w-4" /> Save Changes</>}
        </Button>
      </DialogFooter>
    </div>
  )
}

function PermissionsMatrix({ role }: { role: string }) {
  const qc = useQueryClient()
  const isSuper = role === 'Super Admin'
  const [localPerms, setLocalPerms] = useState<Record<string, { view: boolean; edit: boolean; delete: boolean }> | null>(null)

  // Load all role permissions from DB
  const { data, isLoading } = useQuery<{ permissions: PermMatrix }>({
    queryKey: ['permissions'],
    queryFn: () => fetch('/api/permissions').then((r) => r.json()),
  })

  // Use local override if user edited, else from server
  const perms = localPerms ?? (data?.permissions?.[role] || {})

  const toggle = (m: string, p: typeof PERMS[number]) => {
    if (isSuper) return
    setLocalPerms((cur) => {
      const base = cur ?? perms
      return { ...base, [m]: { ...base[m], [p]: !base[m]?.[p] } }
    })
  }

  const saveMut = useMutation({
    mutationFn: async () => {
      if (!data?.permissions) throw new Error('No permissions loaded')
      const updated = { ...data.permissions, [role]: perms }
      const res = await fetch('/api/permissions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permissions: updated }),
      })
      if (!res.ok) throw new Error('Save failed')
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['permissions'] })
      setLocalPerms(null)
      toast.success('Permissions saved', { description: `${role} role updated` })
    },
    onError: () => toast.error('Failed to save permissions'),
  })

  if (isLoading) {
    return <div className="space-y-2">{Array.from({ length: 11 }).map((_, i) => <div key={i} className="h-10 rounded-lg bg-muted pb-shimmer" />)}</div>
  }

  // Count enabled permissions
  const enabledCount = MODULES.filter((m) => perms[m]?.view).length
  const editCount = MODULES.filter((m) => perms[m]?.edit).length
  const deleteCount = MODULES.filter((m) => perms[m]?.delete).length

  return (
    <div className="space-y-4">
      {/* Role summary */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-muted/30 p-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold">{role}</span>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Badge variant="secondary" className="text-xs">{enabledCount}/{MODULES.length} view</Badge>
          <Badge variant="secondary" className="text-xs">{editCount}/{MODULES.length} edit</Badge>
          <Badge variant="secondary" className="text-xs">{deleteCount}/{MODULES.length} delete</Badge>
        </div>
        <p className="w-full text-[11px] text-muted-foreground">{ROLE_DESC[role]}</p>
      </div>

      {isSuper && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-xs text-red-600 dark:text-red-400">
          <ShieldCheck className="mr-1.5 inline h-4 w-4" /> Super Admin has full access to all modules and permissions are locked.
        </div>
      )}

      <div className="overflow-x-auto pb-scroll rounded-xl border border-border">
        <table className="w-full min-w-[480px] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-2.5 font-semibold">Module</th>
              {PERMS.map((p) => <th key={p} className="px-4 py-2.5 text-center font-semibold capitalize">{p}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {MODULES.map((m) => (
              <tr key={m} className="hover:bg-accent/30">
                <td className="px-4 py-2.5 font-medium">{m}</td>
                {PERMS.map((p) => (
                  <td key={p} className="px-4 py-2.5 text-center">
                    <Checkbox
                      checked={!!perms[m]?.[p]}
                      disabled={isSuper}
                      onCheckedChange={() => toggle(m, p)}
                      className={isSuper ? 'opacity-60' : ''}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={() => setLocalPerms(null)} disabled={isSuper || !localPerms}>Discard changes</Button>
        <Button className="pb-gradient-brand" disabled={isSuper || !localPerms || saveMut.isPending} onClick={() => saveMut.mutate()}>
          {saveMut.isPending ? 'Saving...' : <><CheckCircle2 className="mr-2 h-4 w-4" /> Save Permissions</>}
        </Button>
      </DialogFooter>
    </div>
  )
}

function StatBox({ label, value, icon: Icon, color }: any) {
  return (
    <div className="pb-glass flex items-center gap-3 rounded-2xl p-4 pb-lift">
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-white`}><Icon className="h-5 w-5" /></div>
      <div><p className="text-xl font-bold pb-count">{value}</p><p className="text-xs text-muted-foreground">{label}</p></div>
    </div>
  )
}
